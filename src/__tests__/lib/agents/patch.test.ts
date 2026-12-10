/** @jest-environment node */

const mockFrom = jest.fn();
const mockChatCompletionsCreate = jest.fn();

jest.mock('@supabase/supabase-js', () => ({
  createClient: jest.fn(() => ({
    from: (...args: unknown[]) => mockFrom(...args),
  })),
}));

jest.mock('openai', () => {
  return jest.fn().mockImplementation(() => ({
    chat: {
      completions: {
        create: (...args: unknown[]) => mockChatCompletionsCreate(...args),
      },
    },
  }));
});

jest.mock('@octokit/rest', () => ({
  Octokit: jest.fn(),
}));

import { PatchAgent } from '@/lib/agents/patch';

interface MockSupabaseSetup {
  confirmedFindingsData: unknown;
  confirmedFindingsError?: unknown;
}

function setupSupabaseMock({
  confirmedFindingsData,
  confirmedFindingsError = null,
}: MockSupabaseSetup) {
  const eventsInserted: Array<{ scan_id: string; event_type: string; payload: unknown }> = [];
  const scansUpdated: Array<{ update: unknown; eqCol: string; eqVal: unknown }> = [];
  const confirmedSelectCalls: string[] = [];
  const confirmedEqCalls: Array<[string, unknown]> = [];
  const queriedTables: string[] = [];

  mockFrom.mockImplementation((table: string) => {
    queriedTables.push(table);

    if (table === 'events') {
      return {
        insert: jest.fn().mockImplementation(async (row) => {
          eventsInserted.push(row);
          return { error: null };
        }),
      };
    }

    if (table === 'scans') {
      return {
        update: jest.fn().mockImplementation((payload) => ({
          eq: jest.fn().mockImplementation(async (col: string, val: unknown) => {
            scansUpdated.push({ update: payload, eqCol: col, eqVal: val });
            return { error: null };
          }),
        })),
      };
    }

    if (table === 'confirmed_findings') {
      interface QueryBuilderMock {
        select: jest.Mock<QueryBuilderMock, [string]>;
        eq: jest.Mock<QueryBuilderMock, [string, unknown]>;
        then: (
          resolve: (value: unknown) => unknown,
          reject?: (reason: unknown) => unknown
        ) => Promise<unknown>;
      }
      const builder: QueryBuilderMock = {
        select: jest.fn((query: string) => {
          confirmedSelectCalls.push(query);
          return builder;
        }),
        eq: jest.fn((col: string, val: unknown) => {
          confirmedEqCalls.push([col, val]);
          return builder;
        }),
        then: (resolve, reject) =>
          Promise.resolve({
            data: confirmedFindingsData,
            error: confirmedFindingsError,
          }).then(resolve, reject),
      };
      return builder;
    }

    throw new Error(`Unexpected table queried: ${table}`);
  });

  return {
    eventsInserted,
    scansUpdated,
    confirmedSelectCalls,
    confirmedEqCalls,
    queriedTables,
  };
}

