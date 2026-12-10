import dns from 'dns';
import net from 'net';

export type UrlValidationErrorCode =
  | 'INVALID_URL'
  | 'DISALLOWED_PROTOCOL'
  | 'DISALLOWED_HOST'
  | 'DNS_RESOLUTION_FAILED'
  | 'DISALLOWED_IP'
  | 'TOO_MANY_REDIRECTS'
  | 'INVALID_REDIRECT';

export const DEFAULT_PUBLIC_ERROR_MESSAGE =
  'Target URL or address is disallowed by security policy.';

export class UrlValidationError extends Error {
  public readonly code: UrlValidationErrorCode;
  public readonly publicMessage: string;

  constructor(
    code: UrlValidationErrorCode,
    message: string,
    publicMessage: string = DEFAULT_PUBLIC_ERROR_MESSAGE
  ) {
    super(message);
    this.name = 'UrlValidationError';
    this.code = code;
    this.publicMessage = publicMessage;
  }
}

export interface DnsLookupAddress {
  address: string;
  family: number;
}

export type DnsLookupFn = (
  hostname: string,
  options: { all: true }
) => Promise<DnsLookupAddress[]>;

export interface ValidateUrlOptions {
  /** Allowed URL protocols including trailing colon. Defaults to ['http:', 'https:']. */
  allowedProtocols?: string[];
  /** Shortcut to restrict protocol to ['https:'] (e.g., for Git clones). */
  httpsOnly?: boolean;
  /** Default protocol to prepend when input has no explicit scheme. If omitted, requires an explicit scheme. */
  defaultProtocol?: 'http:' | 'https:';
  /** Optional DNS lookup override (primarily for unit testing). */
  lookupFn?: DnsLookupFn;
}

export interface ValidatedTarget {
  url: URL;
  normalizedUrl: string;
  hostname: string;
  resolvedAddresses: string[];
}

export interface SafeFetchOptions extends ValidateUrlOptions {
  /** Maximum number of HTTP redirects to follow after re-validating each Location hop. Defaults to 3. */
  maxRedirects?: number;
  /** Optional fetch implementation override (primarily for unit testing). */
  fetchFn?: typeof fetch;
}

const DEFAULT_ALLOWED_PROTOCOLS = ['http:', 'https:'];
const REDIRECT_STATUS_CODES = new Set([301, 302, 303, 307, 308]);

/**
 * Private, loopback, link-local, CGNAT, unique-local, unspecified, multicast, and reserved CIDR ranges.
 * Used for both application-layer IP validation and CLI tool deny rules (e.g. httpx -deny).
 */
export const BLOCKED_IPV4_CIDRS: readonly string[] = [
  '0.0.0.0/8',       // Unspecified / "this" network (RFC 1122)
  '10.0.0.0/8',      // RFC1918 private
  '100.64.0.0/10',   // CGNAT (RFC 6598)
  '127.0.0.0/8',     // Loopback (RFC 1122)
  '169.254.0.0/16',  // Link-local / Cloud metadata (RFC 3927)
  '172.16.0.0/12',   // RFC1918 private
  '192.168.0.0/16',  // RFC1918 private
  '224.0.0.0/4',     // Multicast
  '240.0.0.0/4',     // Reserved / Broadcast
];

export const BLOCKED_IPV6_CIDRS: readonly string[] = [
  '::/128',          // Unspecified
  '::1/128',         // Loopback
  'fc00::/7',        // Unique-local IPv6 (RFC 4193)
  'fe80::/10',       // Link-local IPv6
  'ff00::/8',        // Multicast
];

export function getDefaultDenyCidrs(): string[] {
  return [...BLOCKED_IPV4_CIDRS, ...BLOCKED_IPV6_CIDRS];
}

/**
 * Returns true if the operator has explicitly opted in to scanning private/internal targets
 * via ALLOW_PRIVATE_SCAN_TARGETS=true. Disabled by default.
 */
export function isPrivateScanAllowed(): boolean {
  return process.env.ALLOW_PRIVATE_SCAN_TARGETS?.trim().toLowerCase() === 'true';
}

