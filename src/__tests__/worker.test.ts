/**
 * @jest-environment node
 */
import type { Job } from 'bullmq';

const mockMaybeSingle = jest.fn();
const mockEq = jest.fn<{ maybeSingle: typeof mockMaybeSingle }, [string, unknown]>(() => ({
  maybeSingle: mockMaybeSingle,
}));
const mockSelect = jest.fn<{ eq: typeof mockEq }, [string]>(() => ({
  eq: mockEq,
}));
const mockFrom = jest.fn<{ select: typeof mockSelect }, [string]>(() => ({
  select: mockSelect,
}));

const mockReconExecute = jest.fn();
const mockSecretExecute = jest.fn();
const mockAttackExecute = jest.fn();
const mockValidationExecute = jest.fn();
const mockPatchExecute = jest.fn();
const mockReportExecute = jest.fn();

const mockWebQueueAdd = jest.fn();
const mockGitQueueAdd = jest.fn();
const mockScanQueueAdd = jest.fn();

jest.mock('bullmq', () => ({
  Worker: jest.fn(),
}));

jest.mock('../lib/queue/redis', () => ({
  redis: {},
}));

jest.mock('../lib/queue/bull', () => ({
  SCAN_QUEUE_NAME: 'scan-engine',
  WEB_QUEUE_NAME: 'web-scan-engine',
  GIT_QUEUE_NAME: 'git-scan-engine',
  scanQueue: { add: (...args: unknown[]) => mockScanQueueAdd(...args) },
  webQueue: { add: (...args: unknown[]) => mockWebQueueAdd(...args) },
  gitQueue: { add: (...args: unknown[]) => mockGitQueueAdd(...args) },
}));

jest.mock('../lib/agents/base', () => ({
  supabaseAdmin: {
    from: (table: string) => mockFrom(table),
  },
}));

jest.mock('../lib/agents/recon', () => ({
  ReconAgent: jest.fn().mockImplementation(() => ({
    execute: (...args: unknown[]) => mockReconExecute(...args),
  })),
}));

jest.mock('../lib/agents/secret', () => ({
  SecretAgent: jest.fn().mockImplementation(() => ({
    execute: (...args: unknown[]) => mockSecretExecute(...args),
  })),
}));

jest.mock('../lib/agents/attack', () => ({
  AttackAgent: jest.fn().mockImplementation(() => ({
    execute: (...args: unknown[]) => mockAttackExecute(...args),
  })),
}));

jest.mock('../lib/agents/validation', () => ({
  ValidationAgent: jest.fn().mockImplementation(() => ({
    execute: (...args: unknown[]) => mockValidationExecute(...args),
  })),
}));

jest.mock('../lib/agents/patch', () => ({
  PatchAgent: jest.fn().mockImplementation(() => ({
    execute: (...args: unknown[]) => mockPatchExecute(...args),
  })),
}));

jest.mock('../lib/agents/reporting', () => ({
  ReportAgent: jest.fn().mockImplementation(() => ({
    execute: (...args: unknown[]) => mockReportExecute(...args),
  })),
}));

import { processJob } from '../../worker';

function makeJob(data: Record<string, unknown>, queueName = 'web-scan-engine'): Job {
  return {
    id: 'job-123',
    queueName,
    data,
    updateProgress: jest.fn().mockResolvedValue(undefined),
  } as unknown as Job;
}

describe('worker processJob', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('skips execution when scanRecord does not exist in Supabase', async () => {
    mockMaybeSingle.mockResolvedValueOnce({ data: null, error: null });

    const job = makeJob({
      scanId: 'non-existent-scan-id',
      target: 'https://example.com',
      step: 'recon',
      targetType: 'web',
    });

    await processJob(job);

    expect(mockFrom).toHaveBeenCalledWith('scans');
    expect(mockEq).toHaveBeenCalledWith('id', 'non-existent-scan-id');
    expect(mockReconExecute).not.toHaveBeenCalled();
    expect(mockWebQueueAdd).not.toHaveBeenCalled();
    expect(mockGitQueueAdd).not.toHaveBeenCalled();
    expect(mockScanQueueAdd).not.toHaveBeenCalled();
  });

  it('skips execution when scanId is missing from job payload', async () => {
    const job = makeJob({
      target: 'https://example.com',
      step: 'recon',
      targetType: 'web',
    });

    await processJob(job);

    expect(mockFrom).not.toHaveBeenCalled();
    expect(mockReconExecute).not.toHaveBeenCalled();
  });

  it('skips execution when scanRecord status is CANCELLED', async () => {
    mockMaybeSingle.mockResolvedValueOnce({ data: { status: 'CANCELLED' }, error: null });

    const job = makeJob({
      scanId: 'cancelled-scan-id',
      target: 'https://example.com',
      step: 'recon',
      targetType: 'web',
    });

    await processJob(job);

    expect(mockReconExecute).not.toHaveBeenCalled();
    expect(mockWebQueueAdd).not.toHaveBeenCalled();
  });

  it('executes agent and enqueues nextStep when scanRecord exists and is active', async () => {
    mockMaybeSingle
      .mockResolvedValueOnce({ data: { status: 'RUNNING' }, error: null })
      .mockResolvedValueOnce({ data: { status: 'RUNNING' }, error: null });
    mockReconExecute.mockResolvedValueOnce({ success: true, nextStep: 'ATTACK' });

    const job = makeJob({
      scanId: 'active-scan-id',
      target: 'https://example.com',
      step: 'recon',
      targetType: 'web',
    });

    await processJob(job);

    expect(mockReconExecute).toHaveBeenCalledTimes(1);
    expect(mockWebQueueAdd).toHaveBeenCalledWith('ATTACK', {
      scanId: 'active-scan-id',
      target: 'https://example.com',
      step: 'ATTACK',
      targetType: 'web',
    });
  });

  it('does not enqueue nextStep if scanRecord disappears during execution', async () => {
    mockMaybeSingle
      .mockResolvedValueOnce({ data: { status: 'RUNNING' }, error: null })
      .mockResolvedValueOnce({ data: null, error: null });
    mockReconExecute.mockResolvedValueOnce({ success: true, nextStep: 'ATTACK' });

    const job = makeJob({
      scanId: 'deleted-mid-scan-id',
      target: 'https://example.com',
      step: 'recon',
      targetType: 'web',
    });

    await processJob(job);

    expect(mockReconExecute).toHaveBeenCalledTimes(1);
    expect(mockWebQueueAdd).not.toHaveBeenCalled();
  });
});
