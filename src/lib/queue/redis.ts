import fs from 'fs';
import { Redis, RedisOptions } from 'ioredis';

const REDIS_URL = process.env.REDIS_URL || 'redis://localhost:6379';

export function buildRedisOptions(
  redisUrl: string = REDIS_URL,
  env: Record<string, string | undefined> = process.env
): RedisOptions {
  const redisOptions: RedisOptions = {
    maxRetriesPerRequest: null,
    enableReadyCheck: false,
  };

  // Enable strict TLS for cloud or self-hosted Redis providers using rediss://
  if (/^rediss:\/\//i.test(redisUrl)) {
    const tlsOptions: NonNullable<RedisOptions['tls']> = {
      rejectUnauthorized: true,
    };

    const caCerts: string[] = [];

    const inlineCaCert = env.REDIS_TLS_CA_CERT?.trim();
    if (inlineCaCert) {
      caCerts.push(inlineCaCert.replace(/\\n/g, '\n'));
    }

    const caCertPath = env.REDIS_TLS_CA_CERT_PATH?.trim();
    if (caCertPath) {
      caCerts.push(fs.readFileSync(caCertPath, 'utf8'));
    }

    if (caCerts.length === 1) {
      tlsOptions.ca = caCerts[0];
    } else if (caCerts.length > 1) {
      tlsOptions.ca = caCerts;
    }

    redisOptions.tls = tlsOptions;
  }

  return redisOptions;
}

const redisOptions = buildRedisOptions(REDIS_URL, process.env);

// Re-use connection in development to prevent too many connections
const globalForRedis = global as unknown as { redis: Redis };

export const redis =
  globalForRedis.redis ||
  new Redis(REDIS_URL, redisOptions);

// Gracefully log connection errors without crashing Next.js build or SSR
redis.on('error', (err) => {
  // Silent during build / non-fatal logging
  if (process.env.DEBUG_REDIS) {
    console.warn('[Redis] Connection warning:', err.message);
  }
});

if (process.env.NODE_ENV !== 'production') globalForRedis.redis = redis;
