/**
 * @jest-environment node
 */

import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

jest.mock('@supabase/ssr', () => ({
  createServerClient: jest.fn(),
}));

jest.mock('next/headers', () => ({
  cookies: jest.fn(),
}));

const mockSupabaseAdminFrom = jest.fn();
jest.mock('../../../lib/agents/base', () => ({
  supabaseAdmin: {
    from: (...args: unknown[]) => mockSupabaseAdminFrom(...args),
  },
}));

const mockWebQueueAdd = jest.fn();
const mockGitQueueAdd = jest.fn();
jest.mock('../../../lib/queue/bull', () => ({
  scanQueue: { add: jest.fn() },
  webQueue: { add: (...args: unknown[]) => mockWebQueueAdd(...args) },
  gitQueue: { add: (...args: unknown[]) => mockGitQueueAdd(...args) },
}));

import { POST as createScanPost } from '@/app/api/scans/route';
import { GET as getScanById, PATCH as patchScanById } from '@/app/api/scans/[scanId]/route';
import { GET as getReportByScanId } from '@/app/api/reports/[scanId]/route';
import { GET as getDashboard } from '@/app/api/dashboard/route';
import { GET as getReports } from '@/app/api/reports/route';
import { GET as getSecrets } from '@/app/api/secrets/route';

const mockedCreateServerClient = createServerClient as jest.MockedFunction<typeof createServerClient>;
const mockedCookies = cookies as jest.MockedFunction<typeof cookies>;