/**
 * Returns optional operator-configured CIDR allowlist entries from ALLOWED_SCAN_CIDRS
 * (comma-separated, e.g. "10.20.0.0/16,127.0.0.1/32").
 */
export function getAllowedScanCidrs(): string[] {
  const raw = process.env.ALLOWED_SCAN_CIDRS?.trim();
  if (!raw) return [];
  return raw
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean);
}

/**
 * Parses an IPv4 dotted-quad string into an unsigned 32-bit integer, or returns null if invalid.
 */
export function parseIpv4ToInt(ip: string): number | null {
  if (net.isIPv4(ip) === false) return null;
  const parts = ip.split('.');
  if (parts.length !== 4) return null;

  let value = 0;
  for (const part of parts) {
    const num = Number(part);
    if (!Number.isInteger(num) || num < 0 || num > 255) return null;
    value = ((value << 8) | num) >>> 0;
  }
  return value >>> 0;
}

/**
 * Parses an IPv6 address string (including :: compression, embedded IPv4 like ::ffff:127.0.0.1,
 * and zone IDs like fe80::1%eth0) into a 128-bit BigInt, or returns null if invalid.
 */
export function parseIpv6ToBigInt(rawIp: string): bigint | null {
  // Strip optional brackets and zone identifier
  let ip = rawIp.trim();
  if (ip.startsWith('[') && ip.endsWith(']')) {
    ip = ip.slice(1, -1);
  }
  const zoneIdx = ip.indexOf('%');
  if (zoneIdx !== -1) {
    ip = ip.slice(0, zoneIdx);
  }

  if (!net.isIPv6(ip)) return null;

  // Handle embedded IPv4 tail (e.g. ::ffff:127.0.0.1)
  const lastColon = ip.lastIndexOf(':');
  const tail = lastColon !== -1 ? ip.slice(lastColon + 1) : '';
  if (tail.includes('.')) {
    const ipv4Int = parseIpv4ToInt(tail);
    if (ipv4Int === null) return null;
    const high = ((ipv4Int >>> 16) & 0xffff).toString(16);
    const low = (ipv4Int & 0xffff).toString(16);
    ip = `${ip.slice(0, lastColon + 1)}${high}:${low}`;
  }

  const halves = ip.split('::');
  if (halves.length > 2) return null;

  const left = halves[0] ? halves[0].split(':') : [];
  const right = halves.length === 2 && halves[1] ? halves[1].split(':') : [];

  if (halves.length === 1 && left.length !== 8) return null;
  if (halves.length === 2 && left.length + right.length >= 8) return null;

  const missingGroups = halves.length === 2 ? 8 - (left.length + right.length) : 0;
  const groups = [...left, ...Array(missingGroups).fill('0'), ...right];
  if (groups.length !== 8) return null;

  let result = BigInt(0);
  const shift16 = BigInt(16);
  for (const group of groups) {
    if (!/^[0-9a-fA-F]{1,4}$/.test(group)) return null;
    result = (result << shift16) | BigInt(parseInt(group, 16));
  }
  return result;
}

function isIpv4IntInCidr(ipInt: number, cidr: string): boolean {
  const [network, prefixStr] = cidr.split('/');
  const netInt = parseIpv4ToInt(network);
  if (netInt === null) return false;

  const prefix = prefixStr === undefined ? 32 : Number(prefixStr);
  if (!Number.isInteger(prefix) || prefix < 0 || prefix > 32) return false;
  if (prefix === 0) return true;

  const mask = (0xffffffff << (32 - prefix)) >>> 0;
  return (ipInt & mask) >>> 0 === (netInt & mask) >>> 0;
}

function isIpv6BigIntInCidr(ipVal: bigint, cidr: string): boolean {
  const [network, prefixStr] = cidr.split('/');
  const netVal = parseIpv6ToBigInt(network);
  if (netVal === null) return false;

  const prefix = prefixStr === undefined ? 128 : Number(prefixStr);
  if (!Number.isInteger(prefix) || prefix < 0 || prefix > 128) return false;
  if (prefix === 0) return true;

  const shift = BigInt(128 - prefix);
  return (ipVal >> shift) === (netVal >> shift);
}

