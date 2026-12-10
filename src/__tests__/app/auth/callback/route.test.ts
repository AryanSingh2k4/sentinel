/** @jest-environment node */

import { GET } from '@/app/auth/callback/route';
import { createClient } from '@/lib/supabase/server';

jest.mock('../../../../lib/supabase/server', () => ({
  createClient: jest.fn(),
}));

const mockedCreateClient = createClient as jest.MockedFunction<typeof createClient>;

function createMockSupabase(options?: { authError?: Error | null; hasOperator?: boolean }) {
  const { authError = null, hasOperator = true } = options ?? {};
  const single = jest.fn().mockResolvedValue({
    data: hasOperator ? { id: 'op-1' } : null,
  });
  const eq = jest.fn().mockReturnValue({ single });
  const select = jest.fn().mockReturnValue({ eq });
  const insert = jest.fn().mockResolvedValue({ error: null });

  return {
    auth: {
      exchangeCodeForSession: jest.fn().mockResolvedValue({
        data: {
          user: authError ? null : { id: 'user-1', email: 'operator@sentinel.ai' },
        },
        error: authError,
      }),
    },
    from: jest.fn().mockReturnValue({
      select,
      insert,
    }),
  };
}

describe('GET /auth/callback', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    jest.clearAllMocks();
    process.env = { ...originalEnv };
    delete process.env.NEXT_PUBLIC_APP_URL;
    delete process.env.ALLOWED_REDIRECT_HOSTS;
    mockedCreateClient.mockResolvedValue(createMockSupabase() as never);
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  describe('valid relative next paths', () => {
    it('redirects to root when next is omitted', async () => {
      const request = new Request('http://127.0.0.1:3000/auth/callback?code=valid-code');
      const response = await GET(request);

      expect(response.status).toBe(307);
      expect(response.headers.get('location')).toBe('http://127.0.0.1:3000/');
    });

    it('redirects to / when next=/', async () => {
      const request = new Request('http://127.0.0.1:3000/auth/callback?code=valid-code&next=/');
      const response = await GET(request);

      expect(response.status).toBe(307);
      expect(response.headers.get('location')).toBe('http://127.0.0.1:3000/');
    });

    it('redirects to /auth/update-password for password reset flow', async () => {
      const request = new Request(
        'http://127.0.0.1:3000/auth/callback?code=valid-code&next=%2Fauth%2Fupdate-password'
      );
      const response = await GET(request);

      expect(response.status).toBe(307);
      expect(response.headers.get('location')).toBe(
        'http://127.0.0.1:3000/auth/update-password'
      );
    });

    it('preserves query parameters on valid relative paths', async () => {
      const request = new Request(
        'http://127.0.0.1:3000/auth/callback?code=valid-code&next=%2Fscans%2F123%3Ftab%3Dfindings'
      );
      const response = await GET(request);

      expect(response.status).toBe(307);
      expect(response.headers.get('location')).toBe(
        'http://127.0.0.1:3000/scans/123?tab=findings'
      );
    });
  });

  describe('hostile next inputs', () => {
    it.each([
      ['userinfo injection (@example.invalid)', '@example.invalid'],
      ['protocol-relative URL (//example.invalid)', '//example.invalid'],
      ['backslash protocol-relative (/\\example.invalid)', '/\\example.invalid'],
      ['absolute HTTPS URL', 'https://example.invalid'],
      ['absolute HTTP URL', 'http://example.invalid/phish'],
      ['javascript scheme', 'javascript:alert(1)'],
      ['embedded tab before slash', '/\t/example.invalid'],
      ['CRLF injection', '/auth\r\nLocation: https://example.invalid'],
      ['embedded backslash', '/auth\\example.invalid'],
      ['triple slash', '///example.invalid'],
    ])('falls back to / for %s', async (_label, maliciousNext) => {
      const url = new URL('http://127.0.0.1:3000/auth/callback');
      url.searchParams.set('code', 'valid-code');
      url.searchParams.set('next', maliciousNext);

      const request = new Request(url.toString());
      const response = await GET(request);

      expect(response.status).toBe(307);
      expect(response.headers.get('location')).toBe('http://127.0.0.1:3000/');
    });
  });

  describe('origin and x-forwarded-host handling', () => {
    it('ignores spoofed X-Forwarded-Host when no allowlist is configured', async () => {
      (process.env as Record<string, string>).NODE_ENV = 'production';

      const request = new Request('http://127.0.0.1:3000/auth/callback?code=valid-code', {
        headers: {
          'x-forwarded-host': 'example.invalid',
        },
      });
      const response = await GET(request);

      expect(response.status).toBe(307);
      expect(response.headers.get('location')).toBe('http://127.0.0.1:3000/');
    });

    it('uses NEXT_PUBLIC_APP_URL over spoofed X-Forwarded-Host', async () => {
      (process.env as Record<string, string>).NODE_ENV = 'production';
      process.env.NEXT_PUBLIC_APP_URL = 'https://sentinel.example.com/app';

      const request = new Request(
        'http://127.0.0.1:3000/auth/callback?code=valid-code&next=%2Fauth%2Fupdate-password',
        {
          headers: {
            'x-forwarded-host': 'example.invalid',
          },
        }
      );
      const response = await GET(request);

      expect(response.status).toBe(307);
      expect(response.headers.get('location')).toBe(
        'https://sentinel.example.com/auth/update-password'
      );
    });

    it('accepts X-Forwarded-Host only when listed in ALLOWED_REDIRECT_HOSTS', async () => {
      (process.env as Record<string, string>).NODE_ENV = 'production';
      process.env.ALLOWED_REDIRECT_HOSTS = 'sentinel.example.com, staging.example.com';

      const trustedRequest = new Request(
        'http://127.0.0.1:3000/auth/callback?code=valid-code&next=%2Fauth%2Fupdate-password',
        {
          headers: {
            'x-forwarded-host': 'staging.example.com',
          },
        }
      );
      const trustedResponse = await GET(trustedRequest);
      expect(trustedResponse.status).toBe(307);
      expect(trustedResponse.headers.get('location')).toBe(
        'https://staging.example.com/auth/update-password'
      );

      const spoofedRequest = new Request('http://127.0.0.1:3000/auth/callback?code=valid-code', {
        headers: {
          'x-forwarded-host': 'example.invalid',
        },
      });
      const spoofedResponse = await GET(spoofedRequest);
      expect(spoofedResponse.status).toBe(307);
      expect(spoofedResponse.headers.get('location')).toBe('http://127.0.0.1:3000/');
    });
  });

  describe('authentication failure handling', () => {
    it('redirects to login error page on trusted origin when code is missing', async () => {
      process.env.NEXT_PUBLIC_APP_URL = 'https://sentinel.example.com';

      const request = new Request('http://127.0.0.1:3000/auth/callback', {
        headers: {
          'x-forwarded-host': 'example.invalid',
        },
      });
      const response = await GET(request);

      expect(response.status).toBe(307);
      expect(response.headers.get('location')).toBe(
        'https://sentinel.example.com/login?error=OAuthFailed'
      );
    });

    it('redirects to login error page when session exchange fails', async () => {
      mockedCreateClient.mockResolvedValue(
        createMockSupabase({ authError: new Error('Invalid code') }) as never
      );

      const request = new Request('http://127.0.0.1:3000/auth/callback?code=bad-code');
      const response = await GET(request);

      expect(response.status).toBe(307);
      expect(response.headers.get('location')).toBe(
        'http://127.0.0.1:3000/login?error=OAuthFailed'
      );
    });
  });
});