describe('API Route Default Production Auth Guard', () => {
  const originalEnv = process.env;
  const mockGetUser = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    process.env = { ...originalEnv };
    delete process.env.ENFORCE_AUTH;

    mockedCookies.mockResolvedValue({
      getAll: jest.fn().mockReturnValue([]),
      set: jest.fn(),
    } as never);

    mockedCreateServerClient.mockReturnValue({
      auth: {
        getUser: mockGetUser,
      },
    } as never);
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  describe('unauthenticated requests in production with ENFORCE_AUTH unset', () => {
    beforeEach(() => {
      (process.env as Record<string, string | undefined>).NODE_ENV = 'production';
      mockGetUser.mockResolvedValue({ data: { user: null }, error: null });
    });

    it('rejects POST /api/scans with 401 before parsing JSON, querying DB, or enqueueing jobs', async () => {
      const jsonSpy = jest.fn().mockResolvedValue({ target: 'https://example.com' });
      const req = { json: jsonSpy } as unknown as Request;

      const res = await createScanPost(req);

      expect(res.status).toBe(401);
      await expect(res.json()).resolves.toEqual({ error: 'Unauthorized' });
      expect(jsonSpy).not.toHaveBeenCalled();
      expect(mockSupabaseAdminFrom).not.toHaveBeenCalled();
      expect(mockWebQueueAdd).not.toHaveBeenCalled();
      expect(mockGitQueueAdd).not.toHaveBeenCalled();
    });

    it('rejects GET /api/scans/[scanId] with 401 before querying supabaseAdmin', async () => {
      const req = new Request('http://localhost:3000/api/scans/00000000-0000-0000-0000-000000000000');
      const res = await getScanById(req, {
        params: Promise.resolve({ scanId: '00000000-0000-0000-0000-000000000000' }),
      });

      expect(res.status).toBe(401);
      await expect(res.json()).resolves.toEqual({ error: 'Unauthorized' });
      expect(mockSupabaseAdminFrom).not.toHaveBeenCalled();
    });

    it('rejects PATCH /api/scans/[scanId] with 401 before parsing JSON or querying supabaseAdmin', async () => {
      const jsonSpy = jest.fn().mockResolvedValue({ action: 'cancel' });
      const req = { json: jsonSpy } as unknown as Request;
      const res = await patchScanById(req, {
        params: Promise.resolve({ scanId: '00000000-0000-0000-0000-000000000000' }),
      });

      expect(res.status).toBe(401);
      await expect(res.json()).resolves.toEqual({ error: 'Unauthorized' });
      expect(jsonSpy).not.toHaveBeenCalled();
      expect(mockSupabaseAdminFrom).not.toHaveBeenCalled();
    });

    it('rejects GET /api/reports/[scanId] with 401 before querying supabaseAdmin', async () => {
      const req = new Request('http://localhost:3000/api/reports/00000000-0000-0000-0000-000000000000');
      const res = await getReportByScanId(req, {
        params: Promise.resolve({ scanId: '00000000-0000-0000-0000-000000000000' }),
      });

      expect(res.status).toBe(401);
      await expect(res.json()).resolves.toEqual({ error: 'Unauthorized' });
      expect(mockSupabaseAdminFrom).not.toHaveBeenCalled();
    });

    it('rejects GET /api/dashboard with 401 before querying supabaseAdmin', async () => {
      const res = await getDashboard();

      expect(res.status).toBe(401);
      await expect(res.json()).resolves.toEqual({ error: 'Unauthorized' });
      expect(mockSupabaseAdminFrom).not.toHaveBeenCalled();
    });

    it('rejects GET /api/reports with 401 before querying supabaseAdmin', async () => {
      const res = await getReports();

      expect(res.status).toBe(401);
      await expect(res.json()).resolves.toEqual({ error: 'Unauthorized' });
      expect(mockSupabaseAdminFrom).not.toHaveBeenCalled();
    });

    it('rejects GET /api/secrets with 401 before querying supabaseAdmin', async () => {
      const res = await getSecrets();

      expect(res.status).toBe(401);
      await expect(res.json()).resolves.toEqual({ error: 'Unauthorized' });
      expect(mockSupabaseAdminFrom).not.toHaveBeenCalled();
    });
  });

  describe('authenticated requests in production', () => {
    beforeEach(() => {
      (process.env as Record<string, string | undefined>).NODE_ENV = 'production';
      mockGetUser.mockResolvedValue({
        data: { user: { id: 'operator-1', email: 'op@example.com' } },
        error: null,
      });
    });

    it('allows POST /api/scans past auth guard and validates request payload', async () => {
      const req = new Request('http://localhost:3000/api/scans', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ target: '' }),
      });

      const res = await createScanPost(req);

      expect(res.status).toBe(400);
      await expect(res.json()).resolves.toEqual({
        error: 'Target URL or Repository is required',
      });
    });

    it('allows GET /api/scans/[scanId] past auth guard to query supabaseAdmin', async () => {
      mockSupabaseAdminFrom.mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({ data: null, error: { message: 'Not found' } }),
          }),
        }),
      });

      const req = new Request('http://localhost:3000/api/scans/00000000-0000-0000-0000-000000000000');
      const res = await getScanById(req, {
        params: Promise.resolve({ scanId: '00000000-0000-0000-0000-000000000000' }),
      });

      expect(res.status).toBe(404);
      expect(mockSupabaseAdminFrom).toHaveBeenCalledWith('scans');
    });

    it('allows GET /api/reports/[scanId] past auth guard to query supabaseAdmin', async () => {
      mockSupabaseAdminFrom.mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({ data: null, error: { message: 'Not found' } }),
          }),
        }),
      });

      const req = new Request('http://localhost:3000/api/reports/00000000-0000-0000-0000-000000000000');
      const res = await getReportByScanId(req, {
        params: Promise.resolve({ scanId: '00000000-0000-0000-0000-000000000000' }),
      });

      expect(res.status).toBe(404);
      expect(mockSupabaseAdminFrom).toHaveBeenCalledWith('scans');
    });
  });

  describe('unauthenticated requests in development', () => {
    beforeEach(() => {
      (process.env as Record<string, string | undefined>).NODE_ENV = 'development';
      mockGetUser.mockResolvedValue({ data: { user: null }, error: null });
    });

    it('bypasses auth guard for POST /api/scans in development', async () => {
      const req = new Request('http://localhost:3000/api/scans', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ target: '' }),
      });

      const res = await createScanPost(req);

      expect(res.status).toBe(400);
      await expect(res.json()).resolves.toEqual({
        error: 'Target URL or Repository is required',
      });
    });
  });
});
