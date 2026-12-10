/** @jest-environment node */

import fs from 'fs';
import os from 'os';
import path from 'path';

interface LoggedEvent {
  scan_id: string;
  event_type: string;
  payload: unknown;
}

interface MockCandidateFinding {
  id: string;
  scan_id: string;
  title: string;
  severity: string;
  reasoning: string;
}

interface MockConfirmedFinding {
  id: string;
  severity: string;
  confirmed: boolean;
  candidate_finding_id: string;
  candidate_findings: MockCandidateFinding;
}

interface PatchAgentInternals {
  resolveOriginalCode(filePath: string | null, reasoning: string, title: string): string;
  dispatchGitHubPR(
    fileName: string,
    patchedCode: string,
    diffText: string,
    findingTitle: string,
    explanation: string,
    findingId: string
  ): Promise<{ branchName: string; prUrl: string; prNumber?: number }>;
}

const mockCreateCompletion = jest.fn();
const mockOctokitGetAuthenticated = jest.fn();
const mockOctokitCreateOrUpdateFile = jest.fn();
const mockOctokitGetContent = jest.fn();

jest.mock('openai', () => {
  return jest.fn().mockImplementation(() => ({
    chat: {
      completions: {
        create: (...args: unknown[]) => mockCreateCompletion(...args),
      },
    },
  }));
});

jest.mock('@octokit/rest', () => {
  return {
    Octokit: jest.fn().mockImplementation(() => ({
      users: { getAuthenticated: (...args: unknown[]) => mockOctokitGetAuthenticated(...args) },
      repos: {
        get: jest.fn(),
        createFork: jest.fn(),
        getContent: (...args: unknown[]) => mockOctokitGetContent(...args),
        createOrUpdateFileContents: (...args: unknown[]) => mockOctokitCreateOrUpdateFile(...args),
      },
      git: {
        getRef: jest.fn(),
        createRef: jest.fn(),
      },
      pulls: {
        create: jest.fn(),
      },
    })),
  };
});

const loggedEvents: LoggedEvent[] = [];
let mockConfirmedFindings: MockConfirmedFinding[] = [];
let mockCandidateFindings: MockCandidateFinding[] = [];

jest.mock('../../../lib/agents/base', () => {
  const supabaseAdmin = {
    from: jest.fn((table: string) => {
      if (table === 'scans') {
        return {
          update: jest.fn(() => ({
            eq: jest.fn(async () => ({ error: null })),
          })),
        };
      }
      if (table === 'events') {
        return {
          insert: jest.fn(async (row: LoggedEvent) => {
            loggedEvents.push(row);
            return { error: null };
          }),
        };
      }
      if (table === 'confirmed_findings') {
        return {
          select: jest.fn(() => ({
            eq: jest.fn(async () => ({ data: mockConfirmedFindings, error: null })),
          })),
        };
      }
      if (table === 'candidate_findings') {
        return {
          select: jest.fn(() => ({
            eq: jest.fn(async () => ({ data: mockCandidateFindings, error: null })),
          })),
        };
      }
      return {
        select: jest.fn(() => ({ eq: jest.fn(async () => ({ data: [], error: null })) })),
        insert: jest.fn(async () => ({ error: null })),
        update: jest.fn(() => ({ eq: jest.fn(async () => ({ error: null })) })),
      };
    }),
  };

  class BaseAgent {
    protected context: { scanId: string; target: string };
    constructor(context: { scanId: string; target: string }) {
      this.context = context;
    }
    protected async logEvent(eventType: string, payload: unknown) {
      loggedEvents.push({
        scan_id: this.context.scanId,
        event_type: eventType,
        payload,
      });
    }
  }

  return { BaseAgent, supabaseAdmin };
});

import {
  DEFAULT_FILE_LOCATION,
  PatchAgent,
  sanitizeRepoRelativePath,
} from '@/lib/agents/patch';

