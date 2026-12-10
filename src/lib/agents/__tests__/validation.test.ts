/** @jest-environment node */

const mockCreateCompletion = jest.fn();
const mockFrom = jest.fn();

jest.mock('openai', () => {
  return jest.fn().mockImplementation(() => ({
    chat: {
      completions: {
        create: (...args: unknown[]) => mockCreateCompletion(...args),
      },
    },
  }));
});

jest.mock('../base', () => {
  class MockBaseAgent {
    protected context: { scanId: string; target: string };
    constructor(context: { scanId: string; target: string }) {
      this.context = context;
    }
    protected async logEvent(eventType: string, payload: unknown) {
      await mockFrom('events').insert({
        scan_id: this.context.scanId,
        event_type: eventType,
        payload,
      });
    }
  }

  return {
    BaseAgent: MockBaseAgent,
    supabaseAdmin: {
      from: (...args: unknown[]) => mockFrom(...args),
    },
  };
});

import {
  ValidationAgent,
  getValidationConcurrency,
  DEFAULT_VALIDATION_LLM_CONCURRENCY,
  MAX_VALIDATION_LLM_CONCURRENCY,
} from '../validation';

interface MockCandidateFinding {
  id: string;
  scan_id: string;
  title: string;
  severity: string;
  reasoning: string;
  confidence: number;
  created_at: string;
}

function makeFindings(count: number): MockCandidateFinding[] {
  return Array.from({ length: count }, (_, idx) => ({
    id: `finding-${idx + 1}`,
    scan_id: 'scan-123',
    title: `Security Finding #${idx + 1}`,
    severity: idx % 2 === 0 ? 'high' : 'medium',
    reasoning: `Raw scanner output for finding-${idx + 1}`,
    confidence: 95,
    created_at: '2026-01-01T00:00:00.000Z',
  }));
}

interface SupabaseMockControls {
  events: Array<{ scan_id: string; event_type: string; payload: unknown }>;
  scanUpdates: Array<{ status: string }>;
  confirmedInsertCalls: unknown[];
}

function setupSupabaseMock(
  findings: MockCandidateFinding[],
  confirmedInsertImpl?: (payload: unknown) => Promise<{ error: unknown }>
): SupabaseMockControls {
  const events: Array<{ scan_id: string; event_type: string; payload: unknown }> = [];
  const scanUpdates: Array<{ status: string }> = [];
  const confirmedInsertCalls: unknown[] = [];

  mockFrom.mockImplementation((table: string) => {
    if (table === 'events') {
      return {
        insert: jest.fn(async (row: { scan_id: string; event_type: string; payload: unknown }) => {
          events.push(row);
          return { error: null };
        }),
      };
    }

    if (table === 'scans') {
      return {
        update: jest.fn((payload: { status: string }) => {
          scanUpdates.push(payload);
          return {
            eq: jest.fn(async () => ({ error: null })),
          };
        }),
      };
    }

    if (table === 'candidate_findings') {
      return {
        select: jest.fn(() => ({
          eq: jest.fn(async () => ({ data: findings, error: null })),
        })),
      };
    }

    if (table === 'confirmed_findings') {
      return {
        insert: jest.fn(async (payload: unknown) => {
          confirmedInsertCalls.push(payload);
          if (confirmedInsertImpl) {
            return confirmedInsertImpl(payload);
          }
          return { error: null };
        }),
      };
    }

    throw new Error(`Unexpected table: ${table}`);
  });

  return { events, scanUpdates, confirmedInsertCalls };
}

describe('getValidationConcurrency', () => {
  it('defaults to 5 when unset, blank, or non-numeric', () => {
    expect(getValidationConcurrency(undefined)).toBe(DEFAULT_VALIDATION_LLM_CONCURRENCY);
    expect(getValidationConcurrency('')).toBe(DEFAULT_VALIDATION_LLM_CONCURRENCY);
    expect(getValidationConcurrency('   ')).toBe(DEFAULT_VALIDATION_LLM_CONCURRENCY);
    expect(getValidationConcurrency('not-a-number')).toBe(DEFAULT_VALIDATION_LLM_CONCURRENCY);
  });

  it('clamps numeric values to a safe positive integer range', () => {
    expect(getValidationConcurrency('0')).toBe(1);
    expect(getValidationConcurrency('-4')).toBe(1);
    expect(getValidationConcurrency('1')).toBe(1);
    expect(getValidationConcurrency('3')).toBe(3);
    expect(getValidationConcurrency('7.9')).toBe(7);
    expect(getValidationConcurrency('999')).toBe(MAX_VALIDATION_LLM_CONCURRENCY);
  });
});

