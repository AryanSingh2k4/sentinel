/**
 * @jest-environment node
 */
import {
  validateTargetUrl,
  safeFetch,
  isDisallowedIp,
  UrlValidationError,
  type DnsLookupFn,
} from '@/lib/security/url-validator';

describe('URL and IP Validator (SSRF Protection)', () => {
  const originalAllowPrivate = process.env.ALLOW_PRIVATE_SCAN_TARGETS;
  const originalAllowedCidrs = process.env.ALLOWED_SCAN_CIDRS;

  beforeEach(() => {
    delete process.env.ALLOW_PRIVATE_SCAN_TARGETS;
    delete process.env.ALLOWED_SCAN_CIDRS;
  });

  afterAll(() => {
    if (originalAllowPrivate === undefined) {
      delete process.env.ALLOW_PRIVATE_SCAN_TARGETS;
    } else {
      process.env.ALLOW_PRIVATE_SCAN_TARGETS = originalAllowPrivate;
    }
    if (originalAllowedCidrs === undefined) {
      delete process.env.ALLOWED_SCAN_CIDRS;
    } else {
      process.env.ALLOWED_SCAN_CIDRS = originalAllowedCidrs;
    }
  });

  describe('isDisallowedIp', () => {
    it.each([
      '127.0.0.1',
      '127.255.255.254',
      '10.0.0.1',
      '10.255.0.5',
      '172.16.0.1',
      '172.31.255.254',
      '192.168.0.1',
      '192.168.1.1',
      '169.254.169.254',
      '100.64.0.1',
      '100.127.255.254',
      '0.0.0.0',
      '0.1.2.3',
      '224.0.0.1',
      '255.255.255.255',
      '::',
      '::1',
      '[::1]',
      'fe80::1',
      'fe80::1%eth0',
      'fc00::1',
      'fd12:3456:789a::1',
      'ff02::1',
      '::ffff:127.0.0.1',
      '::ffff:7f00:1',
      '::ffff:169.254.169.254',
      '::ffff:10.0.0.1',
      '::ffff:192.168.1.1',
    ])('identifies %s as disallowed', (ip) => {
      expect(isDisallowedIp(ip)).toBe(true);
    });

    it.each([
      '93.184.216.34',
      '1.1.1.1',
      '8.8.8.8',
      '140.82.121.4',
      '172.15.255.255',
      '172.32.0.1',
      '100.63.255.255',
      '100.128.0.1',
      '2606:2800:220:1:248:1893:25c8:1946',
      '::ffff:93.184.216.34',
    ])('allows public IP %s', (ip) => {
      expect(isDisallowedIp(ip)).toBe(false);
    });
  });

  describe('validateTargetUrl', () => {
    it.each([
      'http://127.0.0.1/',
      'http://127.0.0.1:8080/admin',
      'http://localhost/',
      'https://localhost:3000/api',
      'http://sub.localhost/',
      'http://[::1]/',
      'http://[::1]:8080/',
      'http://169.254.169.254/latest/meta-data/',
      'http://10.0.0.1/',
      'http://172.16.0.1/',
      'http://192.168.1.1/',
      'http://100.64.0.1/',
      'http://0.0.0.0/',
      'http://[::ffff:127.0.0.1]/',
      'http://[::ffff:169.254.169.254]/',
      'http://[fe80::1]/',
      'http://[fc00::1]/',
      'file:///etc/passwd',
      'ftp://example.com/file',
      'gopher://127.0.0.1:6379/_INFO',
      'javascript:alert(1)',
    ])('rejects disallowed target: %s', async (url) => {
      await expect(validateTargetUrl(url)).rejects.toThrow(UrlValidationError);
    });

    it('accepts public HTTPS URLs resolving to public IPs', async () => {
      const mockLookup: DnsLookupFn = async () => [
        { address: '93.184.216.34', family: 4 },
        { address: '2606:2800:220:1:248:1893:25c8:1946', family: 6 },
      ];

      const result = await validateTargetUrl('https://example.com/path', {
        lookupFn: mockLookup,
      });

      expect(result.hostname).toBe('example.com');
      expect(result.normalizedUrl).toBe('https://example.com/path');
      expect(result.resolvedAddresses).toEqual([
        '93.184.216.34',
        '2606:2800:220:1:248:1893:25c8:1946',
      ]);
    });

    it('enforces HTTPS-only when httpsOnly option is true', async () => {
      const mockLookup: DnsLookupFn = async () => [{ address: '140.82.121.4', family: 4 }];

      await expect(
        validateTargetUrl('http://github.com/org/repo', {
          httpsOnly: true,
          lookupFn: mockLookup,
        })
      ).rejects.toMatchObject({ code: 'DISALLOWED_PROTOCOL' });

      const valid = await validateTargetUrl('https://github.com/org/repo', {
        httpsOnly: true,
        lookupFn: mockLookup,
      });
      expect(valid.hostname).toBe('github.com');
    });

    it('fails closed when DNS resolution fails or returns empty results', async () => {
      const failingLookup: DnsLookupFn = async () => {
        throw new Error('ENOTFOUND');
      };
      await expect(
        validateTargetUrl('https://nonexistent.invalid', { lookupFn: failingLookup })
      ).rejects.toMatchObject({ code: 'DNS_RESOLUTION_FAILED' });

      const emptyLookup: DnsLookupFn = async () => [];
      await expect(
        validateTargetUrl('https://empty.invalid', { lookupFn: emptyLookup })
      ).rejects.toMatchObject({ code: 'DNS_RESOLUTION_FAILED' });
    });

    it('fails closed if any A or AAAA record resolves to a private IP', async () => {
      const mixedLookup: DnsLookupFn = async () => [
        { address: '93.184.216.34', family: 4 },
        { address: '127.0.0.1', family: 4 },
      ];

      await expect(
        validateTargetUrl('https://dual-homed.example.com', { lookupFn: mixedLookup })
      ).rejects.toMatchObject({ code: 'DISALLOWED_IP' });
    });

    it('supports explicit opt-in via ALLOW_PRIVATE_SCAN_TARGETS=true while still blocking non-HTTP schemes', async () => {
      process.env.ALLOW_PRIVATE_SCAN_TARGETS = 'true';

      const allowed = await validateTargetUrl('http://127.0.0.1:3000/');
      expect(allowed.hostname).toBe('127.0.0.1');

      await expect(validateTargetUrl('file:///etc/passwd')).rejects.toMatchObject({
        code: 'DISALLOWED_PROTOCOL',
      });
    });

    it('supports explicit CIDR allowlist via ALLOWED_SCAN_CIDRS', async () => {
      process.env.ALLOWED_SCAN_CIDRS = '10.20.0.0/16,127.0.0.1/32';

      const ok1 = await validateTargetUrl('http://10.20.1.5:8080/');
      expect(ok1.hostname).toBe('10.20.1.5');

      const ok2 = await validateTargetUrl('http://127.0.0.1:8080/');
      expect(ok2.hostname).toBe('127.0.0.1');

      await expect(validateTargetUrl('http://10.30.1.5/')).rejects.toMatchObject({
        code: 'DISALLOWED_IP',
      });
      await expect(validateTargetUrl('http://169.254.169.254/')).rejects.toMatchObject({
        code: 'DISALLOWED_IP',
      });
    });
  });

  describe('safeFetch', () => {
    it('blocks redirect hops to loopback or private IPs', async () => {
      const mockLookup: DnsLookupFn = async (host) => {
        if (host === 'public.example.com') {
          return [{ address: '93.184.216.34', family: 4 }];
        }
        throw new Error('ENOTFOUND');
      };

      const fetchCalls: string[] = [];
      const mockFetch = jest.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        fetchCalls.push(String(input));
        expect(init?.redirect).toBe('manual');
        return new Response(null, {
          status: 302,
          headers: { location: 'http://127.0.0.1:8080/internal-secret' },
        });
      }) as unknown as typeof fetch;

      await expect(
        safeFetch('https://public.example.com/redirect', {}, {
          lookupFn: mockLookup,
          fetchFn: mockFetch,
        })
      ).rejects.toMatchObject({ code: 'DISALLOWED_IP' });

      expect(fetchCalls).toEqual(['https://public.example.com/redirect']);
    });

    it('enforces maximum of 3 redirect hops', async () => {
      const mockLookup: DnsLookupFn = async () => [{ address: '93.184.216.34', family: 4 }];

      let hopCount = 0;
      const mockFetch = jest.fn(async () => {
        hopCount++;
        return new Response(null, {
          status: 302,
          headers: { location: `https://public.example.com/hop-${hopCount}` },
        });
      }) as unknown as typeof fetch;

      await expect(
        safeFetch('https://public.example.com/start', {}, {
          lookupFn: mockLookup,
          fetchFn: mockFetch,
        })
      ).rejects.toMatchObject({ code: 'TOO_MANY_REDIRECTS' });

      // Initial request + 3 followed hops = 4 calls total, then 4th redirect rejected
      expect(mockFetch).toHaveBeenCalledTimes(4);
    });

    it('follows valid public redirects up to 3 hops and returns final response', async () => {
      const mockLookup: DnsLookupFn = async () => [{ address: '93.184.216.34', family: 4 }];

      let call = 0;
      const mockFetch = jest.fn(async () => {
        call++;
        if (call <= 2) {
          return new Response(null, {
            status: 301,
            headers: { location: `/step-${call}` },
          });
        }
        return new Response('ok-body', { status: 200 });
      }) as unknown as typeof fetch;

      const res = await safeFetch('https://public.example.com/start', {}, {
        lookupFn: mockLookup,
        fetchFn: mockFetch,
      });

      expect(res.status).toBe(200);
      expect(await res.text()).toBe('ok-body');
      expect(mockFetch).toHaveBeenCalledTimes(3);
    });
  });
});
