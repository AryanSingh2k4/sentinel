/** @jest-environment node */

import fs from 'fs';
import os from 'os';
import path from 'path';
import { runSASTScan, SASTFinding } from '@/lib/tools/sast';

describe('runSASTScan symlink and containment protection', () => {
  let tmpRoot: string;
  let repoDir: string;
  let externalDir: string;

  beforeEach(() => {
    tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'sentinel-sast-test-'));
    repoDir = path.join(tmpRoot, 'repo');
    externalDir = path.join(tmpRoot, 'external');
    fs.mkdirSync(repoDir, { recursive: true });
    fs.mkdirSync(externalDir, { recursive: true });
  });

  afterEach(() => {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  });

  it('does not read or report findings from symlinked external files', async () => {
    const canaryFile = path.join(externalDir, 'canary.txt');
    fs.writeFileSync(canaryFile, 'const api_key = "MARKER_TEST_CANARY_VALUE_1234567890";\n');
    fs.symlinkSync(canaryFile, path.join(repoDir, 'canary.env'));

    const findings: SASTFinding[] = [];
    await runSASTScan(repoDir, (f) => {
      findings.push(f);
    });

    expect(
      findings.some((f) => f.codeSnippet.includes('MARKER_TEST_CANARY_VALUE_1234567890'))
    ).toBe(false);
    expect(findings).toHaveLength(0);
  });

  it('skips symlinked directories pointing outside the repository root', async () => {
    const externalSecret = path.join(externalDir, 'leaked.js');
    fs.writeFileSync(externalSecret, 'const secret_key = "EXTERNAL_DIR_CANARY_SECRET_9876543210";\n');
    fs.symlinkSync(externalDir, path.join(repoDir, 'linked-outside'));

    const findings: SASTFinding[] = [];
    await runSASTScan(repoDir, (f) => {
      findings.push(f);
    });

    expect(
      findings.some((f) => f.codeSnippet.includes('EXTERNAL_DIR_CANARY_SECRET_9876543210'))
    ).toBe(false);
    expect(findings).toHaveLength(0);
  });

  it('handles cyclic directory symlinks and broken symlinks cleanly while still scanning regular files', async () => {
    // Broken symlink
    fs.symlinkSync(path.join(externalDir, 'missing.js'), path.join(repoDir, 'broken.js'));

    // Cyclic symlink pointing back to repoDir
    fs.symlinkSync(repoDir, path.join(repoDir, 'self-loop'));

    // Regular vulnerable file inside a nested directory
    const nestedDir = path.join(repoDir, 'src');
    fs.mkdirSync(nestedDir, { recursive: true });
    fs.writeFileSync(
      path.join(nestedDir, 'vuln.js'),
      'const api_key = "REGULAR_FILE_TEST_SECRET_1234567890";\n'
    );

    const findings: SASTFinding[] = [];
    const count = await runSASTScan(repoDir, (f) => {
      findings.push(f);
    });

    expect(count).toBe(1);
    expect(findings).toHaveLength(1);
    expect(findings[0].file).toBe('src/vuln.js');
    expect(findings[0].codeSnippet).toContain('REGULAR_FILE_TEST_SECRET_1234567890');
  });
});
