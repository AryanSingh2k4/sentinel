/**
 * @jest-environment node
 */
import { execFileSync, spawnSync } from 'child_process';
import path from 'path';

const REPO_ROOT = path.resolve(__dirname, '../..');

function cleanEnv(overrides: Record<string, string | undefined> = {}): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = { ...process.env };
  delete env.REDIS_PASSWORD;
  delete env.REDIS_URL;
  for (const [key, value] of Object.entries(overrides)) {
    if (value === undefined) {
      delete env[key];
    } else {
      env[key] = value;
    }
  }
  return env;
}

describe('docker-compose.yml Redis security configuration', () => {
  it('fails fast when REDIS_PASSWORD is unset', () => {
    const result = spawnSync('docker', ['compose', '--profile', 'web', 'config'], {
      cwd: REPO_ROOT,
      env: cleanEnv(),
      encoding: 'utf-8',
    });

    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain('REDIS_PASSWORD must be set');
  });

  it('fails fast when REDIS_PASSWORD is empty', () => {
    const result = spawnSync('docker', ['compose', '--profile', 'web', 'config'], {
      cwd: REPO_ROOT,
      env: cleanEnv({ REDIS_PASSWORD: '' }),
      encoding: 'utf-8',
    });

    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain('REDIS_PASSWORD must be set');
  });

  it('keeps redis isolated from host ports and passes authenticated REDIS_URL to all services', () => {
    const stdout = execFileSync(
      'docker',
      ['compose', '--profile', 'web', 'config', '--format', 'json'],
      {
        cwd: REPO_ROOT,
        env: cleanEnv({ REDIS_PASSWORD: 'super-secret-password' }),
        encoding: 'utf-8',
        stdio: ['ignore', 'pipe', 'pipe'],
      }
    );

    const config = JSON.parse(stdout);
    const redisService = config.services.redis;

    expect(redisService).toBeDefined();
    expect(redisService.ports).toBeUndefined();
    expect(redisService.environment.REDIS_PASSWORD).toBe('super-secret-password');
    expect(JSON.stringify(redisService.command)).toContain('redis-server --requirepass');

    for (const serviceName of ['web-worker', 'git-worker', 'sentinel-web']) {
      expect(config.services[serviceName].environment.REDIS_URL).toBe(
        'redis://:super-secret-password@redis:6379'
      );
    }
  });

  it('binds redis strictly to 127.0.0.1 when using docker-compose.dev.yml override', () => {
    const stdout = execFileSync(
      'docker',
      ['compose', '-f', 'docker-compose.yml', '-f', 'docker-compose.dev.yml', 'config', '--format', 'json'],
      {
        cwd: REPO_ROOT,
        env: cleanEnv({ REDIS_PASSWORD: 'dev-secret-password' }),
        encoding: 'utf-8',
        stdio: ['ignore', 'pipe', 'pipe'],
      }
    );

    const config = JSON.parse(stdout);
    const redisPorts = config.services.redis.ports;

    expect(Array.isArray(redisPorts)).toBe(true);
    expect(redisPorts).toHaveLength(1);
    expect(redisPorts[0]).toMatchObject({
      host_ip: '127.0.0.1',
      published: '6379',
      target: 6379,
    });
  });
});
