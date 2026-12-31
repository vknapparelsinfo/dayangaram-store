import { describe, expect, it, vi } from 'vitest';
import { validateClientEnvironment } from '../../build/clientEnvironment';
import vercel from '../../vercel.json';
import { httpJson } from '../api/client';
import { sanitizeEvent, sanitizeSpan, scrubValue } from '../lib/monitoring';

describe('Public build configuration', () => {
  it.each(['VITE_TURNSTILE_SECRET_KEY', 'VITE_RAZORPAY_KEY_SECRET', 'VITE_SUPABASE_SERVICE_ROLE_KEY', 'VITE_SENTRY_AUTH_TOKEN'])(
    'rejects a private setting named %s without echoing its value',
    (key) => {
      const check = () => validateClientEnvironment({ VITE_API_MODE: 'mock', [key]: 'fixture-value' }, true);
      expect(check).toThrow(key);
      expect(check).not.toThrow(/fixture-value/);
    }
  );

  it('preserves explicit mock mode and public live settings', () => {
    expect(() => validateClientEnvironment({ VITE_API_MODE: 'mock' }, true)).not.toThrow();
    expect(() => validateClientEnvironment({
      VITE_API_MODE: 'live',
      VITE_API_ORIGIN: 'https://api.example.test/v1',
      VITE_RAZORPAY_KEY_ID: 'browser-id',
      VITE_TURNSTILE_SITE_KEY: 'browser-key',
      VITE_SENTRY_DSN: 'public-dsn',
    }, true)).not.toThrow();
    expect(() => validateClientEnvironment({ VITE_API_MODE: 'live', VITE_API_ORIGIN: 'http://localhost:9000' }, true)).not.toThrow();
    expect(() => validateClientEnvironment({}, true)).toThrow(/VITE_API_MODE/);
  });

  it.each(['', 'wrong', 'http://api.example.test', 'ftp://localhost', 'https://user@api.example.test', 'https://api.example.test?key=fixture', 'https://api.example.test/#data'])(
    'rejects an unsuitable live API origin (%s)',
    (origin) => {
      expect(() => validateClientEnvironment({ VITE_API_MODE: 'live', VITE_API_ORIGIN: origin }, true)).toThrow();
    }
  );

  it('enforces a baseline while retaining the separate report-only policy', () => {
    const headers = vercel.headers.find((rule) => rule.source === '/(.*)')!.headers;
    const csp = headers.find((header) => header.key === 'Content-Security-Policy')!.value;
    expect(csp.split(';').map((v) => v.trim())).toEqual(expect.arrayContaining([
      "base-uri 'none'", "object-src 'none'", "frame-ancestors 'none'",
    ]));
    expect(headers.some((header) => header.key === 'Content-Security-Policy-Report-Only')).toBe(true);
  });
});

describe('Private requests and telemetry', () => {
  it('keeps public caching while protecting private and authenticated requests', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async () => new Response(null, { status: 204 }));
    try {
      const origin = 'https://api.example.test';
      await httpJson(origin, '/public/stock');
      await httpJson(origin, '/staff/me');
      await httpJson(origin, '/orders/DG-12345678', { headers: { 'X-Order-Proof': 'fixture' } });
      await httpJson(origin, '/public/settings', { token: 'fixture' });
      expect(fetchMock.mock.calls[0][1]?.cache).toBeUndefined();
      for (const [, init] of fetchMock.mock.calls.slice(1)) {
        expect(init).toMatchObject({
          cache: 'no-store', redirect: 'error', referrerPolicy: 'no-referrer', credentials: 'include',
        });
      }
    } finally {
      fetchMock.mockRestore();
    }
  });

  it('redacts nested contact fields, one-time codes, queue tickets and deep data', () => {
    const cleaned = sanitizeEvent({
      type: undefined,
      message: 'OTP 908177 for https://example.test/verify/fixture-certificate?key=fixture',
      transaction: '/orders/fixture-order?token=fixture',
      tags: { customerName: 'fixture-name' },
      extra: { deliveryAddress: 'fixture-address', queueTicket: 'fixture-ticket', phone_number: '9876543210' },
    });
    expect(JSON.stringify(cleaned)).not.toMatch(/fixture|908177|9876543210/);
    const deep = { a: { b: { c: { d: { e: { f: { private: 'fixture' } } } } } } };
    expect(JSON.stringify(scrubValue(deep))).not.toContain('fixture');
  });

  it('omits URL query data, private labels and links in performance spans', () => {
    const span = sanitizeSpan({
      name: 'GET /orders/fixture-order?phone=1234',
      attributes: { 'sentry.op': 'http.client', 'http.response.status_code': 200, 'url.full': 'fixture-url', otp: 908177 },
      links: [{ attributes: { value: 'fixture-link' } }],
    });
    expect(span.attributes).toEqual({ 'sentry.op': 'http.client', 'http.response.status_code': 200 });
    expect(JSON.stringify(span)).not.toMatch(/fixture|908177|1234/);
  });
});
