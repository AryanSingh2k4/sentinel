/** @jest-environment node */

import fs from 'fs';
import os from 'os';
import path from 'path';
import { cloneRepository } from '../sast';
import { parseGitTarget } from '@/lib/utils/target-resolver';

interface RecordedInvocation {
  argv: string[];
  env: Record<string, string | undefined>;
}

describe('cloneRepository', () => {
  const TEST_TOKEN = 'sentinel-test-marker';
  const EXPECTED_AUTH_HEADER = `AUTHORIZATION: basic ${Buffer.from(
    `x-access-token:${TEST_TOKEN}`,
    'utf8'
  ).toString('base64')}`;

  let tempRoot: string;
  let recordFile: string;
  let targetDir: string;
  let originalPath: string | undefined;
  let originalGithubToken: string | undefined;
  let originalRecordEnv: string | undefined;

  beforeEach(() => {
    tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'sentinel-sast-test-'));
    const binDir = path.join(tempRoot, 'bin');
    fs.mkdirSync(binDir, { recursive: true });
    recordFile = path.join(tempRoot, 'git-invocation.json');
    targetDir = path.join(tempRoot, 'cloned-repo');

    const stubGitPath = path.join(binDir, 'git');
    const stubScript = [
      `#!${process.execPath}`,
      `const fs = require('fs');`,
      `const outFile = process.env.STUB_GIT_RECORD_FILE;`,
      `fs.writeFileSync(outFile, JSON.stringify({ argv: process.argv.slice(2), env: process.env }));`,
      `process.exit(0);`,
    ].join('\n');

    fs.writeFileSync(stubGitPath, stubScript, { mode: 0o755 });
    fs.chmodSync(stubGitPath, 0o755);

    originalPath = process.env.PATH;
    originalGithubToken = process.env.GITHUB_TOKEN;
    originalRecordEnv = process.env.STUB_GIT_RECORD_FILE;

    process.env.PATH = `${binDir}${path.delimiter}${originalPath ?? ''}`;
    process.env.GITHUB_TOKEN = TEST_TOKEN;
    process.env.STUB_GIT_RECORD_FILE = recordFile;
  });

  afterEach(() => {
    if (originalPath === undefined) {
      delete process.env.PATH;
    } else {
      process.env.PATH = originalPath;
    }

    if (originalGithubToken === undefined) {
      delete process.env.GITHUB_TOKEN;
    } else {
      process.env.GITHUB_TOKEN = originalGithubToken;
    }

    if (originalRecordEnv === undefined) {
      delete process.env.STUB_GIT_RECORD_FILE;
    } else {
      process.env.STUB_GIT_RECORD_FILE = originalRecordEnv;
    }

    fs.rmSync(tempRoot, { recursive: true, force: true });
  });

  function readRecordedInvocation(): RecordedInvocation | null {
    if (!fs.existsSync(recordFile)) {
      return null;
    }
    return JSON.parse(fs.readFileSync(recordFile, 'utf8')) as RecordedInvocation;
  }

  function expectNoGithubAuth(recorded: RecordedInvocation | null) {
    expect(recorded).not.toBeNull();
    const { argv, env } = recorded!;
    expect(argv.join(' ')).not.toContain(TEST_TOKEN);
    expect(env.GITHUB_TOKEN).toBeUndefined();
    expect(env.GIT_CONFIG_COUNT).toBeUndefined();
    expect(env.GIT_CONFIG_KEY_0).toBeUndefined();
    expect(env.GIT_CONFIG_VALUE_0).toBeUndefined();
    expect(JSON.stringify(env)).not.toContain(TEST_TOKEN);
    expect(JSON.stringify(env)).not.toContain(EXPECTED_AUTH_HEADER);
  }

  it('attaches host-scoped Git config auth for https://github.com/org/repo.git without embedding token in argv', async () => {
    const ok = await cloneRepository('https://github.com/org/repo.git', targetDir);
    expect(ok).toBe(true);

    const recorded = readRecordedInvocation();
    expect(recorded).not.toBeNull();
    expect(recorded!.argv).toEqual([
      'clone',
      '--depth',
      '1',
      '--',
      'https://github.com/org/repo.git',
      targetDir,
    ]);
    expect(recorded!.argv.join(' ')).not.toContain(TEST_TOKEN);
    expect(recorded!.env.GITHUB_TOKEN).toBeUndefined();
    expect(recorded!.env.GIT_CONFIG_COUNT).toBe('1');
    expect(recorded!.env.GIT_CONFIG_KEY_0).toBe('http.https://github.com/.extraheader');
    expect(recorded!.env.GIT_CONFIG_VALUE_0).toBe(EXPECTED_AUTH_HEADER);
  });

  it('supports shorthand owner/repo targets with host-scoped GitHub auth', async () => {
    const ok = await cloneRepository('octocat/Hello-World', targetDir);
    expect(ok).toBe(true);

    const recorded = readRecordedInvocation();
    expect(recorded).not.toBeNull();
    expect(recorded!.argv).toEqual([
      'clone',
      '--depth',
      '1',
      '--',
      'https://github.com/octocat/Hello-World',
      targetDir,
    ]);
    expect(recorded!.env.GIT_CONFIG_COUNT).toBe('1');
    expect(recorded!.env.GIT_CONFIG_KEY_0).toBe('http.https://github.com/.extraheader');
    expect(recorded!.env.GIT_CONFIG_VALUE_0).toBe(EXPECTED_AUTH_HEADER);
  });

  it('normalizes uppercase scheme and hostname (HTTPS://GITHUB.COM/org/repo.git) and attaches scoped auth', async () => {
    const ok = await cloneRepository('HTTPS://GITHUB.COM/org/repo.git', targetDir);
    expect(ok).toBe(true);

    const recorded = readRecordedInvocation();
    expect(recorded).not.toBeNull();
    expect(recorded!.argv).toEqual([
      'clone',
      '--depth',
      '1',
      '--',
      'https://github.com/org/repo.git',
      targetDir,
    ]);
    expect(recorded!.env.GIT_CONFIG_COUNT).toBe('1');
    expect(recorded!.env.GIT_CONFIG_KEY_0).toBe('http.https://github.com/.extraheader');
    expect(recorded!.env.GIT_CONFIG_VALUE_0).toBe(EXPECTED_AUTH_HEADER);
  });

  it('does not attach GITHUB_TOKEN for lookalike host https://github.com.example.invalid/org/repo.git', async () => {
    const url = 'https://github.com.example.invalid/org/repo.git';
    const gitInfo = parseGitTarget(url);
    expect(gitInfo.isGit).toBe(true);
    expect(gitInfo.host).toBe('github.com.example.invalid');

    const ok = await cloneRepository(url, targetDir);
    expect(ok).toBe(true);

    const recorded = readRecordedInvocation();
    expect(recorded!.argv).toEqual(['clone', '--depth', '1', '--', url, targetDir]);
    expectNoGithubAuth(recorded);
  });

  it('does not attach GITHUB_TOKEN when github.com appears in the path of another host', async () => {
    const url = 'https://example.invalid/https://github.com/org/repo.git';
    const ok = await cloneRepository(url, targetDir);
    expect(ok).toBe(true);

    const recorded = readRecordedInvocation();
    expect(recorded!.argv).toEqual(['clone', '--depth', '1', '--', url, targetDir]);
    expectNoGithubAuth(recorded);
  });

  it('does not attach GITHUB_TOKEN for subdomains of github.com', async () => {
    const url = 'https://evil.github.com/org/repo.git';
    const ok = await cloneRepository(url, targetDir);
    expect(ok).toBe(true);

    const recorded = readRecordedInvocation();
    expect(recorded!.argv).toEqual(['clone', '--depth', '1', '--', url, targetDir]);
    expectNoGithubAuth(recorded);
  });

  it.each([
    'https://user@github.com/org/repo.git',
    'https://user:pass@github.com/org/repo.git',
    'https://:pass@github.com/org/repo.git',
  ])('does not attach GITHUB_TOKEN when URL already contains userinfo (%s)', async (url) => {
    const ok = await cloneRepository(url, targetDir);
    expect(ok).toBe(true);

    const recorded = readRecordedInvocation();
    expect(recorded!.argv).toEqual(['clone', '--depth', '1', '--', url, targetDir]);
    expectNoGithubAuth(recorded);
  });

  it('does not attach GITHUB_TOKEN when an explicit non-default port is specified on github.com', async () => {
    const url = 'https://github.com:8443/org/repo.git';
    const ok = await cloneRepository(url, targetDir);
    expect(ok).toBe(true);

    const recorded = readRecordedInvocation();
    expect(recorded!.argv).toEqual(['clone', '--depth', '1', '--', url, targetDir]);
    expectNoGithubAuth(recorded);
  });

  it('does not attach GITHUB_TOKEN for plain http://github.com URLs', async () => {
    const url = 'http://github.com/org/repo.git';
    const ok = await cloneRepository(url, targetDir);
    expect(ok).toBe(true);

    const recorded = readRecordedInvocation();
    expect(recorded!.argv).toEqual(['clone', '--depth', '1', '--', url, targetDir]);
    expectNoGithubAuth(recorded);
  });

  it('does not set GIT_CONFIG auth vars when GITHUB_TOKEN is unset', async () => {
    delete process.env.GITHUB_TOKEN;

    const ok = await cloneRepository('https://github.com/org/repo.git', targetDir);
    expect(ok).toBe(true);

    const recorded = readRecordedInvocation();
    expect(recorded!.argv).toEqual([
      'clone',
      '--depth',
      '1',
      '--',
      'https://github.com/org/repo.git',
      targetDir,
    ]);
    expectNoGithubAuth(recorded);
  });

  it.each([
    '',
    '   ',
    'file:///etc/passwd',
    'file:/etc/passwd',
    'ftp://github.com/org/repo.git',
    'ssh://git@github.com/org/repo.git',
    'ext::sh -c touch /tmp/pwn',
    'git@github.com:org/repo.git',
    'https://[invalid-url',
  ])('rejects unsupported protocol or malformed URL (%s) before spawning git', async (badUrl) => {
    const ok = await cloneRepository(badUrl, targetDir);
    expect(ok).toBe(false);
    expect(readRecordedInvocation()).toBeNull();
  });
});