function isIpInCidr(ip: string, cidr: string): boolean {
  const cleanIp = stripBracketsAndZone(ip);
  if (net.isIPv4(cleanIp)) {
    const ipInt = parseIpv4ToInt(cleanIp);
    return ipInt !== null && isIpv4IntInCidr(ipInt, cidr);
  }
  if (net.isIPv6(cleanIp)) {
    const ipVal = parseIpv6BigIntOrNull(cleanIp);
    return ipVal !== null && isIpv6BigIntInCidr(ipVal, cidr);
  }
  return false;
}

function parseIpv6BigIntOrNull(ip: string): bigint | null {
  return parseIpv6ToBigInt(ip);
}

function stripBracketsAndZone(host: string): string {
  let clean = host.trim();
  if (clean.startsWith('[') && clean.endsWith(']')) {
    clean = clean.slice(1, -1);
  }
  const zoneIdx = clean.indexOf('%');
  if (zoneIdx !== -1) {
    clean = clean.slice(0, zoneIdx);
  }
  return clean;
}

function isBlockedIpv4Int(ipInt: number): boolean {
  return BLOCKED_IPV4_CIDRS.some((cidr) => isIpv4IntInCidr(ipInt, cidr));
}

/**
 * Checks whether an IPv4 or IPv6 address falls within any disallowed (loopback, RFC1918,
 * link-local, CGNAT, unique-local, unspecified, multicast, reserved, or IPv4-mapped IPv6) range.
 */
export function isDisallowedIp(rawIp: string): boolean {
  const ip = stripBracketsAndZone(rawIp);

  if (net.isIPv4(ip)) {
    const ipInt = parseIpv4ToInt(ip);
    if (ipInt === null) return true;
    return isBlockedIpv4Int(ipInt);
  }

  if (net.isIPv6(ip)) {
    const ipVal = parseIpv6ToBigInt(ip);
    if (ipVal === null) return true;

    // Check standard blocked IPv6 CIDRs
    if (BLOCKED_IPV6_CIDRS.some((cidr) => isIpv6BigIntInCidr(ipVal, cidr))) {
      return true;
    }

    // Check IPv4-mapped IPv6 (::ffff:0:0/96) -> extract embedded IPv4 and check IPv4 rules
    const upper96 = ipVal >> BigInt(32);
    const lower32 = Number(ipVal & BigInt(0xffffffff)) >>> 0;
    if (upper96 === BigInt(0xffff)) {
      return isBlockedIpv4Int(lower32);
    }

    // Check deprecated IPv4-compatible IPv6 (::/96) and NAT64 well-known prefix (64:ff9b::/96)
    if (upper96 === BigInt(0) || upper96 === BigInt('0x0064ff9b0000000000000000')) {
      return isBlockedIpv4Int(lower32);
    }

    return false;
  }

  // Fail closed on unrecognized IP format
  return true;
}

function isIpAllowedByEnv(ip: string): boolean {
  if (isPrivateScanAllowed()) {
    return true;
  }

  const allowCidrs = getAllowedScanCidrs();
  if (allowCidrs.length === 0) {
    return false;
  }

  // Also check embedded IPv4 for IPv4-mapped IPv6 addresses
  const cleanIp = stripBracketsAndZone(ip);
  if (allowCidrs.some((cidr) => isIpInCidr(cleanIp, cidr))) {
    return true;
  }

  if (net.isIPv6(cleanIp)) {
    const ipVal = parseIpv6ToBigInt(cleanIp);
    if (ipVal !== null && (ipVal >> BigInt(32)) === BigInt(0xffff)) {
      const lower32 = Number(ipVal & BigInt(0xffffffff)) >>> 0;
      const ipv4Str = [
        (lower32 >>> 24) & 0xff,
        (lower32 >>> 16) & 0xff,
        (lower32 >>> 8) & 0xff,
        lower32 & 0xff,
      ].join('.');
      return allowCidrs.some((cidr) => isIpInCidr(ipv4Str, cidr));
    }
  }

  return false;
}

/**
 * Checks whether an IP address is permitted under current security policy (including env allowlist).
 */
