import { describe, expect, it, vi, beforeEach } from 'vitest';
import { sanitizeBreadcrumb, sanitizeEvent, sanitizeUrl, scrubString } from '../lib/monitoring';
import { httpJson, registerUnauthorizedHandler } from '../api/client';
import { mockBackend } from '../api/mockServer';
import { useCartStore } from '../features/cart/cartStore';

describe('Security & Monitoring Controls', () => {
  beforeEach(() => {
    registerUnauthorizedHandler(null);
    useCartStore.getState().clearCart();
    useCartStore.getState().clearSensitiveState();
  });

  it('redacts sensitive paths, query strings, emails, phones, order IDs, and JWTs', () => {
    expect(sanitizeUrl('https://dayangaram.in/orders/DG-7F3A91C2?proof=secret&email=a@b.com#tok')).toBe(
      'https://dayangaram.in/orders/[REDACTED]'
    );
    expect(sanitizeUrl('/verify/SECRET123?foo=bar')).toBe('/verify/[REDACTED]');
    expect(sanitizeUrl('/payment/DG-1234ABCD')).toBe('/payment/[REDACTED]');

    const scrubbed = scrubString(
      'User arjun@example.com phone 9876543210 order DG-7F3A91C2 jwt eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0.abc123 Bearer secret-bearer-123 token=mysecret'
    );
    expect(scrubbed).not.toContain('arjun@example.com');
    expect(scrubbed).not.toContain('9876543210');
    expect(scrubbed).not.toContain('DG-7F3A91C2');
    expect(scrubbed).not.toContain('eyJhbGciOiJIUzI1NiJ9');
    expect(scrubbed).not.toContain('secret-bearer-123');
    expect(scrubbed).not.toContain('mysecret');
    expect(scrubbed).toContain('[REDACTED_EMAIL]');
    expect(scrubbed).toContain('[REDACTED_PHONE]');
    expect(scrubbed).toContain('[REDACTED_ORDER]');
    expect(scrubbed).toContain('Bearer [REDACTED_TOKEN]');
    expect(scrubbed).toContain('token=[REDACTED]');
  });

  it('strips user, cookies, request bodies, and sensitive extras from Sentry events', () => {
    const cleaned = sanitizeEvent({
      type: undefined,
      user: { email: 'admin@dayangaram.in', ip_address: '1.2.3.4' },
      message: 'Failed payment for 9876543210',
      request: {
        url: 'https://dayangaram.in/checkout?otp=123456',
        cookies: { sid: 'secret' },
        data: { mobile: '9876543210', address: '42 Anna Salai' },
        query_string: 'otp=123456',
        headers: {
          authorization: 'Bearer secret-token',
          'x-order-proof': 'proof-123',
          'content-type': 'application/json',
        },
      },
      extra: {
        otp: '654321',
        orderAccessProof: 'abc',
        safeCount: 2,
      },
    });

    expect(cleaned?.user).toBeUndefined();
    expect(cleaned?.request?.cookies).toBeUndefined();
    expect(cleaned?.request?.data).toBeUndefined();
    expect(cleaned?.request?.query_string).toBeUndefined();
    expect(cleaned?.request?.url).toBe('https://dayangaram.in/checkout');
    expect(cleaned?.request?.headers).toEqual({
      authorization: '[REDACTED]',
      'x-order-proof': '[REDACTED]',
      'content-type': 'application/json',
    });
    expect(cleaned?.extra).toEqual({
      otp: '[REDACTED]',
      orderAccessProof: '[REDACTED]',
      safeCount: 2,
    });
  });

  it('drops console breadcrumbs containing sensitive keywords', () => {
    expect(sanitizeBreadcrumb({ category: 'console', message: 'OTP verified 123456' })).toBeNull();
    const safe = sanitizeBreadcrumb({
      category: 'navigation',
      data: { from: '/drop', to: '/orders/DG-7F3A91C2?proof=x' },
    });
    expect(safe?.data).toEqual({ from: '/drop', to: '/orders/[REDACTED]' });
  });

  it('clears sensitive in-memory checkout proofs while preserving non-sensitive cart lines', () => {
    useCartStore.getState().addItem('fan-tee', 'M', 1, 10);
    useCartStore.getState().setAdmissionPass('queue-pass-123');
    useCartStore.getState().setOrderAccessProof('DG-7F3A91C2', 'proof-secret');

    useCartStore.getState().clearSensitiveState();
    const state = useCartStore.getState();
    expect(state.admissionPass).toBeNull();
    expect(state.orderAccessProofs).toEqual({});
    expect(state.lines).toHaveLength(1);
  });

  it('invokes unauthorized handler cleanly on HTTP 401 responses', async () => {
    const handler = vi.fn();
    registerUnauthorizedHandler(handler);
    const origFetch = globalThis.fetch;
    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ message: 'Expired' }), {
        status: 401,
        headers: { 'content-type': 'application/json' },
      })
    );
    try {
      await expect(httpJson('https://api.dayangaram.test', '/staff/me')).rejects.toThrow(/Expired/i);
      expect(handler).toHaveBeenCalledTimes(1);
    } finally {
      globalThis.fetch = origFetch;
    }
  });

  it('persists only non-sensitive mock order display fields in sessionStorage', async () => {
    sessionStorage.clear();
    const quote = await mockBackend.createQuote([{ productId: 'fan-tee', size: 'L', quantity: 1 }]);
    await mockBackend.createOrder({
      quoteId: quote.quoteId,
      delivery: {
        name: 'Private Customer',
        mobile: '9123456789',
        email: 'private@example.com',
        address: '99 Secret Street',
        city: 'Chennai',
        state: 'Tamil Nadu',
        pin: '600002',
      },
      turnstileToken: 'mock-turnstile-token',
      idempotencyKey: 'pii-check-' + Date.now(),
    });
    const raw = sessionStorage.getItem('dg.mock.orders.v1') ?? '';
    expect(raw.length).toBeGreaterThan(0);
    expect(raw).not.toContain('9123456789');
    expect(raw).not.toContain('Private Customer');
    expect(raw).not.toContain('private@example.com');
    expect(raw).not.toContain('99 Secret Street');
    expect(raw).not.toContain('600002');
    expect(raw).not.toContain('accessProof');
    expect(raw).not.toContain('stickerCode');
    expect(raw).not.toContain('razorpayOrderId');
    expect(raw).not.toContain('ownerInitials');
  });
});