describe('sanitizeRepoRelativePath', () => {
  it('accepts valid repository-relative paths and normalizes slashes and line suffixes', () => {
    expect(sanitizeRepoRelativePath('src/api/auth.ts')).toBe('src/api/auth.ts');
    expect(sanitizeRepoRelativePath('./src/api/auth.ts')).toBe('src/api/auth.ts');
    expect(sanitizeRepoRelativePath('src\\api\\auth.ts:42')).toBe('src/api/auth.ts');
    expect(sanitizeRepoRelativePath('index.ts')).toBe('index.ts');
    expect(sanitizeRepoRelativePath('  src/config/app.ts:10  ')).toBe('src/config/app.ts');
  });

  it('rejects traversal segments, absolute paths, drive prefixes, null bytes, and invalid targets', () => {
    expect(sanitizeRepoRelativePath('../secret.txt')).toBeNull();
    expect(sanitizeRepoRelativePath('../../etc/passwd')).toBeNull();
    expect(sanitizeRepoRelativePath('src/../../etc/passwd')).toBeNull();
    expect(sanitizeRepoRelativePath('src/../config.ts')).toBeNull();
    expect(sanitizeRepoRelativePath('..')).toBeNull();
    expect(sanitizeRepoRelativePath('/etc/passwd')).toBeNull();
    expect(sanitizeRepoRelativePath('//server/share/secret.txt')).toBeNull();
    expect(sanitizeRepoRelativePath('\\\\server\\share\\secret.txt')).toBeNull();
    expect(sanitizeRepoRelativePath('C:\\Windows\\win.ini')).toBeNull();
    expect(sanitizeRepoRelativePath('C:/Windows/win.ini')).toBeNull();
    expect(sanitizeRepoRelativePath('D:secret.txt')).toBeNull();
    expect(sanitizeRepoRelativePath('src/api/auth.ts\0.txt')).toBeNull();
    expect(sanitizeRepoRelativePath('')).toBeNull();
    expect(sanitizeRepoRelativePath('   ')).toBeNull();
    expect(sanitizeRepoRelativePath('.')).toBeNull();
    expect(sanitizeRepoRelativePath('src/api/')).toBeNull();
    expect(sanitizeRepoRelativePath(null)).toBeNull();
    expect(sanitizeRepoRelativePath(undefined)).toBeNull();
  });
});

