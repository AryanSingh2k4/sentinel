/**
 * @jest-environment node
 */

import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { requireAuthenticatedUser } from '@/lib/supabase/server';

jest.mock('@supabase/ssr', () => ({
  createServerClient: jest.fn(),
}));

jest.mock('next/headers', () => ({
  cookies: jest.fn(),
}));

const mockedCreateServerClient = createServerClient as jest.MockedFunction<typeof createServerClient>;
const mockedCookies = cookies as jest.MockedFunction<typeof cookies>;

describe('requireAuthenticatedUser', () => {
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

  it('returns 401 Unauthorized in production when user is null and ENFORCE_AUTH is unset', async () => {
    (process.env as Record<string, string | undefined>).NODE_ENV = 'production';
    mockGetUser.mockResolvedValue({ data: { user: null }, error: null });

    const result = await requireAuthenticatedUser();

    expect(result.user).toBeNull();
    expect(result.response).not.toBeNull();
    expect(result.response?.status).toBe(401);
    await expect(result.response?.json()).resolves.toEqual({ error: 'Unauthorized' });
  });

  it('returns 401 Unauthorized in production even when ENFORCE_AUTH=false', async () => {
    (process.env as Record<string, string | undefined>).NODE_ENV = 'production';
    process.env.ENFORCE_AUTH = 'false';
    mockGetUser.mockResolvedValue({ data: { user: null }, error: null });

    const result = await requireAuthenticatedUser();

    expect(result.user).toBeNull();
    expect(result.response?.status).toBe(401);
    await expect(result.response?.json()).resolves.toEqual({ error: 'Unauthorized' });
  });

  it('returns 401 Unauthorized in production when auth.getUser returns an error', async () => {
    (process.env as Record<string, string | undefined>).NODE_ENV = 'production';
    mockGetUser.mockResolvedValue({
      data: { user: null },
      error: { message: 'Invalid session' },
    });

    const result = await requireAuthenticatedUser();

    expect(result.user).toBeNull();
    expect(result.response?.status).toBe(401);
    await expect(result.response?.json()).resolves.toEqual({ error: 'Unauthorized' });
  });

  it('returns authenticated user and null response in production when session is valid', async () => {
    (process.env as Record<string, string | undefined>).NODE_ENV = 'production';
    const user = { id: 'user-123', email: 'operator@example.com' };
    mockGetUser.mockResolvedValue({ data: { user }, error: null });

    const result = await requireAuthenticatedUser();

    expect(result.response).toBeNull();
    expect(result.user).toEqual(user);
  });

  it('allows unauthenticated requests in development', async () => {
    (process.env as Record<string, string | undefined>).NODE_ENV = 'development';
    mockGetUser.mockResolvedValue({ data: { user: null }, error: null });

    const result = await requireAuthenticatedUser();

    expect(result.response).toBeNull();
    expect(result.user).toBeNull();
  });
});
