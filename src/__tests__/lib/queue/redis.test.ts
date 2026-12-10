/** @jest-environment node */

import { execFileSync } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import tls from 'tls';
import type { AddressInfo } from 'net';
import type { Redis } from 'ioredis';

async function loadRedisModule() {
  return await import('@/lib/queue/redis');
}

interface GeneratedCerts {
  dir: string;
  caCert: string;
  caCertPath: string;
  serverKey: string;
  serverCert: string;
  selfSignedKey: string;
  selfSignedCert: string;
}

function generateTestCertificates(): GeneratedCerts {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sentinel-redis-tls-'));

  const caKeyPath = path.join(dir, 'ca.key');
  const caCertPath = path.join(dir, 'ca.crt');
  const serverKeyPath = path.join(dir, 'server.key');
  const serverCsrPath = path.join(dir, 'server.csr');
  const serverCertPath = path.join(dir, 'server.crt');
  const serverExtPath = path.join(dir, 'server.ext');
  const selfSignedKeyPath = path.join(dir, 'self-signed.key');
  const selfSignedCertPath = path.join(dir, 'self-signed.crt');

  // 1. Generate a test CA
  execFileSync('openssl', [
    'req',
    '-x509',
    '-newkey',
    'rsa:2048',
    '-nodes',
    '-keyout',
    caKeyPath,
    '-out',
    caCertPath,
    '-days',
    '1',
    '-subj',
    '/CN=Sentinel Test CA',
  ], { stdio: 'pipe' });

  // 2. Generate a server certificate signed by the test CA with SAN for 127.0.0.1
  execFileSync('openssl', [
    'req',
    '-newkey',
    'rsa:2048',
    '-nodes',
    '-keyout',
    serverKeyPath,
    '-out',
    serverCsrPath,
    '-subj',
    '/CN=127.0.0.1',
  ], { stdio: 'pipe' });

  fs.writeFileSync(
    serverExtPath,
    'subjectAltName=IP:127.0.0.1,DNS:localhost\nbasicConstraints=CA:FALSE\nkeyUsage=digitalSignature,keyEncipherment\nextendedKeyUsage=serverAuth\n'
  );

  execFileSync('openssl', [
    'x509',
    '-req',
    '-in',
    serverCsrPath,
    '-CA',
    caCertPath,
    '-CAkey',
    caKeyPath,
    '-CAcreateserial',
    '-out',
    serverCertPath,
    '-days',
    '1',
    '-extfile',
    serverExtPath,
  ], { stdio: 'pipe' });

  // 3. Generate an untrusted self-signed certificate
  execFileSync('openssl', [
    'req',
    '-x509',
    '-newkey',
    'rsa:2048',
    '-nodes',
    '-keyout',
    selfSignedKeyPath,
    '-out',
    selfSignedCertPath,
    '-days',
    '1',
    '-subj',
    '/CN=untrusted-self-signed.invalid',
  ], { stdio: 'pipe' });

  return {
    dir,
    caCert: fs.readFileSync(caCertPath, 'utf8'),
    caCertPath,
    serverKey: fs.readFileSync(serverKeyPath, 'utf8'),
    serverCert: fs.readFileSync(serverCertPath, 'utf8'),
    selfSignedKey: fs.readFileSync(selfSignedKeyPath, 'utf8'),
    selfSignedCert: fs.readFileSync(selfSignedCertPath, 'utf8'),
  };
}

function createMockRedisTlsServer(
  key: string,
  cert: string,
  onHandshake: () => void
): Promise<{ server: tls.Server; port: number; close: () => Promise<void> }> {
  return new Promise((resolve, reject) => {
    const sockets = new Set<tls.TLSSocket>();
    const server = tls.createServer({ key, cert }, (socket) => {
      sockets.add(socket);
      socket.on('close', () => sockets.delete(socket));
      onHandshake();
      let buffer = '';
      socket.on('data', (chunk) => {
        buffer += chunk.toString('utf8');
        while (buffer.length > 0) {
          const match = /^\*(\d+)\r\n/.exec(buffer);
          if (!match) break;

          const argCount = Number(match[1]);
          let offset = match[0].length;
          const args: string[] = [];
          let complete = true;

          for (let i = 0; i < argCount; i++) {
            const lenMatch = /^\$(\d+)\r\n/.exec(buffer.slice(offset));
            if (!lenMatch) {
              complete = false;
              break;
            }
            const argLen = Number(lenMatch[1]);
            offset += lenMatch[0].length;
            if (buffer.length < offset + argLen + 2) {
              complete = false;
              break;
            }
            args.push(buffer.slice(offset, offset + argLen));
            offset += argLen + 2;
          }

          if (!complete) break;
          buffer = buffer.slice(offset);

          const command = args[0]?.toUpperCase();
          if (command === 'PING') {
            socket.write('+PONG\r\n');
          } else {
            socket.write('+OK\r\n');
          }
        }
      });
    });

    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address() as AddressInfo;
      resolve({
        server,
        port: address.port,
        close: () =>
          new Promise<void>((closeResolve) => {
            for (const socket of sockets) {
              socket.destroy();
            }
            server.close(() => closeResolve());
          }),
      });
    });
  });
}