describe('ValidationAgent', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    jest.clearAllMocks();
    process.env = { ...originalEnv };
    delete process.env.VALIDATION_LLM_CONCURRENCY;
    delete process.env.LLM_MODEL;
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  it('executes LLM triage concurrently up to the configured limit and persists in one bulk insert', async () => {
    process.env.VALIDATION_LLM_CONCURRENCY = '5';
    const findings = makeFindings(15);
    const { events, confirmedInsertCalls } = setupSupabaseMock(findings);

    let inFlight = 0;
    let maxInFlight = 0;

    mockCreateCompletion.mockImplementation(async (params: { messages: Array<{ content: string }> }) => {
      inFlight++;
      maxInFlight = Math.max(maxInFlight, inFlight);
      await new Promise((resolve) => setTimeout(resolve, 35));
      inFlight--;

      const prompt = params.messages[0].content;
      const match = prompt.match(/Security Finding #(\d+)/);
      const num = match ? Number(match[1]) : 1;
      const isFalsePositive = num % 3 === 0; // 5 false positives (#3, #6, #9, #12, #15), 10 confirmed

      return {
        choices: [
          {
            message: {
              content: JSON.stringify({
                is_false_positive: isFalsePositive,
                reason: isFalsePositive ? 'Benign pattern' : 'Confirmed vulnerability',
              }),
            },
          },
        ],
      };
    });

    const agent = new ValidationAgent({ scanId: 'scan-123', target: 'https://example.com' });
    const start = Date.now();
    const result = await agent.execute();
    const elapsedMs = Date.now() - start;

    expect(result).toEqual({ success: true, nextStep: 'PATCH' });

    // Regression check: must execute in parallel (fails if sequential) and respect upper bound
    expect(maxInFlight).toBeGreaterThan(1);
    expect(maxInFlight).toBeLessThanOrEqual(5);
    // 15 findings * 35ms sequentially would be >= 525ms; with concurrency 5 it should be ~105ms
    expect(elapsedMs).toBeLessThan(400);

    // Regression check: must issue exactly one bulk insert on the happy path
    expect(confirmedInsertCalls).toHaveLength(1);
    const insertedRows = confirmedInsertCalls[0] as Array<{
      candidate_finding_id: string;
      severity: string;
      confirmed: boolean;
    }>;
    expect(Array.isArray(insertedRows)).toBe(true);
    expect(insertedRows).toHaveLength(15);
    expect(insertedRows[0]).toEqual({
      candidate_finding_id: 'finding-1',
      severity: 'high',
      confirmed: true,
    });
    expect(insertedRows[2]).toEqual({
      candidate_finding_id: 'finding-3',
      severity: 'high',
      confirmed: false,
    });

    const finishedEvent = events.find((e) => e.event_type === 'LLM_TRIAGE_FINISHED');
    expect(finishedEvent?.payload).toEqual({
      falsePositives: 5,
      confirmedIssues: 10,
    });
  });

  it('isolates LLM errors, empty responses, and malformed JSON while persisting healthy findings', async () => {
    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    const findings = makeFindings(6);
    const { events, confirmedInsertCalls } = setupSupabaseMock(findings);

    mockCreateCompletion.mockImplementation(async (params: { messages: Array<{ content: string }> }) => {
      const prompt = params.messages[0].content;
      if (prompt.includes('Security Finding #1')) {
        return {
          choices: [
            {
              message: {
                content:
                  '<thought>Analyzing secret exposure...</thought>\n{"is_false_positive": false, "reason": "Live token"}',
              },
            },
          ],
        };
      }
      if (prompt.includes('Security Finding #2')) {
        throw new Error('Upstream rate limit 429');
      }
      if (prompt.includes('Security Finding #3')) {
        return { choices: [{ message: { content: null } }] };
      }
      if (prompt.includes('Security Finding #4')) {
        return { choices: [{ message: { content: 'No JSON object here' } }] };
      }
      if (prompt.includes('Security Finding #5')) {
        return { choices: [{ message: { content: '{ invalid json }' } }] };
      }
      return {
        choices: [
          {
            message: {
              content: '{"is_false_positive": true, "reason": "Informational only"}',
            },
          },
        ],
      };
    });

    const agent = new ValidationAgent({ scanId: 'scan-123', target: 'https://github.com/org/repo' });
    const result = await agent.execute();

    expect(result).toEqual({ success: true, nextStep: 'PATCH' });
    expect(confirmedInsertCalls).toHaveLength(1);
    expect(confirmedInsertCalls[0]).toEqual([
      { candidate_finding_id: 'finding-1', severity: 'high', confirmed: true },
      { candidate_finding_id: 'finding-6', severity: 'medium', confirmed: false },
    ]);

    const finishedEvent = events.find((e) => e.event_type === 'LLM_TRIAGE_FINISHED');
    expect(finishedEvent?.payload).toEqual({
      falsePositives: 1,
      confirmedIssues: 1,
    });

    expect(errorSpy).toHaveBeenCalledWith('LLM Error on finding finding-2:', 'Upstream rate limit 429');
    expect(errorSpy).toHaveBeenCalledWith(
      expect.stringContaining('Failed to find JSON block in finding finding-4:')
    );
    expect(errorSpy).toHaveBeenCalledWith(
      expect.stringContaining('Failed to parse JSON for finding finding-5:')
    );

    errorSpy.mockRestore();
  });

  it('falls back to per-row inserts when the batch insert returns an error and logs failed rows', async () => {
    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    const findings = makeFindings(4);
    const persistedRows: Array<{ candidate_finding_id: string; severity: string; confirmed: boolean }> = [];

    const { events, confirmedInsertCalls } = setupSupabaseMock(findings, async (payload) => {
      if (Array.isArray(payload)) {
        return { error: { message: 'batch constraint violation' } };
      }
      const row = payload as { candidate_finding_id: string; severity: string; confirmed: boolean };
      if (row.candidate_finding_id === 'finding-2') {
        return { error: { message: 'foreign key violation' } };
      }
      if (row.candidate_finding_id === 'finding-3') {
        throw new Error('connection reset');
      }
      persistedRows.push(row);
      return { error: null };
    });

    mockCreateCompletion.mockImplementation(async (params: { messages: Array<{ content: string }> }) => {
      const prompt = params.messages[0].content;
      const isFalsePositive = prompt.includes('Security Finding #4');
      return {
        choices: [
          {
            message: {
              content: JSON.stringify({ is_false_positive: isFalsePositive, reason: 'triaged' }),
            },
          },
        ],
      };
    });

    const agent = new ValidationAgent({ scanId: 'scan-123', target: 'https://example.com' });
    const result = await agent.execute();

    expect(result).toEqual({ success: true, nextStep: 'PATCH' });
    // 1 batch attempt + 4 per-row fallback attempts
    expect(confirmedInsertCalls).toHaveLength(5);
    expect(persistedRows).toEqual([
      { candidate_finding_id: 'finding-1', severity: 'high', confirmed: true },
      { candidate_finding_id: 'finding-4', severity: 'medium', confirmed: false },
    ]);

    const finishedEvent = events.find((e) => e.event_type === 'LLM_TRIAGE_FINISHED');
    expect(finishedEvent?.payload).toEqual({
      falsePositives: 1,
      confirmedIssues: 1,
    });

    expect(errorSpy).toHaveBeenCalledWith(
      'Failed to insert confirmed finding for candidate finding-2:',
      { message: 'foreign key violation' }
    );
    expect(errorSpy).toHaveBeenCalledWith(
      'Database error inserting confirmed finding for candidate finding-3:',
      expect.any(Error)
    );

    errorSpy.mockRestore();
  });

  it('falls back to per-row inserts when the batch insert throws an exception', async () => {
    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    const findings = makeFindings(2);
    const persistedRows: unknown[] = [];

    const { events, confirmedInsertCalls } = setupSupabaseMock(findings, async (payload) => {
      if (Array.isArray(payload)) {
        throw new Error('temporary network error');
      }
      persistedRows.push(payload);
      return { error: null };
    });

    mockCreateCompletion.mockResolvedValue({
      choices: [
        {
          message: {
            content: JSON.stringify({ is_false_positive: true, reason: 'False positive' }),
          },
        },
      ],
    });

    const agent = new ValidationAgent({ scanId: 'scan-123', target: 'https://example.com' });
    const result = await agent.execute();

    expect(result).toEqual({ success: true, nextStep: 'REPORT' });
    expect(confirmedInsertCalls).toHaveLength(3);
    expect(persistedRows).toHaveLength(2);

    const finishedEvent = events.find((e) => e.event_type === 'LLM_TRIAGE_FINISHED');
    expect(finishedEvent?.payload).toEqual({
      falsePositives: 2,
      confirmedIssues: 0,
    });

    errorSpy.mockRestore();
  });

  it('skips validation and routes to REPORT when there are no candidate findings', async () => {
    const { events, scanUpdates, confirmedInsertCalls } = setupSupabaseMock([]);

    const agent = new ValidationAgent({ scanId: 'scan-123', target: 'https://example.com' });
    const result = await agent.execute();

    expect(result).toEqual({ success: true, nextStep: 'REPORT' });
    expect(mockCreateCompletion).not.toHaveBeenCalled();
    expect(confirmedInsertCalls).toHaveLength(0);
    expect(events.some((e) => e.event_type === 'VALIDATION_SKIPPED')).toBe(true);
    expect(scanUpdates).toEqual([{ status: 'VALIDATION' }, { status: 'REPORTING' }]);
  });

  it('routes to REPORT without inserting when all LLM calls fail', async () => {
    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    const findings = makeFindings(3);
    const { events, confirmedInsertCalls } = setupSupabaseMock(findings);

    mockCreateCompletion.mockRejectedValue(new Error('LLM unavailable'));

    const agent = new ValidationAgent({ scanId: 'scan-123', target: 'https://example.com' });
    const result = await agent.execute();

    expect(result).toEqual({ success: true, nextStep: 'REPORT' });
    expect(confirmedInsertCalls).toHaveLength(0);
    const finishedEvent = events.find((e) => e.event_type === 'LLM_TRIAGE_FINISHED');
    expect(finishedEvent?.payload).toEqual({
      falsePositives: 0,
      confirmedIssues: 0,
    });

    errorSpy.mockRestore();
  });
});
