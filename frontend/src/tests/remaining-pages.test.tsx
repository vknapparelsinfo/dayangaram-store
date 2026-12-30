import { describe, it, expect, beforeEach, vi } from 'vitest';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { ErrorBoundary } from '../app/ErrorBoundary';
import { ModalDialog } from '../components/ModalDialog';
import { StaffAuthPages } from './helper-auth-exports';
import { WaitingRoomPage } from '../features/checkout/WaitingRoomPage';
import { PaymentPage } from '../features/checkout/PaymentPage';
import { ProductDetailPage } from '../features/catalog/ProductDetailPage';
import { CartPage } from '../features/cart/CartPage';
import { useStaffAuthStore } from '../features/auth/authStore';
import { useCartStore } from '../features/cart/cartStore';
import { renderWithProviders } from './testUtils';

const Thrower = () => {
  throw new Error('Boom');
};

describe('Remaining pages, auth, modal, and error boundary', () => {
  beforeEach(() => {
    useCartStore.getState().clearCart();
    useStaffAuthStore.getState().clearSession();
  });

  it('catches rendering errors in ErrorBoundary', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    renderWithProviders(
      <ErrorBoundary>
        <Thrower />
      </ErrorBoundary>
    );
    expect(screen.getByText(/Something went wrong/i)).toBeInTheDocument();
    spy.mockRestore();
  });

  it('opens and closes ModalDialog', () => {
    useCartStore.getState().openModal({
      title: 'First look',
      kind: 'art',
      imageSrc: '/assets/first.webp',
      imageAlt: 'First look',
    });
    renderWithProviders(<ModalDialog />);
    expect(screen.getByRole('heading', { name: 'First look' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Close/i }));
    expect(useCartStore.getState().modal).toBeNull();
  });

  it('renders StaffLoginPage and RoleGuard redirect when unauthenticated', () => {
    renderWithProviders(<StaffAuthPages.StaffLoginPage />);
    expect(screen.getByRole('heading')).toBeInTheDocument();

    renderWithProviders(
      <StaffAuthPages.RoleGuard allowed={['admin']}>
        <div>Secret</div>
      </StaffAuthPages.RoleGuard>,
      { route: '/staff/admin' }
    );
    expect(screen.queryByText('Secret')).not.toBeInTheDocument();
  });

  it('renders WaitingRoomPage and PaymentPage fallback', async () => {
    renderWithProviders(<WaitingRoomPage />);
    expect(screen.getByRole('heading', { name: /Waiting room/i })).toBeInTheDocument();

    renderWithProviders(<PaymentPage />, {
      route: '/payment/DG-TEST',
      path: '/payment/:orderId',
    });
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Payment' })).toBeInTheDocument();
    });
  });

  it('renders Product not found for unknown product slugs with both tee links', () => {
    renderWithProviders(<ProductDetailPage />, {
      route: '/products/nonexistent-tee',
      path: '/products/:slug',
    });
    expect(screen.getByRole('heading', { name: /Product not found/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Fan Tee/i })).toHaveAttribute('href', '/products/fan-tee');
    expect(screen.getByRole('link', { name: /Limited Edition/i })).toHaveAttribute(
      'href',
      '/products/limited-edition'
    );
  });

  it('renders dual-product recommendations on empty CartPage', () => {
    renderWithProviders(<CartPage />, { route: '/cart' });
    expect(screen.getByText(/Your bag is empty/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Fan Tee/i })).toHaveAttribute('href', '/products/fan-tee');
    expect(screen.getByRole('link', { name: /Limited Edition/i })).toHaveAttribute(
      'href',
      '/products/limited-edition'
    );
  });
});