describe('Redis TLS Configuration', () => {
  let certs: GeneratedCerts;
  const originalEnv = { ...process.env };

  beforeAll(() => {
    certs = generateTestCertificates();
  });

  afterAll(() => {
    if (certs?.dir) {
      fs.rmSync(certs.dir, { recursive: true, force: true });
    }
  });

  afterEach(async () => {
    const globalRedis = (global as unknown as { redis?: Redis }).redis;
    if (globalRedis) {
      globalRedis.disconnect();
      delete (global as unknown as { redis?: Redis }).redis;
    }
    await new Promise((resolve) => setImmediate(resolve));
    process.env = { ...originalEnv };
    jest.resetModules();
  });

  describe('buildRedisOptions', () => {
    it('does not configure TLS for plaintext redis:// URLs', async () => {
      const { buildRedisOptions, redis } = await loadRedisModule();
      try {
        const options = buildRedisOptions('redis://127.0.0.1:6379', {});
        expect(options.tls).toBeUndefined();
        expect(options.maxRetriesPerRequest).toBeNull();
        expect(options.enableReadyCheck).toBe(false);
      } finally {
        redis.disconnect();
      }
    });

    it('enforces rejectUnauthorized: true for rediss:// URLs by default', async () => {
      const { buildRedisOptions, redis } = await loadRedisModule();
      try {
        const options = buildRedisOptions('rediss://redis.example.com:6379', {});
        expect(options.tls).toEqual({
          rejectUnauthorized: true,
        });
      } finally {
        redis.disconnect();
      }
    });

    it('supports inline REDIS_TLS_CA_CERT with escaped newlines', async () => {
      const { buildRedisOptions, redis } = await loadRedisModule();
      try {
        const escapedCert = certs.caCert.replace(/\n/g, '\\n');
        const options = buildRedisOptions('rediss://redis.example.com:6379', {
          REDIS_TLS_CA_CERT: escapedCert,
        });

        expect(options.tls).toEqual({
          rejectUnauthorized: true,
          ca: certs.caCert,
        });
      } finally {
        redis.disconnect();
      }
    });

    it('supports REDIS_TLS_CA_CERT_PATH loaded from disk', async () => {
      const { buildRedisOptions, redis } = await loadRedisModule();
      try {
        const options = buildRedisOptions('rediss://redis.example.com:6379', {
          REDIS_TLS_CA_CERT_PATH: certs.caCertPath,
        });

        expect(options.tls).toEqual({
          rejectUnauthorized: true,
          ca: certs.caCert,
        });
      } finally {
        redis.disconnect();
      }
    });

    it('fails closed when REDIS_TLS_CA_CERT_PATH does not exist', async () => {
      const { buildRedisOptions, redis } = await loadRedisModule();
      try {
        expect(() =>
          buildRedisOptions('rediss://redis.example.com:6379', {
            REDIS_TLS_CA_CERT_PATH: path.join(certs.dir, 'nonexistent-ca.crt'),
          })
        ).toThrow();
      } finally {
        redis.disconnect();
      }
    });
  });

  describe('TLS handshake verification', () => {
    it('rejects an untrusted self-signed certificate on rediss://', async () => {
      let handshakeSucceeded = false;
      const { port, close } = await createMockRedisTlsServer(
        certs.selfSignedKey,
        certs.selfSignedCert,
        () => {
          handshakeSucceeded = true;
        }
      );

      let redisClient: Redis | undefined;
      try {
        process.env.REDIS_URL = `rediss://:sentinel-tls-test-marker@127.0.0.1:${port}`;
        delete process.env.REDIS_TLS_CA_CERT;
        delete process.env.REDIS_TLS_CA_CERT_PATH;

        const redisModule = await import('@/lib/queue/redis');
        redisClient = redisModule.redis;

        const tlsError = await new Promise<NodeJS.ErrnoException>((resolve, reject) => {
          const timer = setTimeout(() => {
            reject(new Error('Timed out waiting for TLS rejection'));
          }, 5000);

          redisClient!.once('error', (err: NodeJS.ErrnoException) => {
            clearTimeout(timer);
            resolve(err);
          });
        });

        expect(handshakeSucceeded).toBe(false);
        expect(tlsError.code).toBe('DEPTH_ZERO_SELF_SIGNED_CERT');
      } finally {
        redisClient?.disconnect();
        await close();
      }
    });

    it('connects and responds to PING when server certificate is signed by REDIS_TLS_CA_CERT', async () => {
      let handshakeSucceeded = false;
      const { port, close } = await createMockRedisTlsServer(
        certs.serverKey,
        certs.serverCert,
        () => {
          handshakeSucceeded = true;
        }
      );

      let redisClient: Redis | undefined;
      try {
        process.env.REDIS_URL = `rediss://127.0.0.1:${port}`;
        process.env.REDIS_TLS_CA_CERT = certs.caCert;
        delete process.env.REDIS_TLS_CA_CERT_PATH;

        const redisModule = await import('@/lib/queue/redis');
        redisClient = redisModule.redis;

        const response = await new Promise<string>((resolve, reject) => {
          redisClient!.once('error', reject);
          redisClient!.ping().then(resolve, reject);
        });
        expect(handshakeSucceeded).toBe(true);
        expect(response).toBe('PONG');
      } finally {
        redisClient?.disconnect();
        await close();
      }
    });

    it('connects and responds to PING when server certificate is signed by REDIS_TLS_CA_CERT_PATH', async () => {
      let handshakeSucceeded = false;
      const { port, close } = await createMockRedisTlsServer(
        certs.serverKey,
        certs.serverCert,
        () => {
          handshakeSucceeded = true;
        }
      );

      let redisClient: Redis | undefined;
      try {
        process.env.REDIS_URL = `rediss://127.0.0.1:${port}`;
        delete process.env.REDIS_TLS_CA_CERT;
        process.env.REDIS_TLS_CA_CERT_PATH = certs.caCertPath;

        const redisModule = await import('@/lib/queue/redis');
        redisClient = redisModule.redis;

        const response = await new Promise<string>((resolve, reject) => {
          redisClient!.once('error', reject);
          redisClient!.ping().then(resolve, reject);
        });
        expect(handshakeSucceeded).toBe(true);
        expect(response).toBe('PONG');
      } finally {
        redisClient?.disconnect();
        await close();
      }
    });
  });
});
