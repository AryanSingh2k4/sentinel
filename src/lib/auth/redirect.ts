const CONTROL_CHARS_OR_BACKSLASH = /[\u0000-\u001f\u007f\\]/;

function parseAllowedHost(rawHost: string): string | null {
  const trimmed = rawHost.trim().toLowerCase();
  if (!trimmed || CONTROL_CHARS_OR_BACKSLASH.test(trimmed)) {
    return null;
  }

  try {
    const parsed = new URL(`https://${trimmed}`);
    if (
      parsed.username ||
      parsed.password ||
      parsed.pathname !== '/' ||
      parsed.search ||
      parsed.hash
    ) {
      return null;
    }
    return parsed.host.toLowerCase();
  } catch {
    return null;
  }
}

function getConfiguredAppOrigin(): string | null {
  const rawAppUrl = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (!rawAppUrl) {
    return null;
  }

  try {
    const parsed = new URL(rawAppUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    return parsed.origin;
  } catch {
    return null;
  }
}

function getAllowedRedirectHosts(): Set<string> {
  const rawHosts = process.env.ALLOWED_REDIRECT_HOSTS;
  if (!rawHosts) {
    return new Set();
  }

  const hosts = new Set<string>();
  for (const entry of rawHosts.split(',')) {
    const normalized = parseAllowedHost(entry);
    if (normalized) {
      hosts.add(normalized);
    }
  }
  return hosts;
}

/**
 * Resolves the trusted origin for post-authentication redirects.
 *
 * Priority:
 * 1. Explicit canonical origin from `NEXT_PUBLIC_APP_URL`.
 * 2. `x-forwarded-host` only if it matches `ALLOWED_REDIRECT_HOSTS`.
 * 3. Fallback to `requestUrl.origin` (ignoring any unvalidated forwarded host).
 */
export function resolveTrustedOrigin(request: Request, requestUrl: URL): string {
  const configuredOrigin = getConfiguredAppOrigin();
  if (configuredOrigin) {
    return configuredOrigin;
  }

  const allowedHosts = getAllowedRedirectHosts();
  if (allowedHosts.size > 0) {
    const forwardedHeader = request.headers.get('x-forwarded-host');
    const firstForwardedHost = forwardedHeader?.split(',')[0] ?? '';
    const normalizedHost = parseAllowedHost(firstForwardedHost);

    if (normalizedHost && allowedHosts.has(normalizedHost)) {
      return `https://${normalizedHost}`;
    }
  }

  return requestUrl.origin;
}

/**
 * Validates and normalizes a post-authentication `next` redirect path.
 * Only relative paths starting with a single `/` that resolve to `trustedOrigin`
 * are permitted; all other values fall back to `/`.
 */
export function sanitizeRedirectPath(
  next: string | null | undefined,
  trustedOrigin: string
): string {
  if (!next || typeof next !== 'string') {
    return '/';
  }

  if (
    CONTROL_CHARS_OR_BACKSLASH.test(next) ||
    !next.startsWith('/') ||
    next.startsWith('//')
  ) {
    return '/';
  }

  try {
    const resolved = new URL(next, trustedOrigin);
    if (resolved.origin !== trustedOrigin) {
      return '/';
    }
    return `${resolved.pathname}${resolved.search}${resolved.hash}`;
  } catch {
    return '/';
  }
}

/**
 * Builds a validated absolute redirect URL on `trustedOrigin`.
 */
export function buildSafeRedirectUrl(
  next: string | null | undefined,
  trustedOrigin: string
): URL {
  const safePath = sanitizeRedirectPath(next, trustedOrigin);
  return new URL(safePath, trustedOrigin);
}
