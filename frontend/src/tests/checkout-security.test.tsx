import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { api } from '../api';
import { clearPrivateSession } from '../features/auth/clearSession';
import { useStaffAuthStore } from '../features/auth/authStore';
import { useCartStore } from '../features/cart/cartStore';
import { PaymentPage } from '../features/checkout/PaymentPage';
import { ConfirmationPage } from '../features/orders/OrderPages';
import type { CreateOrderResponse, OrderDetailResponse } from '../types/domain';
import { createTestQueryClient, renderWithProviders } from './testUtils';

const order: CreateOrderResponse = {
  orderId: 'DG-12345678',
  orderAccessProof: 'fixture-proof',
  razorpayOrderId: 'fixture-provider-order',
  razorpayKeyId: 'fixture-public-id',
  amount: { currency: 'INR', amountPaise: 49900 },
  holdExpiresAt: '2026-10-20T00:05:00Z',
};

const detail: OrderDetailResponse = {
  orderId: order.orderId,
  createdAt: '2026-10-20T00:00:00Z',
  paymentState: 'paid',
  fulfillmentState: 'shipped',
  lines: [],
  total: order.amount,
  gstIncluded: { currency: 'INR', amountPaise: 2376 },
  invoiceStatus: 'issued',
};

// Exercise live-mode UI branches with local fixtures and stubbed API calls.
vi.mock('../config', async (importOriginal) => {
  const config = await importOriginal<typeof import('../config')>();
  return { ...config, ENV: { ...config.ENV, apiMode: 'live' } };
});

describe('Checkout session privacy', () => {
  beforeEach(() => {
    useCartStore.getState().clearSensitiveState();
    useCartStore.getState().clearCart();
    useCartStore.getState().addItem('fan-tee', 'M', 1);
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    useStaffAuthStore.getState().clearSession();
    useCartStore.getState().clearSensitiveState();
    useCartStore.getState().clearCart();
  });

  it('keeps the payment handoff ephemeral and ignores private fields from older cart data', async () => {
    const store = useCartStore.getState();
    store.beginPayment(order);
    expect(useCartStore.getState().pendingPayment?.orderId).toBe(order.orderId);
    expect(useCartStore.getState().orderAccessProofs[order.orderId]).toBe(order.orderAccessProof);
    const saved = JSON.parse(localStorage.getItem('dg.cart.v1')!);
    expect(saved.state).toEqual({ lines: [{ productId: 'fan-tee', size: 'M', quantity: 1 }] });
    store.clearSensitiveState();
    saved.state.pendingPayment = order;
    saved.state.orderAccessProofs = { [order.orderId]: order.orderAccessProof };
    localStorage.setItem('dg.cart.v1', JSON.stringify(saved));
    await useCartStore.persist.rehydrate();
    expect(useCartStore.getState().pendingPayment).toBeNull();
    expect(useCartStore.getState().orderAccessProofs).toEqual({});
    expect(useCartStore.getState().lines).toHaveLength(1);
  });

  it('clears private query caches, proofs, admission and staff profile without emptying the bag', () => {
    const client = createTestQueryClient();
    for (const key of ['staff', 'checkout', 'orders', 'public']) client.setQueryData([key, 'data'], 42);
    useStaffAuthStore.getState().setProfile({
      userId: 'test-user', email: 'staff@example.test', name: 'Test Staff', role: 'admin',
      mfaRequired: true, mfaVerified: true, mfaEnrolled: true,
    });
    useCartStore.getState().beginPayment(order);
    useCartStore.getState().setAdmissionPass('fixture-pass');
    clearPrivateSession(client);
    expect(useStaffAuthStore.getState().profile).toBeNull();
    expect(useCartStore.getState()).toMatchObject({
      pendingPayment: null, orderAccessProofs: {}, admissionPass: null,
    });
    expect(useCartStore.getState().lines).toHaveLength(1);
    expect(client.getQueryCache().getAll().map((q) => q.queryKey)).toEqual([['public', 'data']]);
    client.clear();
  });

  it('does not restore a live payment from router history after refresh', () => {
    const check = vi.spyOn(api, 'getPaymentStatus');
    render(
      <MemoryRouter initialEntries={[{ pathname: '/payment/' + order.orderId, state: { orderInit: order } }]}>
        <Routes><Route path="/payment/:orderId" element={<PaymentPage />} /></Routes>
      </MemoryRouter>
    );
    expect(screen.getByRole('link', { name: /Track order/i })).toHaveAttribute('href', '/track');
    expect(screen.queryByRole('button', { name: /Pay with Razorpay/i })).toBeNull();
    expect(check).not.toHaveBeenCalled();
  });

  it('does not clear the bag or confirm payment for a different order', async () => {
    useCartStore.getState().beginPayment(order);
    const check = vi.spyOn(api, 'getPaymentStatus').mockResolvedValue({
      orderId: 'DG-87654321', paymentState: 'paid', retryEligible: false,
    });
    renderWithProviders(<PaymentPage />, { route: '/payment/' + order.orderId, path: '/payment/:orderId' });
    fireEvent.click(screen.getByRole('button', { name: /Check payment status/i }));
    expect(await screen.findByText(/could not match this payment/i)).toBeVisible();
    expect(check).toHaveBeenCalledWith(order.orderId, order.orderAccessProof);
    expect(useCartStore.getState().lines).toHaveLength(1);
    expect(screen.queryByRole('button', { name: /Pay with Razorpay/i })).toBeNull();
  });

  it('does not display another order on a confirmation URL', async () => {
    vi.spyOn(api, 'getOrderDetail').mockResolvedValue({ ...detail, orderId: 'DG-87654321' });
    renderWithProviders(<ConfirmationPage />, { route: '/confirmation/' + order.orderId, path: '/confirmation/:orderId' });
    expect(await screen.findByRole('heading', { name: 'Order unavailable' })).toBeVisible();
    expect(screen.queryByText('DG-87654321')).toBeNull();
  });

  it.each([
    ['https://courier.example.test/parcel/123', true],
    ['http://courier.example.test/parcel/123', false],
    ['https://user@courier.example.test/parcel/123', false],
    ['/invalid/courier-link', false],
  ] as const)('filters courier links (%s)', async (trackingUrl, allowed) => {
    vi.spyOn(api, 'getOrderDetail').mockResolvedValue({ ...detail, trackingUrl });
    renderWithProviders(<ConfirmationPage />, { route: '/confirmation/' + order.orderId, path: '/confirmation/:orderId' });
    expect(await screen.findByRole('heading', { name: /Order confirmed/i })).toBeVisible();
    const link = screen.queryByRole('link', { name: /Track shipment/i });
    if (allowed) {
      expect(link).toHaveAttribute('href', trackingUrl);
      expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    } else {
      expect(link).toBeNull();
    }
  });
});