describe('PatchAgent file read confinement', () => {
  const createdPaths: string[] = [];

  function createScanAuditDir(scanId: string): string {
    const dir = path.join(os.tmpdir(), `sentinel-audit-${scanId}`);
    fs.mkdirSync(dir, { recursive: true });
    createdPaths.push(dir);
    return dir;
  }

  beforeEach(() => {
    jest.clearAllMocks();
    loggedEvents.length = 0;
    mockConfirmedFindings = [];
    mockCandidateFindings = [];

    mockCreateCompletion.mockResolvedValue({
      choices: [
        {
          message: {
            content: JSON.stringify({
              patchedCode: 'export const remediated = true;\n',
              explanation: 'Applied security remediation.',
            }),
          },
        },
      ],
    });
  });

  afterEach(() => {
    for (const target of createdPaths.splice(0, createdPaths.length)) {
      try {
        fs.rmSync(target, { recursive: true, force: true });
      } catch {}
    }
  });

  it('reads legitimate regular files inside tempAuditDir', async () => {
    const scanId = `test-legit-${Date.now()}`;
    const auditDir = createScanAuditDir(scanId);
    const repoFile = path.join(auditDir, 'src', 'auth.ts');
    fs.mkdirSync(path.dirname(repoFile), { recursive: true });
    const repoContent = 'export const apiKey = "sk-legit-repo-source-content";\n';
    fs.writeFileSync(repoFile, repoContent, 'utf-8');

    const candidate: MockCandidateFinding = {
      id: 'cand-legit',
      scan_id: scanId,
      title: 'Exposed Secret in auth.ts',
      severity: 'critical',
      reasoning: 'File: src/auth.ts:1\nSecret detected',
    };
    mockCandidateFindings = [candidate];
    mockConfirmedFindings = [
      {
        id: 'finding-legit',
        severity: 'critical',
        confirmed: true,
        candidate_finding_id: candidate.id,
        candidate_findings: candidate,
      },
    ];

    const agent = new PatchAgent({ scanId, target: 'https://github.com/org/repo' });
    const result = await agent.execute();

    expect(result.success).toBe(true);
    expect(result.patches).toHaveLength(1);
    expect(result.patches?.[0].fileLocation).toBe('src/auth.ts');
    expect(result.patches?.[0].originalCode).toBe(repoContent);
  });

  it('blocks relative traversal and process.cwd() fallback canaries in PatchAgent.execute()', async () => {
    const scanId = `test-proof-${Date.now()}`;
    const auditDir = createScanAuditDir(scanId);

    // External canary outside tempAuditDir
    const outsideDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sentinel-outside-'));
    createdPaths.push(outsideDir);
    const traversalMarker = 'CANARY_TRAVERSAL_SECRET_MARKER_987654';
    const outsideCanary = path.join(outsideDir, 'traversal-canary.txt');
    fs.writeFileSync(outsideCanary, `SECRET=${traversalMarker}\n`, 'utf-8');
    const relTraversalPath = path.relative(auditDir, outsideCanary);

    // Canary inside process.cwd()
    const cwdMarker = 'CANARY_CWD_SECRET_MARKER_123456';
    const cwdCanaryFilename = `cwd-canary-${Date.now()}.txt`;
    const cwdCanaryPath = path.join(process.cwd(), cwdCanaryFilename);
    fs.writeFileSync(cwdCanaryPath, `SECRET=${cwdMarker}\n`, 'utf-8');
    createdPaths.push(cwdCanaryPath);

    const candidate1: MockCandidateFinding = {
      id: 'cand-traversal',
      scan_id: scanId,
      title: 'Reflected Traversal Finding',
      severity: 'high',
      reasoning: `Template: demo-template\nMatched at: http://target.local/index\nHTTP Response:\nFile: ${relTraversalPath}`,
    };
    const candidate2: MockCandidateFinding = {
      id: 'cand-cwd',
      scan_id: scanId,
      title: 'CWD Canary Finding',
      severity: 'high',
      reasoning: `Template: demo-template\nMatched at: http://target.local/${cwdCanaryFilename}`,
    };

    mockCandidateFindings = [candidate1, candidate2];
    mockConfirmedFindings = [
      {
        id: 'finding-traversal',
        severity: 'high',
        confirmed: true,
        candidate_finding_id: candidate1.id,
        candidate_findings: candidate1,
      },
      {
        id: 'finding-cwd',
        severity: 'high',
        confirmed: true,
        candidate_finding_id: candidate2.id,
        candidate_findings: candidate2,
      },
    ];

    const agent = new PatchAgent({ scanId, target: 'http://target.local' });
    const result = await agent.execute();

    expect(result.success).toBe(true);
    expect(result.patches).toHaveLength(2);
    // Traversal fileLocation should be normalized to the safe default
    expect(result.patches?.[0].fileLocation).toBe(DEFAULT_FILE_LOCATION);

    const patchesStoredEvent = loggedEvents.find(e => e.event_type === 'PATCHES_STORED');
    expect(patchesStoredEvent).toBeDefined();
    const serializedPatches = JSON.stringify(patchesStoredEvent?.payload);
    expect(serializedPatches).not.toContain(traversalMarker);
    expect(serializedPatches).not.toContain(cwdMarker);

    const serializedPrompts = JSON.stringify(mockCreateCompletion.mock.calls);
    expect(serializedPrompts).not.toContain(traversalMarker);
    expect(serializedPrompts).not.toContain(cwdMarker);
  });

  it('blocks absolute paths from reading external files', () => {
    const scanId = `test-abs-${Date.now()}`;
    createScanAuditDir(scanId);

    const outsideDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sentinel-abs-'));
    createdPaths.push(outsideDir);
    const absMarker = 'CANARY_ABSOLUTE_PATH_MARKER_555555';
    const absCanary = path.join(outsideDir, 'abs-canary.txt');
    fs.writeFileSync(absCanary, `SECRET=${absMarker}\n`, 'utf-8');

    const agent = new PatchAgent({ scanId, target: 'https://github.com/org/repo' }) as unknown as PatchAgentInternals;
    const resolved = agent.resolveOriginalCode(absCanary, 'File leak', 'Exposed Secret');

    expect(resolved).not.toContain(absMarker);
    expect(resolved).toContain('EXPOSED_API_KEY_PLACEHOLDER');
  });

  it('blocks symlinks inside tempAuditDir that point outside tempAuditDir', () => {
    const scanId = `test-symlink-escape-${Date.now()}`;
    const auditDir = createScanAuditDir(scanId);

    const outsideDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sentinel-sym-out-'));
    createdPaths.push(outsideDir);
    const symlinkMarker = 'CANARY_SYMLINK_ESCAPE_MARKER_777777';
    const outsideTarget = path.join(outsideDir, 'host-secret.txt');
    fs.writeFileSync(outsideTarget, `SECRET=${symlinkMarker}\n`, 'utf-8');

    const symlinkInAudit = path.join(auditDir, 'evil-link.ts');
    fs.symlinkSync(outsideTarget, symlinkInAudit);

    const agent = new PatchAgent({ scanId, target: 'https://github.com/org/repo' }) as unknown as PatchAgentInternals;
    const resolved = agent.resolveOriginalCode('evil-link.ts', 'Secret leak', 'Exposed Secret');

    expect(resolved).not.toContain(symlinkMarker);
    expect(resolved).toContain('EXPOSED_API_KEY_PLACEHOLDER');
  });

  it('allows symlinks inside tempAuditDir that resolve to a regular file within tempAuditDir', () => {
    const scanId = `test-symlink-internal-${Date.now()}`;
    const auditDir = createScanAuditDir(scanId);

    const realInternal = path.join(auditDir, 'real-config.ts');
    const internalContent = 'export const internal = "SAFE_INTERNAL_CONTENT";\n';
    fs.writeFileSync(realInternal, internalContent, 'utf-8');

    const internalLink = path.join(auditDir, 'linked-config.ts');
    fs.symlinkSync(realInternal, internalLink);

    const agent = new PatchAgent({ scanId, target: 'https://github.com/org/repo' }) as unknown as PatchAgentInternals;
    const resolved = agent.resolveOriginalCode('linked-config.ts', 'SQLi', 'SQL Injection');

    expect(resolved).toBe(internalContent);
  });

  it('gracefully falls back to synthetic code when tempAuditDir does not exist (DAST scan)', () => {
    const scanId = `test-missing-dir-${Date.now()}`;
    const agent = new PatchAgent({ scanId, target: 'https://example.com' }) as unknown as PatchAgentInternals;

    const resolved = agent.resolveOriginalCode('src/api/users.ts', 'SQLi detected', 'SQL Injection');

    expect(resolved).toContain('getUserProfile');
  });

  it('refuses Octokit PR dispatch when given an unsafe fileLocation', async () => {
    const prevToken = process.env.GITHUB_TOKEN;
    process.env.GITHUB_TOKEN = 'ghp_testtoken1234567890';
    try {
      const agent = new PatchAgent({ scanId: 'test-pr-guard', target: 'https://github.com/org/repo' }) as unknown as PatchAgentInternals;

      const result1 = await agent.dispatchGitHubPR(
        '../../etc/passwd',
        'patched',
        'diff',
        'Title',
        'Explanation',
        'finding-12345678'
      );
      const result2 = await agent.dispatchGitHubPR(
        '/etc/passwd',
        'patched',
        'diff',
        'Title',
        'Explanation',
        'finding-87654321'
      );

      expect(mockOctokitGetAuthenticated).not.toHaveBeenCalled();
      expect(mockOctokitGetContent).not.toHaveBeenCalled();
      expect(mockOctokitCreateOrUpdateFile).not.toHaveBeenCalled();
      expect(result1.branchName).toBe('sentinel/patch-finding-');
      expect(result2.branchName).toBe('sentinel/patch-finding-');
    } finally {
      if (prevToken === undefined) {
        delete process.env.GITHUB_TOKEN;
      } else {
        process.env.GITHUB_TOKEN = prevToken;
      }
    }
  });
});
