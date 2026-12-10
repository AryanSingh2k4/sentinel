import fs from 'fs';
import path from 'path';

export interface ResolveContainedPathOptions {
  requireFile?: boolean;
  requireDirectory?: boolean;
  realBase?: string;
}

/**
 * Checks whether canonical target path `realTarget` is equal to or strictly inside `realBase`.
 */
export function isWithinBaseDir(realBase: string, realTarget: string): boolean {
  if (realTarget === realBase) {
    return true;
  }
  const prefix = realBase.endsWith(path.sep) ? realBase : `${realBase}${path.sep}`;
  return realTarget.startsWith(prefix);
}

/**
 * Resolves `targetPath` relative to `baseDir` (or as an absolute path), rejecting symbolic links
 * immediately via `fs.lstatSync` and verifying canonical `fs.realpathSync` containment within `baseDir`.
 *
 * Returns the canonical realpath if safe, or `null` if the path is a symlink, broken symlink,
 * missing, does not match the required file type, or escapes `baseDir`.
 */
export function resolveContainedPath(
  baseDir: string,
  targetPath: string,
  options?: ResolveContainedPathOptions
): string | null {
  let realBase: string;
  try {
    realBase = options?.realBase ?? fs.realpathSync(baseDir);
  } catch {
    return null;
  }

  const resolvedTarget = path.isAbsolute(targetPath)
    ? path.resolve(targetPath)
    : path.resolve(baseDir, targetPath);

  let lstat: fs.Stats;
  try {
    lstat = fs.lstatSync(resolvedTarget);
  } catch {
    return null;
  }

  // Reject symbolic links immediately (including broken symlinks)
  if (lstat.isSymbolicLink()) {
    return null;
  }

  if (options?.requireFile && !lstat.isFile()) {
    return null;
  }

  if (options?.requireDirectory && !lstat.isDirectory()) {
    return null;
  }

  let realTarget: string;
  try {
    realTarget = fs.realpathSync(resolvedTarget);
  } catch {
    return null;
  }

  if (!isWithinBaseDir(realBase, realTarget)) {
    return null;
  }

  return realTarget;
}
