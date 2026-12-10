/**
 * @jest-environment node
 */
import dns from 'dns';
import { EventEmitter } from 'events';
import { Readable } from 'stream';

const mockSpawn = jest.fn();

jest.mock('child_process', () => ({
  spawn: (...args: unknown[]) => mockSpawn(...args),
}));

import { runKatana } from '@/lib/tools/katana';
import { runHttpx } from '@/lib/tools/httpx';
import { runNuclei } from '@/lib/tools/nuclei';
import { cloneRepository } from '@/lib/tools/sast';
import { runTruffleHogGit } from '@/lib/tools/trufflehog';
import { UrlValidationError } from '@/lib/security/url-validator';

function createMockChildProcess(exitCode = 0) {
  const proc = new EventEmitter() as any;
  proc.stdout = new Readable({ read() { this.push(null); } });
  proc.stderr = new Readable({ read() { this.push(null); } });
  setImmediate(() => proc.emit('close', exitCode));
  return proc;
}

describe('CLI Tool Wrapper Target Validation', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    delete process.env.ALLOW_PRIVATE_SCAN_TARGETS;
    delete process.env.ALLOWED_SCAN_CIDRS;
  });

  it('blocks disallowed targets before spawning katana, httpx, nuclei, git, and trufflehog', async () => {
    await expect(runKatana('http://127.0.0.1:8080/', jest.fn())).rejects.toThrow(UrlValidationError);
    await expect(runHttpx(['http://169.254.169.254/latest/meta-data/'], jest.fn())).rejects.toThrow(UrlValidationError);
    await expect(runNuclei(['http://10.0.0.1/'], jest.fn())).rejects.toThrow(UrlValidationError);
    await expect(cloneRepository('file:///etc/passwd', '/tmp/test-clone')).rejects.toThrow(UrlValidationError);
    await expect(cloneRepository('http://github.com/org/repo', '/tmp/test-clone')).rejects.toThrow(UrlValidationError);
    await expect(runTruffleHogGit('http://127.0.0.1/org/repo', jest.fn())).rejects.toThrow(UrlValidationError);
    await expect(runTruffleHogGit('file:///tmp/local-repo', jest.fn())).rejects.toThrow(UrlValidationError);

    expect(mockSpawn).not.toHaveBeenCalled();
  });

  it('passes -deny rules to httpx and disables non-HTTP protocols for git clone', async () => {
    const lookupSpy = jest
      .spyOn(dns.promises, 'lookup')
      .mockResolvedValue([{ address: '93.184.216.34', family: 4 }] as any);

    mockSpawn.mockImplementation(() => createMockChildProcess(0));

    try {
      await runHttpx(['https://example.com'], jest.fn());
      expect(mockSpawn).toHaveBeenCalledTimes(1);
      const httpxArgs = mockSpawn.mock.calls[0][1] as string[];
      expect(httpxArgs).toContain('-deny');

      await cloneRepository('https://github.com/octocat/Hello-World', '/tmp/test-clone');
      expect(mockSpawn).toHaveBeenCalledTimes(2);
      const [gitBin, gitArgs, gitOpts] = mockSpawn.mock.calls[1];
      expect(gitBin).toBe('git');
      expect(gitArgs).toContain('-c');
      expect(gitArgs).toContain('protocol.file.allow=never');
      expect(gitArgs).toContain('protocol.ext.allow=never');
      expect(gitOpts.env.GIT_ALLOW_PROTOCOL).toBe('https');
    } finally {
      lookupSpy.mockRestore();
    }
  });
});