export function isIpAllowed(ip: string): boolean {
  if (!isDisallowedIp(ip)) {
    return true;
  }
  return isIpAllowedByEnv(ip);
}

/**
 * Returns true if the string begins with an explicit URI scheme (e.g. "http://", "file://",
 * "ftp://", "javascript:") while distinguishing bare "host:port" values like "example.com:8080".
 */
export function hasExplicitScheme(raw: string): boolean {
  const trimmed = raw.trim();
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(trimmed)) {
    return true;
  }
  // Matches non-authority schemes like "javascript:...", "data:...", "file:/etc/passwd"
  // while NOT matching "localhost:3000" or "example.com:8080/path"
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:(?!\d+(?:[/?#]|$))/.test(trimmed)) {
    return true;
  }
  return false;
}

/**
 * Normalizes a target string into a parseable URL string without masking disallowed schemes.
 */
export function normalizeTargetUrl(
  rawUrl: string,
  defaultProtocol?: 'http:' | 'https:'
): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    throw new UrlValidationError('INVALID_URL', 'Target URL is empty.');
  }

  if (hasExplicitScheme(trimmed)) {
    return trimmed;
  }

  if (defaultProtocol) {
    return `${defaultProtocol}//${trimmed}`;
  }

  return trimmed;
}

function isLocalhostName(hostname: string): boolean {
  const lower = hostname.toLowerCase().replace(/\.+$/, '');
  return lower === 'localhost' || lower.endsWith('.localhost');
}

const defaultLookupFn: DnsLookupFn = async (hostname, options) => {
  return dns.promises.lookup(hostname, options);
};

/**
 * Validates a target URL against scheme rules, hostname checks, DNS A/AAAA resolution,
 * and private/reserved IP range restrictions. Fails closed by default.
 */
export async function validateTargetUrl(
  rawUrl: string,
  options: ValidateUrlOptions = {}
): Promise<ValidatedTarget> {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) {
    throw new UrlValidationError('INVALID_URL', 'Target URL must be a non-empty string.');
  }

  const candidate = normalizeTargetUrl(rawUrl, options.defaultProtocol);

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    throw new UrlValidationError('INVALID_URL', `Invalid URL syntax: ${rawUrl}`);
  }

  const allowedProtocols = options.httpsOnly
    ? ['https:']
    : (options.allowedProtocols ?? DEFAULT_ALLOWED_PROTOCOLS);

  if (!allowedProtocols.includes(parsed.protocol.toLowerCase())) {
    throw new UrlValidationError(
      'DISALLOWED_PROTOCOL',
      `Disallowed URL scheme: ${parsed.protocol}`,
      options.httpsOnly
        ? 'Target URL must use the HTTPS protocol.'
        : 'Target URL must use HTTP or HTTPS.'
    );
  }

  const rawHostname = parsed.hostname;
  if (!rawHostname) {
    throw new UrlValidationError('INVALID_URL', 'Target URL is missing a hostname.');
  }

  const cleanHost = stripBracketsAndZone(rawHostname).replace(/\.+$/, '');
  if (!cleanHost) {
    throw new UrlValidationError('INVALID_URL', 'Target URL hostname is empty.');
  }

  // Reject localhost / *.localhost unless an explicit env allowlist is configured
  const hasEnvOverride = isPrivateScanAllowed() || getAllowedScanCidrs().length > 0;
  if (isLocalhostName(cleanHost) && !hasEnvOverride) {
    throw new UrlValidationError(
      'DISALLOWED_HOST',
      `Disallowed localhost target: ${cleanHost}`
    );
  }

  // Direct IP literal check (IPv4 or IPv6)
  if (net.isIP(cleanHost) !== 0) {
    if (!isIpAllowed(cleanHost)) {
      throw new UrlValidationError(
        'DISALLOWED_IP',
        `Disallowed target IP address: ${cleanHost}`
      );
    }
    return {
      url: parsed,
      normalizedUrl: parsed.toString(),
      hostname: cleanHost,
      resolvedAddresses: [cleanHost],
    };
  }

  // Resolve all A and AAAA records and fail closed if resolution fails or any IP is disallowed
  const lookup = options.lookupFn ?? defaultLookupFn;
  let records: DnsLookupAddress[];
  try {
    records = await lookup(cleanHost, { all: true });
  } catch {
    throw new UrlValidationError(
      'DNS_RESOLUTION_FAILED',
      `DNS resolution failed for host: ${cleanHost}`
    );
  }

  if (!Array.isArray(records) || records.length === 0) {
    throw new UrlValidationError(
      'DNS_RESOLUTION_FAILED',
      `DNS returned no records for host: ${cleanHost}`
    );
  }

  const resolvedAddresses: string[] = [];
  for (const record of records) {
    const addr = record?.address;
    if (!addr || !isIpAllowed(addr)) {
      throw new UrlValidationError(
        'DISALLOWED_IP',
        `Host ${cleanHost} resolved to disallowed IP address.`
      );
    }
    resolvedAddresses.push(addr);
  }

  return {
    url: parsed,
    normalizedUrl: parsed.toString(),
    hostname: cleanHost,
    resolvedAddresses,
  };
}

