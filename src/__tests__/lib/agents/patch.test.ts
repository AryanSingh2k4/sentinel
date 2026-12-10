/** @jest-environment node */

import fs from 'fs';
import os from 'os';
import path from 'path';

jest.mock('@supabase/supabase-js', () => ({
  createClient: jest.fn(() => ({})),
}));

jest.mock('@octokit/rest', () => ({
  Octokit: jest.fn(),
}));

import { PatchAgent } from '@/lib/agents/patch';

describe('PatchAgent.resolveOriginalCode symlink and containment protection', () => {
  let scanId: string;
  let tempAuditDir: string;
  let externalDir: string;
  let agent: PatchAgent;

  beforeEach(() => {
    scanId = `test-patch-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    tempAuditDir = path.join(os.tmpdir(), `sentinel-audit-${scanId}`);
    externalDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sentinel-patch-ext-'));

    fs.mkdirSync(path.join(tempAuditDir, 'src'), { recursive: true });

    agent = new PatchAgent({
      scanId,
      target: 'https://github.com/octocat/Hello-World',
    });
  });

  afterEach(() => {
    fs.rmSync(tempAuditDir, { recursive: true, force: true });
    fs.rmSync(externalDir, { recursive: true, force: true });
  });

  const invokeResolveOriginalCode = (filePath: string, reasoning = '', title = 'Finding'): string => {
    return (agent as unknown as {
      resolveOriginalCode: (fp: string, r: string, t: string) => string;
    }).resolveOriginalCode(filePath, reasoning, title);
  };

  it('reads regular files contained within the cloned audit directory', () => {
    const expectedContent = 'export const query = "SELECT * FROM users WHERE id = " + userId;\n';
    fs.writeFileSync(path.join(tempAuditDir, 'src', 'db.ts'), expectedContent);

    const resolved = invokeResolveOriginalCode('src/db.ts:12');
    expect(resolved).toBe(expectedContent);
  });

  it('rejects file symlinks pointing outside tempAuditDir', () => {
    const canaryMarker = 'PATCH_AGENT_FILE_SYMLINK_CANARY_1234567890';
    const externalFile = path.join(externalDir, 'secret.env');
    fs.writeFileSync(externalFile, `API_KEY=${canaryMarker}\n`);
    fs.symlinkSync(externalFile, path.join(tempAuditDir, 'canary.env'));

    const resolved = invokeResolveOriginalCode('canary.env');
    expect(resolved).not.toContain(canaryMarker);
  });

  it('rejects paths traversing through a directory symlink outside tempAuditDir', () => {
    const canaryMarker = 'PATCH_AGENT_DIR_SYMLINK_CANARY_1234567890';
    const externalFile = path.join(externalDir, 'config.ts');
    fs.writeFileSync(externalFile, `export const key = "${canaryMarker}";\n`);
    fs.symlinkSync(externalDir, path.join(tempAuditDir, 'linked'));

    const resolved = invokeResolveOriginalCode('linked/config.ts');
    expect(resolved).not.toContain(canaryMarker);
  });

  it('rejects parent directory traversal (..) escaping tempAuditDir', () => {
    const canaryMarker = 'PATCH_AGENT_TRAVERSAL_CANARY_1234567890';
    const externalFile = path.join(externalDir, 'escape.ts');
    fs.writeFileSync(externalFile, `export const secret = "${canaryMarker}";\n`);

    const relativeEscape = path.relative(tempAuditDir, externalFile);
    expect(relativeEscape.startsWith('..')).toBe(true);

    const resolved = invokeResolveOriginalCode(relativeEscape);
    expect(resolved).not.toContain(canaryMarker);
  });

  it('does not fall back to reading host files relative to process.cwd()', () => {
    const resolved = invokeResolveOriginalCode('package.json');
    expect(resolved).not.toContain('"sentinel-app"');
  });
});
