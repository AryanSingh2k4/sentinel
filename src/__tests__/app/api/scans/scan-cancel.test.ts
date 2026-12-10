/** @jest-environment node */

import { PATCH, POST } from '../../../../app/api/scans/[scanId]/route';
import { createClient } from '../../../../lib/supabase/server';
import { supabaseAdmin } from '../../../../lib/agents/base';

jest.mock('../../../../lib/supabase/server', () => ({
  createClient: jest.fn(),
}));

jest.mock('../../../../lib/agents/base', () => ({
  supabaseAdmin: {
    from: jest.fn(),
  },
}));

const mockedCreateClient = createClient as jest.MockedFunction<typeof createClient>;
const mockedAdminFrom = supabaseAdmin.from as jest.Mock;

const TEST_SCAN_ID = '11111111-1111-4111-8111-111111111111';

function createMockSupabaseClient(options: {
  user: { id: string } | null;
  authError?: { message: string } | null;
  scanUpdateResult?: { data: any; error: any };
  eventInsertResult?: { error: any };
}) {
  const maybeSingle = jest.fn().mockResolvedValue(
    options.scanUpdateResult ?? { data: null, error: null }
  );
  const select = jest.fn().mockReturnValue({ maybeSingle });
  const eq = jest.fn().mockReturnValue({ select });
  const update = jest.fn().mockReturnValue({ eq });
  const insert = jest.fn().mockResolvedValue(
    options.eventInsertResult ?? { error: null }
  );

  const from = jest.fn((table: string) => {
    if (table === 'scans') {
      return { update };
    }
    if (table === 'events') {
      return { insert };
    }
    throw new Error(`Unexpected table: ${table}`);
  });

  const client = {
    auth: {
      getUser: jest.fn().mockResolvedValue({
        data: { user: options.user },
        error: options.authError ?? null,
      }),
    },
    from,
  };

  return { client, from, update, eq, select, maybeSingle, insert };
}

