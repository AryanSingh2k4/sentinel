/**
 * @jest-environment node
 */

import fs from 'fs';
import os from 'os';
import path from 'path';
import { monitorEventLoopDelay } from 'perf_hooks';
import { runSASTScan, SASTFinding } from '@/lib/tools/sast';

async function createTempDir(prefix = 'sentinel-sast-test-'): Promise<string> {
  return fs.promises.mkdtemp(path.join(os.tmpdir(), prefix));
}

async function writeFile(baseDir: string, relPath: string, content: string): Promise<string> {
  const fullPath = path.join(baseDir, relPath);
  await fs.promises.mkdir(path.dirname(fullPath), { recursive: true });
  await fs.promises.writeFile(fullPath, content, 'utf-8');
  return fullPath;
}

describe('runSASTScan (async filesystem I/O)', () => {
  let tmpDir: string;

  beforeEach(async () => {
    tmpDir = await createTempDir();
  });

  afterEach(async () => {
    await fs.promises.rm(tmpDir, { recursive: true, force: true });
  });

  it('returns 0 findings and invokes no sync fs methods on clean files', async () => {
    await writeFile(
      tmpDir,
      'src/clean.ts',
      [
        'export function add(a: number, b: number): number {',
        '  return a + b;',
        '}',
      ].join('\n')
    );
    await writeFile(
      tmpDir,
      'src/nested/helper.js',
      'export const greet = (name) => `Hello, ${name}`;\n'
    );

    const readdirSyncSpy = jest.spyOn(fs, 'readdirSync');
    const statSyncSpy = jest.spyOn(fs, 'statSync');
    const readFileSyncSpy = jest.spyOn(fs, 'readFileSync');

    const findings: SASTFinding[] = [];
    try {
      const count = await runSASTScan(tmpDir, (finding) => {
        findings.push(finding);
      });

      expect(count).toBe(0);
      expect(findings).toHaveLength(0);
      expect(readdirSyncSpy).not.toHaveBeenCalled();
      expect(statSyncSpy).not.toHaveBeenCalled();
      expect(readFileSyncSpy).not.toHaveBeenCalled();
    } finally {
      readdirSyncSpy.mockRestore();
      statSyncSpy.mockRestore();
      readFileSyncSpy.mockRestore();
    }
  });

  it('detects vulnerabilities with exact line numbers, snippets, payloads, and counts', async () => {
    await writeFile(
      tmpDir,
      'src/api/users.ts',
      [
        'import { db } from "./db";',
        '',
        'export async function getUser(userId: string) {',
        '  const sql = "SELECT * FROM users WHERE id = " + userId;',
        '  return db.query(sql);',
        '}',
        '',
        'export function runDynamic(code: string) {',
        '  return eval(code);',
        '}',
      ].join('\n')
    );

    await writeFile(
      tmpDir,
      'src/ui/render.tsx',
      [
        'export function Banner({ html }: { html: string }) {',
        '  return <div dangerouslySetInnerHTML={{ __html: html }} />;',
        '}',
      ].join('\n')
    );

    const findings: SASTFinding[] = [];
    const count = await runSASTScan(tmpDir, async (finding) => {
      await Promise.resolve();
      findings.push(finding);
    });

    expect(count).toBe(3);
    expect(findings).toHaveLength(3);

    const sqli = findings.find((f) => f.cwe === 'CWE-89');
    expect(sqli).toBeDefined();
    expect(sqli).toMatchObject({
      title: `SQL Injection via String Concatenation/Interpolation in ${path.join('src', 'api', 'users.ts')}`,
      vulnerabilityType: 'SQL Injection via String Concatenation/Interpolation',
      cwe: 'CWE-89',
      severity: 'critical',
      confidence: 90,
      file: 'src/api/users.ts',
      line: 4,
    });
    expect(sqli!.codeSnippet).toBe(
      [
        'export async function getUser(userId: string) {',
        '  const sql = "SELECT * FROM users WHERE id = " + userId;',
        '  return db.query(sql);',
        '}',
      ].join('\n')
    );
    expect(sqli!.reasoning).toContain('Vulnerability: SQL Injection via String Concatenation/Interpolation (CWE-89)');
    expect(sqli!.reasoning).toContain('File: src/api/users.ts');
    expect(sqli!.reasoning).toContain('Line: 4');

    const evalFinding = findings.find((f) => f.cwe === 'CWE-94');
    expect(evalFinding).toBeDefined();
    expect(evalFinding).toMatchObject({
      file: 'src/api/users.ts',
      line: 9,
      severity: 'critical',
    });
    expect(evalFinding!.codeSnippet).toContain('return eval(code);');

    const xssFinding = findings.find((f) => f.cwe === 'CWE-79');
    expect(xssFinding).toBeDefined();
    expect(xssFinding).toMatchObject({
      file: 'src/ui/render.tsx',
      line: 2,
      severity: 'high',
    });
    expect(xssFinding!.codeSnippet).toContain('dangerouslySetInnerHTML');
  });

  it('skips minified files, oversized files, ignored directories, and disallowed extensions', async () => {
    // Minified file (>10000 chars without newlines)
    const minified = `${'const a=1;'.repeat(1100)}eval(userInput);`;
    await writeFile(tmpDir, 'src/bundle.min.js', minified);

    // Oversized file (>500000 chars with newlines)
    const oversized = `${'// padding line\n'.repeat(35000)}eval(userInput);\n`;
    await writeFile(tmpDir, 'src/huge.js', oversized);

    // Ignored directories
    await writeFile(tmpDir, 'node_modules/pkg/index.js', 'eval(userInput);\n');
    await writeFile(tmpDir, '.git/hooks/script.js', 'eval(userInput);\n');
    await writeFile(tmpDir, 'dist/out.js', 'eval(userInput);\n');

    // Disallowed extensions
    await writeFile(tmpDir, 'docs/notes.md', 'eval(userInput);\n');
    await writeFile(tmpDir, 'raw.txt', 'eval(userInput);\n');

    // One valid vulnerable file to confirm scanning still works
    await writeFile(tmpDir, 'src/valid.js', 'eval(userInput);\n');

    const findings: SASTFinding[] = [];
    const count = await runSASTScan(tmpDir, (finding) => {
      findings.push(finding);
    });

    expect(count).toBe(1);
    expect(findings).toHaveLength(1);
    expect(findings[0].file).toBe('src/valid.js');
    expect(findings[0].line).toBe(1);
  });

  it('handles valid symlinks and skips broken symlinks without aborting sibling files', async () => {
    const externalDir = await createTempDir('sentinel-sast-ext-');
    try {
      const linkedFileTarget = await writeFile(
        externalDir,
        'linked-target.js',
        'const r = eval(dynamicCode);\n'
      );
      await writeFile(
        externalDir,
        'linked-dir/inner.py',
        'import os\nos.system(f"rm -rf {target}")\n'
      );

      await writeFile(tmpDir, 'a-sibling.js', 'const x = eval(payload);\n');
      await fs.promises.symlink(
        path.join(tmpDir, 'does-not-exist.js'),
        path.join(tmpDir, 'b-broken-link.js')
      );
      await writeFile(tmpDir, 'z-sibling.js', 'element.innerHTML = userInput;\n');
      await fs.promises.symlink(linkedFileTarget, path.join(tmpDir, 'c-linked-file.js'));
      await fs.promises.symlink(
        path.join(externalDir, 'linked-dir'),
        path.join(tmpDir, 'd-linked-dir')
      );

      const findings: SASTFinding[] = [];
      const count = await runSASTScan(tmpDir, (finding) => {
        findings.push(finding);
      });

      const foundFiles = findings.map((f) => f.file).sort();
      expect(count).toBe(4);
      expect(foundFiles).toEqual([
        'a-sibling.js',
        'c-linked-file.js',
        'd-linked-dir/inner.py',
        'z-sibling.js',
      ]);
    } finally {
      await fs.promises.rm(externalDir, { recursive: true, force: true });
    }
  });

  it('skips unreadable files safely without aborting the scan', async () => {
    const unreadablePath = await writeFile(tmpDir, 'unreadable.js', 'eval(secret);\n');
    await writeFile(tmpDir, 'readable.js', 'eval(userInput);\n');

    await fs.promises.chmod(unreadablePath, 0o000);
    try {
      const findings: SASTFinding[] = [];
      const count = await runSASTScan(tmpDir, (finding) => {
        findings.push(finding);
      });

      expect(count).toBe(1);
      expect(findings).toHaveLength(1);
      expect(findings[0].file).toBe('readable.js');
    } finally {
      await fs.promises.chmod(unreadablePath, 0o644);
    }
  });

  it('keeps the event loop responsive during a multi-file clean repository scan', async () => {
    // Create a multi-directory clean repository where onFinding is never called
    const dirCount = 10;
    const filesPerDir = 25;
    const cleanContent = Array.from(
      { length: 40 },
      (_, idx) => `export const value_${idx} = ${idx} * 2;`
    ).join('\n');

    await Promise.all(
      Array.from({ length: dirCount }, (_, d) =>
        Promise.all(
          Array.from({ length: filesPerDir }, (_, f) =>
            writeFile(tmpDir, `pkg-${d}/file-${f}.ts`, cleanContent)
          )
        )
      )
    );

    const histogram = monitorEventLoopDelay({ resolution: 10 });
    histogram.enable();

    let timerTicks = 0;
    let scanning = true;
    let timerHandle: NodeJS.Timeout | null = null;

    const scheduleTick = () => {
      if (!scanning) return;
      timerHandle = setTimeout(() => {
        if (!scanning) return;
        timerTicks++;
        scheduleTick();
      }, 0);
    };
    scheduleTick();

    let count = -1;
    try {
      count = await runSASTScan(tmpDir, () => {});
    } finally {
      scanning = false;
      if (timerHandle) {
        clearTimeout(timerHandle);
      }
      histogram.disable();
    }

    const maxDelayMs = histogram.max / 1e6;

    expect(count).toBe(0);
    // Timer callbacks must run while the scan is executing, proving non-blocking I/O
    expect(timerTicks).toBeGreaterThan(0);
    // Max event-loop stall should stay well below heartbeat/stall thresholds
    expect(maxDelayMs).toBeLessThan(500);
  });
});
