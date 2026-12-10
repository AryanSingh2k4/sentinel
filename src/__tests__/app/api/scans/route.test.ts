/**
 * @jest-environment node
 */
import dns from 'dns';

const mockFrom = jest.fn();
const mockWebAdd = jest.fn();
const mockGitAdd = jest.fn();

jest.mock('../../../../lib/supabase/server', () => ({
  createClient: jest.fn(async () => ({
    auth: {
      getUser: jest.fn(async () => ({ data: { user: null } })),
    },
  })),
}));

jest.mock('../../../../lib/agents/base', () => ({
  supabaseAdmin: {
    from: (...args: unknown[]) => mockFrom(...args),
  },
}));

jest.mock('../../../../lib/queue/bull', () => ({
  scanQueue: { add: jest.fn() },
  webQueue: { add: (...args: unknown[]) => mockWebAdd(...args) },
  gitQueue: { add: (...args: unknown[]) => mockGitAdd(...args) },
}));

import { POST } from '@/app/api/scans/route';

describe('POST /api/scans SSRF Intake Validation', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    delete process.env.ALLOW_PRIVATE_SCAN_TARGETS;
    delete process.env.ALLOWED_SCAN_CIDRS;
  });

  it.each([
    'http://127.0.0.1:8080/',
    'http://localhost:3000/',
    'http://[::1]:8080/',
    'http://169.254.169.254/latest/meta-data/',
    'http://10.0.0.1/',
    'http://192.168.1.1/',
    'http://[::ffff:127.0.0.1]/',
    'file:///etc/passwd',
    'ftp://example.com/secret',
  ])('returns HTTP 400 and performs zero DB inserts or queue writes for %s', async (target) => {
    const req = new Request('http://sentinel.local/api/scans', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ target }),
    });

    const res = await POST(req);
    const json = await res.json();

    expect(res.status).toBe(400);
    expect(json.error).toBeDefined();
    expect(json.error).not.toMatch(/127\.0\.0\.1|169\.254|10\.0\.0\.1|192\.168|ENOTFOUND/i);
    expect(mockFrom).not.toHaveBeenCalled();
    expect(mockWebAdd).not.toHaveBeenCalled();
    expect(mockGitAdd).not.toHaveBeenCalled();
  });

  it('accepts a public HTTPS target, creates records, and enqueues job', async () => {
    const lookupSpy = jest
      .spyOn(dns.promises, 'lookup')
      .mockResolvedValue([{ address: '93.184.216.34', family: 4 }] as any);

    mockFrom.mockImplementation((table: string) => {
      if (table === 'targets') {
        return {
          select: () => ({
            eq: () => ({
              limit: () => ({
                maybeSingle: async () => ({ data: { id: 'target-1', domain: 'https://example.com', base_url: 'https://example.com/' } }),
              }),
            }),
          }),
        };
      }
      if (table === 'scans') {
        return {
          insert: () => ({
            select: () => ({
              single: async () => ({ data: { id: 'scan-1' }, error: null }),
            }),
          }),
        };
      }
      throw new Error(`Unexpected table: ${table}`);
    });

    try {
      const req = new Request('http://sentinel.local/api/scans', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ target: 'https://example.com' }),
      });

      const res = await POST(req);
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.scanId).toBe('scan-1');
      expect(mockWebAdd).toHaveBeenCalledTimes(1);
    } finally {
      lookupSpy.mockRestore();
    }
  });
});
