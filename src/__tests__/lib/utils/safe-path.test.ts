/** @jest-environment node */

import fs from 'fs';
import os from 'os';
import path from 'path';
import { isWithinBaseDir, resolveContainedPath } from '@/lib/utils/safe-path';

describe('safe-path containment utilities', () => {
  let tmpRoot: string;
  let baseDir: string;
  let externalDir: string;
  let siblingPrefixDir: string;

  beforeEach(() => {
    tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'sentinel-safe-path-test-'));
    baseDir = path.join(tmpRoot, 'repo');
    externalDir = path.join(tmpRoot, 'external');
    siblingPrefixDir = path.join(tmpRoot, 'repo-evil');

    fs.mkdirSync(path.join(baseDir, 'src'), { recursive: true });
    fs.mkdirSync(externalDir, { recursive: true });
    fs.mkdirSync(siblingPrefixDir, { recursive: true });
  });

  afterEach(() => {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  });

  describe('isWithinBaseDir', () => {
    it('allows exact match and nested paths', () => {
      expect(isWithinBaseDir('/tmp/repo', '/tmp/repo')).toBe(true);
      expect(isWithinBaseDir('/tmp/repo', '/tmp/repo/src/index.ts')).toBe(true);
      expect(isWithinBaseDir('/', '/etc/passwd')).toBe(true);
    });

    it('rejects sibling prefix collisions and parent directories', () => {
      expect(isWithinBaseDir('/tmp/repo', '/tmp/repo-evil/secret.env')).toBe(false);
      expect(isWithinBaseDir('/tmp/repo', '/tmp')).toBe(false);
    });
  });

  describe('resolveContainedPath', () => {
    it('resolves a regular file inside baseDir', () => {
      const target = path.join(baseDir, 'src', 'app.ts');
      fs.writeFileSync(target, 'export const ok = true;\n');

      const resolved = resolveContainedPath(baseDir, 'src/app.ts', { requireFile: true });
      expect(resolved).toBe(fs.realpathSync(target));
    });

    it('rejects a file symlink pointing outside baseDir', () => {
      const externalFile = path.join(externalDir, 'secret.env');
      fs.writeFileSync(externalFile, 'SECRET=123\n');
      const linkPath = path.join(baseDir, 'secret.env');
      fs.symlinkSync(externalFile, linkPath);

      expect(resolveContainedPath(baseDir, 'secret.env', { requireFile: true })).toBeNull();
    });

    it('rejects a file symlink pointing inside baseDir', () => {
      const internalFile = path.join(baseDir, 'src', 'real.ts');
      fs.writeFileSync(internalFile, 'export const a = 1;\n');
      const linkPath = path.join(baseDir, 'alias.ts');
      fs.symlinkSync(internalFile, linkPath);

      expect(resolveContainedPath(baseDir, 'alias.ts', { requireFile: true })).toBeNull();
    });

    it('rejects broken symlinks cleanly without throwing', () => {
      const brokenLink = path.join(baseDir, 'broken.ts');
      fs.symlinkSync(path.join(externalDir, 'does-not-exist.ts'), brokenLink);

      expect(resolveContainedPath(baseDir, 'broken.ts', { requireFile: true })).toBeNull();
    });

    it('rejects paths traversing through a directory symlink outside baseDir', () => {
      const externalFile = path.join(externalDir, 'leak.ts');
      fs.writeFileSync(externalFile, 'const secret = "leak";\n');
      fs.symlinkSync(externalDir, path.join(baseDir, 'linked-dir'));

      expect(resolveContainedPath(baseDir, 'linked-dir', { requireDirectory: true })).toBeNull();
      expect(resolveContainedPath(baseDir, 'linked-dir/leak.ts', { requireFile: true })).toBeNull();
    });

    it('rejects parent traversal (..) and sibling prefix directories', () => {
      const externalFile = path.join(externalDir, 'outside.ts');
      const siblingFile = path.join(siblingPrefixDir, 'evil.ts');
      fs.writeFileSync(externalFile, 'outside\n');
      fs.writeFileSync(siblingFile, 'evil\n');

      expect(resolveContainedPath(baseDir, '../external/outside.ts', { requireFile: true })).toBeNull();
      expect(resolveContainedPath(baseDir, '../repo-evil/evil.ts', { requireFile: true })).toBeNull();
      expect(resolveContainedPath(baseDir, externalFile, { requireFile: true })).toBeNull();
    });

    it('returns null when baseDir does not exist', () => {
      expect(resolveContainedPath(path.join(tmpRoot, 'missing'), 'a.ts', { requireFile: true })).toBeNull();
    });
  });
});