function makeRequest(method: 'PATCH' | 'POST', body: Record<string, unknown> = { action: 'cancel' }) {
  return new Request(`http://localhost/api/scans/${TEST_SCAN_ID}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

describe('/api/scans/[scanId] cancellation auth and ownership', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    jest.clearAllMocks();
    process.env = { ...originalEnv };
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  describe('when NODE_ENV=production and ENFORCE_AUTH=true', () => {
    beforeEach(() => {
      (process.env as Record<string, string | undefined>).NODE_ENV = 'production';
      process.env.ENFORCE_AUTH = 'true';
    });

    it('rejects unauthenticated PATCH requests with 401 and performs no DB mutations', async () => {
      const mock = createMockSupabaseClient({ user: null });
      mockedCreateClient.mockResolvedValue(mock.client as any);

      const res = await PATCH(makeRequest('PATCH'), {
        params: Promise.resolve({ scanId: TEST_SCAN_ID }),
      });

      expect(res.status).toBe(401);
      expect(await res.json()).toEqual({ error: 'Unauthorized' });
      expect(mock.from).not.toHaveBeenCalled();
      expect(mockedAdminFrom).not.toHaveBeenCalled();
    });

    it('rejects unauthenticated POST requests with 401 and performs no DB mutations', async () => {
      const mock = createMockSupabaseClient({ user: null });
      mockedCreateClient.mockResolvedValue(mock.client as any);

      const res = await POST(makeRequest('POST'), {
        params: Promise.resolve({ scanId: TEST_SCAN_ID }),
      });

      expect(res.status).toBe(401);
      expect(await res.json()).toEqual({ error: 'Unauthorized' });
      expect(mock.from).not.toHaveBeenCalled();
      expect(mockedAdminFrom).not.toHaveBeenCalled();
    });

    it('rejects requests with auth error with 401', async () => {
      const mock = createMockSupabaseClient({
        user: { id: 'user-1' },
        authError: { message: 'Invalid JWT' },
      });
      mockedCreateClient.mockResolvedValue(mock.client as any);

      const res = await PATCH(makeRequest('PATCH'), {
        params: Promise.resolve({ scanId: TEST_SCAN_ID }),
      });

      expect(res.status).toBe(401);
      expect(mock.from).not.toHaveBeenCalled();
      expect(mockedAdminFrom).not.toHaveBeenCalled();
    });

    it('returns 404 for cross-tenant authenticated PATCH when RLS filters out the scan', async () => {
      const mock = createMockSupabaseClient({
        user: { id: 'other-user' },
        scanUpdateResult: { data: null, error: null },
      });
      mockedCreateClient.mockResolvedValue(mock.client as any);

      const res = await PATCH(makeRequest('PATCH'), {
        params: Promise.resolve({ scanId: TEST_SCAN_ID }),
      });

      expect(res.status).toBe(404);
      expect(await res.json()).toEqual({ error: 'Scan not found' });
      expect(mock.from).toHaveBeenCalledWith('scans');
      expect(mock.from).not.toHaveBeenCalledWith('events');
      expect(mock.insert).not.toHaveBeenCalled();
      expect(mockedAdminFrom).not.toHaveBeenCalled();
    });

    it('returns 403 for cross-tenant authenticated PATCH when Postgres returns 42501', async () => {
      const mock = createMockSupabaseClient({
        user: { id: 'other-user' },
        scanUpdateResult: {
          data: null,
          error: { code: '42501', message: 'new row violates row-level security policy' },
        },
      });
      mockedCreateClient.mockResolvedValue(mock.client as any);

      const res = await PATCH(makeRequest('PATCH'), {
        params: Promise.resolve({ scanId: TEST_SCAN_ID }),
      });

      expect(res.status).toBe(403);
      expect(await res.json()).toEqual({ error: 'Forbidden' });
      expect(mock.insert).not.toHaveBeenCalled();
      expect(mockedAdminFrom).not.toHaveBeenCalled();
    });

    it('allows an authorized owner to cancel their own scan via PATCH using user-scoped RLS client', async () => {
      const cancelledScan = {
        id: TEST_SCAN_ID,
        status: 'CANCELLED',
        completed_at: '2026-12-10T00:00:00.000Z',
      };
      const mock = createMockSupabaseClient({
        user: { id: 'owner-user' },
        scanUpdateResult: { data: cancelledScan, error: null },
      });
      mockedCreateClient.mockResolvedValue(mock.client as any);

      const res = await PATCH(makeRequest('PATCH'), {
        params: Promise.resolve({ scanId: TEST_SCAN_ID }),
      });

      expect(res.status).toBe(200);
      expect(await res.json()).toEqual({
        message: 'Scan cancelled successfully',
        scan: cancelledScan,
      });
      expect(mock.from).toHaveBeenCalledWith('scans');
      expect(mock.eq).toHaveBeenCalledWith('id', TEST_SCAN_ID);
      expect(mock.from).toHaveBeenCalledWith('events');
      expect(mock.insert).toHaveBeenCalledWith(
        expect.objectContaining({
          scan_id: TEST_SCAN_ID,
          event_type: 'SCAN_CANCELLED',
        })
      );
      expect(mockedAdminFrom).not.toHaveBeenCalled();
    });

    it('allows an authorized owner to cancel their own scan via POST using user-scoped RLS client', async () => {
      const cancelledScan = {
        id: TEST_SCAN_ID,
        status: 'CANCELLED',
        completed_at: '2026-12-10T00:00:00.000Z',
      };
      const mock = createMockSupabaseClient({
        user: { id: 'owner-user' },
        scanUpdateResult: { data: cancelledScan, error: null },
      });
      mockedCreateClient.mockResolvedValue(mock.client as any);

      const res = await POST(makeRequest('POST'), {
        params: Promise.resolve({ scanId: TEST_SCAN_ID }),
      });

      expect(res.status).toBe(200);
      expect(await res.json()).toEqual({
        message: 'Scan cancelled successfully',
        scan: cancelledScan,
      });
      expect(mockedAdminFrom).not.toHaveBeenCalled();
    });
  });

  describe('when running outside production auth enforcement', () => {
    it('falls back to supabaseAdmin when unauthenticated in non-production mode', async () => {
      (process.env as Record<string, string | undefined>).NODE_ENV = 'development';
      process.env.ENFORCE_AUTH = 'false';

      const mock = createMockSupabaseClient({ user: null });
      mockedCreateClient.mockResolvedValue(mock.client as any);

      const cancelledScan = { id: TEST_SCAN_ID, status: 'CANCELLED' };
      const maybeSingle = jest.fn().mockResolvedValue({ data: cancelledScan, error: null });
      const select = jest.fn().mockReturnValue({ maybeSingle });
      const eq = jest.fn().mockReturnValue({ select });
      const update = jest.fn().mockReturnValue({ eq });
      const insert = jest.fn().mockResolvedValue({ error: null });

      mockedAdminFrom.mockImplementation((table: string) => {
        if (table === 'scans') return { update };
        if (table === 'events') return { insert };
        throw new Error(`Unexpected table: ${table}`);
      });

      const res = await PATCH(makeRequest('PATCH'), {
        params: Promise.resolve({ scanId: TEST_SCAN_ID }),
      });

      expect(res.status).toBe(200);
      expect(mockedAdminFrom).toHaveBeenCalledWith('scans');
      expect(mockedAdminFrom).toHaveBeenCalledWith('events');
      expect(mock.from).not.toHaveBeenCalled();
    });
  });
});
