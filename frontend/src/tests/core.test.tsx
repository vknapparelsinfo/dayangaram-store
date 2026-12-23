import { describe, it, expect, beforeEach } from 'vitest';
import { formatMoney, formatSerial } from '../config';
import { normalizeHttpError } from '../api/client';
import { useCartStore } from '../features/cart/cartStore';
import { mockBackend } from '../api/mockServer';
import { createIntroRenderer } from '../features/cinematic/introRenderer';

describe('Domain formatting & error mapping', () => {
  it('formats paise into INR currency', () => {
    expect(formatMoney(49900)).toBe('₹499');
    expect(formatMoney({ currency: 'INR', amountPaise: 89900 })).toBe('₹899');
  });

  it('zero-pads Limited Edition serial numbers to 4 digits', () => {
    expect(formatSerial(1)).toBe('0001');
    expect(formatSerial(42)).toBe('0042');
    expect(formatSerial(1000)).toBe('1000');
  });

  it('maps HTTP 409 and 429 to structured ApiRequestError', () => {
    const conflict = normalizeHttpError(409, { message: 'Stock changed' });
    expect(conflict.code).toBe('CONFLICT');
    expect(conflict.status).toBe(409);

    const rateLimited = normalizeHttpError(429, null, '15');
    expect(rateLimited.code).toBe('RATE_LIMITED');
    expect(rateLimited.retryAfterSeconds).toBe(15);
  });
});

describe('Cart store business rules', () => {
  beforeEach(() => {
    useCartStore.getState().clearCart();
  });

  it('enforces max 1 Limited Edition tee across sizes', () => {
    const err1 = useCartStore.getState().addItem('limited-edition', 'M', 1, 100);
    expect(err1).toBeNull();
    const err2 = useCartStore.getState().addItem('limited-edition', 'L', 1, 100);
    expect(err2).toMatch(/Only one Limited Edition/i);
    expect(useCartStore.getState().lines).toHaveLength(1);
  });

  it('allows multiple Fan Tees up to available stock', () => {
    const err1 = useCartStore.getState().addItem('fan-tee', 'L', 2, 10);
    expect(err1).toBeNull();
    const err2 = useCartStore.getState().addItem('fan-tee', 'L', 9, 10);
    expect(err2).toMatch(/exceeds the available stock/i);
  });
});

describe('Mock API verification & scan-to-pack', () => {
  it('verifies genuine, unsold, and invalid certificates without leaking PII', async () => {
    const genuine = await mockBackend.verifyCertificate('0042');
    expect(genuine.status).toBe('genuine');
    expect(genuine.displayNumber).toBe('0042');
    expect(genuine.ownerInitials).toBe('AK');
    expect(JSON.stringify(genuine)).not.toContain('Arjun');
    expect(JSON.stringify(genuine)).not.toContain('9876543210');

    const unsold = await mockBackend.verifyCertificate('0999');
    expect(unsold.status).toBe('unsold');

    const invalid = await mockBackend.verifyCertificate('BAD-CODE');
    expect(invalid.status).toBe('invalid');
  });

  it('blocks scan-to-pack on sticker mismatch', async () => {
    const mismatch = await mockBackend.validateScan('DG-8B12E4D0', 'WRONG-STICKER');
    expect(mismatch.valid).toBe(false);
    await expect(mockBackend.confirmPack('DG-8B12E4D0', 'WRONG-STICKER')).rejects.toThrow();
  });
});

describe('Intro canvas renderer', () => {
  it('renders frames across all intro phases without throwing', () => {
    const gradientMock = { addColorStop: () => {} };
    const ctxMock = new Proxy(
      {
        createLinearGradient: () => gradientMock,
        createRadialGradient: () => gradientMock,
        measureText: () => ({ width: 50 }),
      },
      {
        get(target, prop) {
          if (prop in target) return (target as Record<string | symbol, unknown>)[prop];
          return () => {};
        },
        set() {
          return true;
        },
      }
    ) as unknown as CanvasRenderingContext2D;

    const imgMock = { complete: true, naturalWidth: 200, naturalHeight: 200 } as HTMLImageElement;
    const renderFrame = createIntroRenderer(ctxMock, imgMock, () => ({
      headReady: true,
      vw: 1280,
      vh: 720,
      dpr: 1,
      isMobilePortrait: false,
    }));

    expect(() => {
      renderFrame(0);
      renderFrame(2.5);
      renderFrame(5.0);
      renderFrame(7.9);
    }).not.toThrow();
  });

  it('renders short reload intro mode without throwing', () => {
    const gradientMock = { addColorStop: () => {} };
    const ctxMock = new Proxy(
      {
        createLinearGradient: () => gradientMock,
        createRadialGradient: () => gradientMock,
        measureText: () => ({ width: 50 }),
      },
      {
        get(target, prop) {
          if (prop in target) return (target as Record<string | symbol, unknown>)[prop];
          return () => {};
        },
        set() {
          return true;
        },
      }
    ) as unknown as CanvasRenderingContext2D;

    const imgMock = { complete: true, naturalWidth: 200, naturalHeight: 200 } as HTMLImageElement;
    const renderFrame = createIntroRenderer(ctxMock, imgMock, () => ({
      headReady: true,
      vw: 390,
      vh: 844,
      dpr: 1.5,
      isMobilePortrait: true,
      shortIntro: true,
    }));

    expect(() => {
      renderFrame(0);
      renderFrame(0.9);
      renderFrame(1.8);
    }).not.toThrow();
  });
});

describe('Shopping quote & cart quantity updates', () => {
  beforeEach(() => {
    useCartStore.getState().clearCart();
  });

  it('updates and removes Fan Tee quantities accurately', () => {
    useCartStore.getState().addItem('fan-tee', 'M', 2, 10);
    expect(useCartStore.getState().lines[0].quantity).toBe(2);

    const err = useCartStore.getState().updateQty(0, 1, 10);
    expect(err).toBeNull();
    expect(useCartStore.getState().lines[0].quantity).toBe(3);

    useCartStore.getState().removeLine(0);
    expect(useCartStore.getState().lines).toHaveLength(0);
  });

  it('creates an authoritative server quote for cart items', async () => {
    const quote = await mockBackend.createQuote([{ productId: 'fan-tee', size: 'L', quantity: 2 }]);
    expect(quote.quoteId).toBeTruthy();
    expect(quote.total.amountPaise).toBe(99800);
    expect(quote.gstIncluded.amountPaise).toBeGreaterThan(0);
  });
});