/**
 * Validates a list of URLs, partitioning them into valid and rejected entries.
 */
export async function validateTargetUrls(
  rawUrls: string[],
  options: ValidateUrlOptions = {}
): Promise<{
  valid: ValidatedTarget[];
  rejected: Array<{ url: string; reason: string; code: UrlValidationErrorCode }>;
}> {
  const valid: ValidatedTarget[] = [];
  const rejected: Array<{ url: string; reason: string; code: UrlValidationErrorCode }> = [];

  for (const rawUrl of rawUrls) {
    try {
      const validated = await validateTargetUrl(rawUrl, options);
      valid.push(validated);
    } catch (err: unknown) {
      if (err instanceof UrlValidationError) {
        rejected.push({ url: rawUrl, reason: err.publicMessage, code: err.code });
      } else {
        rejected.push({
          url: rawUrl,
          reason: DEFAULT_PUBLIC_ERROR_MESSAGE,
          code: 'INVALID_URL',
        });
      }
    }
  }

  return { valid, rejected };
}

/**
 * SSRF-safe wrapper around fetch() that validates the initial URL, disables automatic redirects
 * (redirect: 'manual'), and re-validates every Location redirect hop (up to maxRedirects, default 3).
 */
export async function safeFetch(
  rawUrl: string,
  init: RequestInit = {},
  options: SafeFetchOptions = {}
): Promise<Response> {
  const maxRedirects = options.maxRedirects ?? 3;
  const fetchImpl = options.fetchFn ?? fetch;

  let currentUrl = (await validateTargetUrl(rawUrl, options)).normalizedUrl;
  let currentInit: RequestInit = { ...init, redirect: 'manual' };

  for (let hop = 0; hop <= maxRedirects; hop++) {
    const response = await fetchImpl(currentUrl, currentInit);

    if (!REDIRECT_STATUS_CODES.has(response.status)) {
      return response;
    }

    const location = response.headers.get('location');
    if (!location) {
      return response;
    }

    // Release redirect response body to avoid socket leaks
    try {
      await response.body?.cancel();
    } catch {
      // Ignore body cancellation errors
    }

    if (hop >= maxRedirects) {
      throw new UrlValidationError(
        'TOO_MANY_REDIRECTS',
        `Exceeded maximum redirect hops (${maxRedirects}).`,
        'Target URL exceeded the maximum allowed redirects.'
      );
    }

    let nextUrl: string;
    try {
      nextUrl = new URL(location, currentUrl).toString();
    } catch {
      throw new UrlValidationError(
        'INVALID_REDIRECT',
        `Invalid redirect Location header: ${location}`
      );
    }

    const validatedNext = await validateTargetUrl(nextUrl, options);
    currentUrl = validatedNext.normalizedUrl;

    // For 303 See Other, switch to GET and drop body per HTTP semantics
    if (response.status === 303) {
      currentInit = { ...currentInit, method: 'GET', body: undefined, redirect: 'manual' };
    }
  }

  throw new UrlValidationError(
    'TOO_MANY_REDIRECTS',
    `Exceeded maximum redirect hops (${maxRedirects}).`
  );
}
