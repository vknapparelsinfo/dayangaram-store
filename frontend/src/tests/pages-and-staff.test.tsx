import { describe, it, expect, beforeEach } from 'vitest';
import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { DropPage } from '../features/catalog/HomePage';
import { FilmPage, GalleryPage } from '../features/catalog/FilmAndGalleryPages';
import { NotFoundPage, PolicyPage } from '../features/catalog/PolicyPages';
import { CartPage } from '../features/cart/CartPage';
import { VerifyPage } from '../features/certificates/VerifyPage';
import { TrackOrderPage } from '../features/orders/OrderPages';
import {
  AdminDashboard,
  FactoryDashboard,
  FilmPartnerDashboard,
  FinanceDashboard,
  OperationsDashboard,
} from '../features/staff/StaffDashboards';
import { useCartStore } from '../features/cart/cartStore';
import { expectNoCriticalA11yViolations, renderWithProviders } from './testUtils';

describe('Customer pages & Staff dashboards integration', () => {
  beforeEach(() => {
    useCartStore.getState().clearCart();
  });

  it('renders DropPage with both tees and passes axe', async () => {
    const { container } = renderWithProviders(<DropPage />);
    expect(screen.getByRole('heading', { name: 'The drop' })).toBeInTheDocument();
    expect(screen.getByText('Fan Tee')).toBeInTheDocument();
    expect(screen.getByText('Limited Edition')).toBeInTheDocument();
    await expectNoCriticalA11yViolations(container);
  });

  it('renders CartPage empty state and populated state', () => {
    const { rerender } = renderWithProviders(<CartPage />);
    expect(screen.getByText('Your bag is empty.')).toBeInTheDocument();

    act(() => {
      useCartStore.getState().addItem('limited-edition', 'M', 1, 100);
    });
    rerender(<CartPage />);
    expect(screen.getByText('Limited Edition')).toBeInTheDocument();
    expect(screen.getAllByText('₹899').length).toBeGreaterThan(0);
  });

  it('verifies certificate statuses on VerifyPage', async () => {
    renderWithProviders(<VerifyPage />, { route: '/verify/0042', path: '/verify/:code' });
    await waitFor(() => {
      expect(screen.getByText(/0042/i)).toBeInTheDocument();
    });
  });

  it('renders FilmPage, GalleryPage, PolicyPage, NotFoundPage, and TrackOrderPage', async () => {
    renderWithProviders(<FilmPage />);
    expect(screen.getByRole('heading', { name: /The film/i })).toBeInTheDocument();

    renderWithProviders(<GalleryPage />);
    expect(screen.getByRole('button', { name: /Enlarge VJ Siddhu/i })).toBeInTheDocument();

    const { container } = renderWithProviders(<PolicyPage />, {
      route: '/policies/terms',
      path: '/policies/:slug',
    });
    expect(screen.getByText(/Frequently asked questions/i)).toBeInTheDocument();
    await expectNoCriticalA11yViolations(container);

    renderWithProviders(<NotFoundPage />);
    expect(screen.getByRole('heading', { name: /Page not found/i })).toBeInTheDocument();

    renderWithProviders(<TrackOrderPage />);
    expect(screen.getByRole('heading', { name: /Track order/i })).toBeInTheDocument();
  });

  it('renders all 5 Staff dashboards and supports Operations order search', async () => {
    renderWithProviders(<AdminDashboard />);
    expect(screen.getByRole('heading', { name: /Super Admin Dashboard/i })).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText(/Activity Audit Log/i)).toBeInTheDocument());

    renderWithProviders(<OperationsDashboard />);
    expect(screen.getByRole('heading', { name: /Operations Dashboard/i })).toBeInTheDocument();
    const search = screen.getByPlaceholderText(/Search Order ID/i);
    fireEvent.change(search, { target: { value: 'NONEXISTENT-999' } });
    await waitFor(() => expect(screen.getByText(/No matching orders found/i)).toBeInTheDocument());

    renderWithProviders(<FinanceDashboard />);
    expect(screen.getByRole('heading', { name: /Finance Dashboard/i })).toBeInTheDocument();

    renderWithProviders(<FilmPartnerDashboard />);
    expect(screen.getByRole('heading', { name: /Film Partner Dashboard/i })).toBeInTheDocument();

    renderWithProviders(<FactoryDashboard />);
    expect(screen.getByRole('heading', { name: /Factory Dashboard/i })).toBeInTheDocument();
  });
});