describe('PatchAgent', () => {
  const originalGithubPat = process.env.GITHUB_PAT;
  const originalGithubToken = process.env.GITHUB_TOKEN;

  beforeEach(() => {
    jest.clearAllMocks();
    delete process.env.GITHUB_PAT;
    delete process.env.GITHUB_TOKEN;
    jest.spyOn(console, 'log').mockImplementation(() => {});
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
    if (originalGithubPat !== undefined) {
      process.env.GITHUB_PAT = originalGithubPat;
    }
    if (originalGithubToken !== undefined) {
      process.env.GITHUB_TOKEN = originalGithubToken;
    }
  });

  it('runs one inner-join query scoped to confirmed=true and candidate_findings.scan_id without querying candidate_findings directly', async () => {
    const scanId = 'scan-current-123';
    const spies = setupSupabaseMock({ confirmedFindingsData: [] });

    const agent = new PatchAgent({
      scanId,
      target: 'https://github.com/octocat/hello-world',
    });

    const result = await agent.execute();

    expect(result).toEqual({ success: true, nextStep: 'REPORT' });
    expect(spies.queriedTables.filter((t) => t === 'confirmed_findings')).toHaveLength(1);
    expect(spies.queriedTables).not.toContain('candidate_findings');

    expect(spies.confirmedSelectCalls).toHaveLength(1);
    const selectArg = spies.confirmedSelectCalls[0];
    expect(selectArg).toContain('candidate_findings!inner');
    expect(selectArg).toContain('id');
    expect(selectArg).toContain('title');
    expect(selectArg).toContain('severity');
    expect(selectArg).toContain('reasoning');

    expect(spies.confirmedEqCalls).toEqual([
      ['confirmed', true],
      ['candidate_findings.scan_id', scanId],
    ]);
    expect(mockChatCompletionsCreate).not.toHaveBeenCalled();
    expect(spies.eventsInserted.map((e) => e.event_type)).toEqual([
      'PATCH_GENERATION_STARTED',
      'PATCH_GENERATION_SKIPPED',
    ]);
  });

  it('treats null confirmed_findings data as empty and skips patching', async () => {
    const scanId = 'scan-null-456';
    const spies = setupSupabaseMock({ confirmedFindingsData: null });

    const agent = new PatchAgent({
      scanId,
      target: 'https://github.com/octocat/hello-world',
    });

    const result = await agent.execute();

    expect(result).toEqual({ success: true, nextStep: 'REPORT' });
    expect(spies.queriedTables).not.toContain('candidate_findings');
    expect(mockChatCompletionsCreate).not.toHaveBeenCalled();
    expect(spies.eventsInserted.map((e) => e.event_type)).toEqual([
      'PATCH_GENERATION_STARTED',
      'PATCH_GENERATION_SKIPPED',
    ]);
  });

  it('passes unchanged finding fields into the patch loop for both object and array candidate_findings shapes', async () => {
    const scanId = 'scan-with-findings-789';
    const findings = [
      {
        id: 'confirmed-finding-1',
        severity: 'high',
        confirmed: true,
        candidate_finding_id: 'candidate-1',
        candidate_findings: {
          id: 'candidate-1',
          title: 'Hardcoded API Secret',
          severity: 'high',
          reasoning: 'File: src/api/auth.ts\nHardcoded secret key found in auth client.',
        },
      },
      {
        id: 'confirmed-finding-2',
        severity: 'critical',
        confirmed: true,
        candidate_finding_id: 'candidate-2',
        candidate_findings: [
          {
            id: 'candidate-2',
            title: 'SQL Injection in User Profile',
            severity: 'critical',
            reasoning: 'File: src/db/users.ts\nUnsanitized userId concatenated into SQL query.',
          },
        ],
      },
    ];

    const spies = setupSupabaseMock({ confirmedFindingsData: findings });

    mockChatCompletionsCreate
      .mockResolvedValueOnce({
        choices: [
          {
            message: {
              content: JSON.stringify({
                patchedCode:
                  "export const apiKey = process.env.API_SECRET_KEY || '';\n",
                explanation: 'Replaced hardcoded secret with environment variable.',
              }),
            },
          },
        ],
      })
      .mockResolvedValueOnce({
        choices: [
          {
            message: {
              content: JSON.stringify({
                patchedCode:
                  "import { query } from '../db/connection';\nexport async function getUserProfile(userId: string) {\n  const results = await query('SELECT * FROM users WHERE id = $1', [userId]);\n  return results[0] || null;\n}\n",
                explanation: 'Parameterized SQL query to prevent SQL injection.',
              }),
            },
          },
        ],
      });

    const agent = new PatchAgent({
      scanId,
      target: 'https://github.com/octocat/hello-world',
    });

    const result = await agent.execute();

    expect(result.success).toBe(true);
    expect(result.nextStep).toBe('REPORT');
    expect(result.patches).toHaveLength(2);

    expect(spies.queriedTables.filter((t) => t === 'confirmed_findings')).toHaveLength(1);
    expect(spies.queriedTables).not.toContain('candidate_findings');

    expect(mockChatCompletionsCreate).toHaveBeenCalledTimes(2);
    const firstPrompt = mockChatCompletionsCreate.mock.calls[0][0].messages[0].content;
    expect(firstPrompt).toContain('File Path: src/api/auth.ts');
    expect(firstPrompt).toContain('Vulnerability: Hardcoded API Secret');
    expect(firstPrompt).toContain('Hardcoded secret key found in auth client.');

    const secondPrompt = mockChatCompletionsCreate.mock.calls[1][0].messages[0].content;
    expect(secondPrompt).toContain('File Path: src/db/users.ts');
    expect(secondPrompt).toContain('Vulnerability: SQL Injection in User Profile');
    expect(secondPrompt).toContain('Unsanitized userId concatenated into SQL query.');

    expect(result.patches?.[0]).toMatchObject({
      findingId: 'confirmed-finding-1',
      title: 'Hardcoded API Secret',
      fileLocation: 'src/api/auth.ts',
      sandboxPassed: true,
      explanation: 'Replaced hardcoded secret with environment variable.',
    });
    expect(result.patches?.[1]).toMatchObject({
      findingId: 'confirmed-finding-2',
      title: 'SQL Injection in User Profile',
      fileLocation: 'src/db/users.ts',
      sandboxPassed: true,
      explanation: 'Parameterized SQL query to prevent SQL injection.',
    });

    const eventTypes = spies.eventsInserted.map((e) => e.event_type);
    expect(eventTypes).toContain('PATCH_GENERATION_STARTED');
    expect(eventTypes).toContain('PR_DISPATCHED');
    expect(eventTypes).toContain('PATCHES_STORED');
    expect(eventTypes).not.toContain('PATCH_GENERATION_SKIPPED');
  });
});
