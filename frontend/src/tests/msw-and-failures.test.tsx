import { describe, it, expect } from 'vitest';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { httpJson, ApiRequestError } from '../api/client';
import { CheckoutPage } from '../features/checkout/CheckoutPage';
import { ProductDetailPage } from '../features/catalog/ProductDetailPage';
import { useCartStore } from '../features/cart/cartStore';
import { API_TEST_ORIGIN } from './msw/handlers';
import { mswServer } from './msw/server';
import { renderWithProviders } from './testUtils';

describe('MSW HTTP error handling & failure scenarios', () => {
  it('parses 200 JSON responses via MSW', async () => {
    const res = await httpJson<{ phase: string }>(API_TEST_ORIGIN, '/public/stock');
    expect(res.phase).toBe('OPEN');
  });

  it('maps 400, 404, 409, 429, and 500 responses to ApiRequestError', async () => {
    const cases: Array<[number, string]> = [
      [400, 'BAD_REQUEST'],
      [404, 'NOT_FOUND'],
      [409, 'CONFLICT'],
      [429, 'RATE_LIMITED'],
      [500, 'SERVER_ERROR'],
    ];

    for (const [status, expectedCode] of cases) {
      mswServer.use(
        http.get(`${API_TEST_ORIGIN}/public/stock`, () =>
          HttpResponse.json(
            {
              code: status === 400 ? 'BAD_REQUEST' : undefined,
              message: `Error ${status}`,
              fieldErrors: status === 400 ? { mobile: 'Invalid' } : undefined,
            },
            { status, headers: status === 429 ? { 'Retry-After': '12' } : undefined }
          )
        )
      );

      await expect(httpJson(API_TEST_ORIGIN, '/public/stock')).rejects.toMatchObject({
        name: 'ApiRequestError',
        code: expectedCode,
        status,
      });
    }
  });

  it('handles network disconnect failures cleanly', async () => {
    mswServer.use(
      http.get(`${API_TEST_ORIGIN}/public/stock`, () => HttpResponse.error())
    );
    await expect(httpJson(API_TEST_ORIGIN, '/public/stock')).rejects.toThrow();
  });

  it('validates checkout fields and enforces size selection on ProductDetailPage', async () => {
    useCartStore.getState().clearCart();

    renderWithProviders(<ProductDetailPage />, {
      route: '/products/fan-tee',
      path: '/products/:slug',
    });

    // Clicking Add to bag without choosing size shows validation alert
    fireEvent.click(screen.getByRole('button', { name: /Add to bag/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/choose a size first/i);

    // Choose size L and add to bag
    fireEvent.click(screen.getByRole('button', { name: 'L' }));
    fireEvent.click(screen.getByRole('button', { name: /Add to bag/i }));
    expect(useCartStore.getState().lines).toEqual([
      { productId: 'fan-tee', size: 'L', quantity: 1 },
    ]);
  });

  it('validates CheckoutPage form inputs and loads server quote', async () => {
    useCartStore.getState().clearCart();
    useCartStore.getState().addItem('fan-tee', 'M', 1, 10);

    renderWithProviders(<CheckoutPage />);

    await waitFor(() => {
      expect(screen.getByText(/Quote valid until/i)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Continue to payment/i }));

    await waitFor(() => {
      expect(screen.getByText(/Enter your full name/i)).toBeInTheDocument();
      expect(screen.getByText(/Enter a 10-digit Indian mobile number/i)).toBeInTheDocument();
      expect(screen.getByText(/Enter a valid 6-digit PIN code/i)).toBeInTheDocument();
    });
  });

  it('normalizes ApiRequestError fieldErrors cleanly', () => {
    const err = new ApiRequestError({
      code: 'VALIDATION_ERROR',
      message: 'Check fields',
      status: 400,
      fieldErrors: { pin: 'Bad PIN' },
    });
    expect(err.fieldErrors?.pin).toBe('Bad PIN');
    expect(err.status).toBe(400);
  });
});
