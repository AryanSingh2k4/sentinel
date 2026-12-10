/** @jest-environment node */

import { EventEmitter } from 'events';
import { PassThrough } from 'stream';
import fs from 'fs/promises';

const mockSpawn = jest.fn();

jest.mock('child_process', () => ({
  spawn: (...args: unknown[]) => mockSpawn(...args),
}));

jest.mock('../../../lib/tools/binaryPath', () => ({
  getBinaryPath: () => 'httpx',
}));

import { runHttpx, HttpxResult } from '../../../lib/tools/httpx';

class MockChildProcess extends EventEmitter {
  stdout = new PassThrough();
  stderr = new PassThrough();
}

describe('runHttpx', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('returns immediately without spawning when urls array is empty', async () => {
    const onResult = jest.fn();
    await runHttpx([], onResult);

    expect(mockSpawn).not.toHaveBeenCalled();
    expect(onResult).not.toHaveBeenCalled();
  });

  it('waits for slow async onResult callbacks to complete before resolving', async () => {
    const child = new MockChildProcess();
    let capturedTempFile = '';

    mockSpawn.mockImplementation((_bin: string, args: string[]) => {
      const listIdx = args.indexOf('-l');
      if (listIdx !== -1) {
        capturedTempFile = args[listIdx + 1];
      }

      process.nextTick(() => {
        child.stdout.write(
          JSON.stringify({
            url: 'https://example.com/1',
            status_code: 200,
            title: 'Home',
            webserver: 'nginx',
            tech: ['Nginx'],
            content_length: 1234,
          }) + '\n'
        );
        child.stdout.write('not valid json\n');
        child.stdout.write(JSON.stringify({ status_code: 200 }) + '\n'); // missing url
        child.stdout.write(
          JSON.stringify({
            url: 'https://example.com/2',
            status_code: 301,
            tech: ['React', 'Cloudflare'],
          }) + '\n'
        );
        child.stdout.end();
        // Emit close immediately after ending stdout, before slow callbacks finish
        child.emit('close', 0);
      });

      return child;
    });

    const completed: HttpxResult[] = [];
    let activeCallbacks = 0;

    await runHttpx(['https://example.com/1', 'https://example.com/2'], async (result) => {
      activeCallbacks++;
      await new Promise((resolve) => setTimeout(resolve, 40));
      completed.push(result);
      activeCallbacks--;
    });

    // Both slow callbacks must have finished before runHttpx resolved
    expect(activeCallbacks).toBe(0);
    expect(completed).toEqual([
      {
        url: 'https://example.com/1',
        status_code: 200,
        title: 'Home',
        webserver: 'nginx',
        tech: ['Nginx'],
        content_length: 1234,
      },
      {
        url: 'https://example.com/2',
        status_code: 301,
        title: undefined,
        webserver: undefined,
        tech: ['React', 'Cloudflare'],
        content_length: undefined,
      },
    ]);

    // Temp file should have been cleaned up
    expect(capturedTempFile).toBeTruthy();
    await expect(fs.access(capturedTempFile)).rejects.toThrow();
  });

  it('waits for all callbacks to settle even when one callback rejects', async () => {
    const child = new MockChildProcess();

    mockSpawn.mockImplementation(() => {
      process.nextTick(() => {
        child.stdout.write(JSON.stringify({ url: 'https://example.com/fail', status_code: 500 }) + '\n');
        child.stdout.write(JSON.stringify({ url: 'https://example.com/ok', status_code: 200 }) + '\n');
        child.stdout.end();
        child.emit('close', 0);
      });
      return child;
    });

    const succeeded: string[] = [];

    await runHttpx(['https://example.com/fail', 'https://example.com/ok'], async (result) => {
      await new Promise((resolve) => setTimeout(resolve, 25));
      if (result.url.endsWith('/fail')) {
        throw new Error('Callback failed');
      }
      succeeded.push(result.url);
    });

    expect(succeeded).toEqual(['https://example.com/ok']);
  });
});
