import React, { Suspense, useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StoreShell } from '../layouts/StoreShell';
import { HomePage } from '../features/catalog/HomePage';
import { ErrorBoundary } from './ErrorBoundary';
import { registerUnauthorizedHandler } from '../api/client';
import { useCartStore } from '../features/cart/cartStore';
import { useStaffAuthStore } from '../features/auth/authStore';

const DropPage = React.lazy(() =>
  import('../features/catalog/DropPage').then((m) => ({ default: m.DropPage }))
);
const ProductDetailPage = React.lazy(() =>
  import('../features/catalog/ProductDetailPage').then((m) => ({ default: m.ProductDetailPage }))
);
const FilmPage = React.lazy(() =>
  import('../features/catalog/FilmAndGalleryPages').then((m) => ({ default: m.FilmPage }))
);
const GalleryPage = React.lazy(() =>
  import('../features/catalog/FilmAndGalleryPages').then((m) => ({ default: m.GalleryPage }))
);
const PolicyPage = React.lazy(() =>
  import('../features/catalog/PolicyPages').then((m) => ({ default: m.PolicyPage }))
);
const NotFoundPage = React.lazy(() =>
  import('../features/catalog/PolicyPages').then((m) => ({ default: m.NotFoundPage }))
);
const CartPage = React.lazy(() =>
  import('../features/cart/CartPage').then((m) => ({ default: m.CartPage }))
);
const CheckoutPage = React.lazy(() =>
  import('../features/checkout/CheckoutPage').then((m) => ({ default: m.CheckoutPage }))
);
const WaitingRoomPage = React.lazy(() =>
  import('../features/checkout/WaitingRoomPage').then((m) => ({ default: m.WaitingRoomPage }))
);
const PaymentPage = React.lazy(() =>
  import('../features/checkout/PaymentPage').then((m) => ({ default: m.PaymentPage }))
);
const ConfirmationPage = React.lazy(() =>
  import('../features/orders/OrderPages').then((m) => ({ default: m.ConfirmationPage }))
);
const OrderDetailPage = React.lazy(() =>
  import('../features/orders/OrderPages').then((m) => ({ default: m.OrderDetailPage }))
);
const TrackOrderPage = React.lazy(() =>
  import('../features/orders/OrderPages').then((m) => ({ default: m.TrackOrderPage }))
);
const VerifyPage = React.lazy(() =>
  import('../features/certificates/VerifyPage').then((m) => ({ default: m.VerifyPage }))
);
const MenuPreviewPage = React.lazy(() =>
  import('../features/previews/MenuPreviewPage').then((m) => ({ default: m.MenuPreviewPage }))
);
const PricingPreviewPage = React.lazy(() =>
  import('../features/previews/PricingPreviewPage').then((m) => ({ default: m.PricingPreviewPage }))
);

// Route-split staff bundle (not loaded on public storefront)
const StaffShell = React.lazy(() =>
  import('../layouts/StaffShell').then((m) => ({ default: m.StaffShell }))
);
const StaffLoginPage = React.lazy(() =>
  import('../features/auth/StaffAuthPages').then((m) => ({ default: m.StaffLoginPage }))
);
const StaffMfaPage = React.lazy(() =>
  import('../features/auth/StaffAuthPages').then((m) => ({ default: m.StaffMfaPage }))
);
const RoleGuard = React.lazy(() =>
  import('../features/auth/StaffAuthPages').then((m) => ({ default: m.RoleGuard }))
);
const AdminDashboard = React.lazy(() =>
  import('../features/staff/StaffDashboards').then((m) => ({ default: m.AdminDashboard }))
);
const OperationsDashboard = React.lazy(() =>
  import('../features/staff/StaffDashboards').then((m) => ({ default: m.OperationsDashboard }))
);
const FinanceDashboard = React.lazy(() =>
  import('../features/staff/StaffDashboards').then((m) => ({ default: m.FinanceDashboard }))
);
const FilmPartnerDashboard = React.lazy(() =>
  import('../features/staff/StaffDashboards').then((m) => ({ default: m.FilmPartnerDashboard }))
);
const FactoryDashboard = React.lazy(() =>
  import('../features/staff/StaffDashboards').then((m) => ({ default: m.FactoryDashboard }))
);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

// Map legacy hash routes (#fan, #limited, #drop, #track, #verify/<code>, #help, #film, #journal)
const LegacyHashRedirect: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    registerUnauthorizedHandler(() => {
      queryClient.removeQueries({ queryKey: ['staff'] });
      queryClient.removeQueries({ queryKey: ['orders'] });
      useCartStore.getState().clearSensitiveState();
      useStaffAuthStore.getState().clearSession();
      if (
        window.location.pathname.startsWith('/staff/') &&
        window.location.pathname !== '/staff/login' &&
        window.location.pathname !== '/staff/mfa'
      ) {
        navigate('/staff/login', { replace: true });
      }
    });
    return () => registerUnauthorizedHandler(null);
  }, [navigate]);

  useEffect(() => {
    const hash = location.hash;
    if (!hash || hash === '#home' || hash === '#main') return;
    const raw = hash.replace(/^#/, '');
    const [seg, arg] = raw.split('/');
    const map: Record<string, string> = {
      fan: '/products/fan-tee',
      limited: '/products/limited-edition',
      drop: '/drop',
      film: '/film',
      journal: '/gallery',
      gallery: '/gallery',
      cart: '/cart',
      checkout: '/checkout',
      wait: '/waiting-room',
      track: '/track',
      help: '/policies/terms',
    };
    if (seg === 'verify') {
      navigate(arg ? `/verify/${encodeURIComponent(arg)}` : '/verify', { replace: true });
      return;
    }
    if (map[seg]) {
      navigate(map[seg], { replace: true });
    }
  }, [location.hash, navigate]);

  return null;
};

const RouteFallback: React.FC = () => (
  <section className="page paper" aria-busy="true" aria-label="Loading page">
    <div className="content">
      <div className="dg-skeleton" style={{ height: 42, width: '48%', marginBottom: '1rem' }} />
      <div className="dg-skeleton" style={{ height: 18, width: '75%', marginBottom: '0.6rem' }} />
      <div className="dg-skeleton" style={{ height: 18, width: '60%' }} />
    </div>
  </section>
);

export const App: React.FC = () => (
  <QueryClientProvider client={queryClient}>
    <BrowserRouter>
      <ErrorBoundary>
        <LegacyHashRedirect />
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            <Route element={<StoreShell />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/drop" element={<DropPage />} />
              <Route path="/products/:slug" element={<ProductDetailPage />} />
              <Route path="/film" element={<FilmPage />} />
              <Route path="/gallery" element={<GalleryPage />} />
              <Route path="/cart" element={<CartPage />} />
              <Route path="/checkout" element={<CheckoutPage />} />
              <Route path="/waiting-room" element={<WaitingRoomPage />} />
              <Route path="/payment/:orderId" element={<PaymentPage />} />
              <Route path="/confirmation/:orderId" element={<ConfirmationPage />} />
              <Route path="/track" element={<TrackOrderPage />} />
              <Route path="/orders/:orderId" element={<OrderDetailPage />} />
              <Route path="/verify" element={<VerifyPage />} />
              <Route path="/verify/:code" element={<VerifyPage />} />
              <Route path="/policies/:slug" element={<PolicyPage />} />
              <Route path="/contact" element={<PolicyPage />} />
              <Route path="/preview/menu" element={<MenuPreviewPage />} />
              <Route path="/preview/pricing" element={<PricingPreviewPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>

          <Route
            path="/staff/login"
            element={
              <Suspense fallback={<div style={{ padding: '2rem' }}>Loading…</div>}>
                <StaffLoginPage />
              </Suspense>
            }
          />
          <Route
            path="/staff/mfa"
            element={
              <Suspense fallback={<div style={{ padding: '2rem' }}>Loading…</div>}>
                <StaffMfaPage />
              </Suspense>
            }
          />

          <Route
            path="/staff"
            element={
              <Suspense fallback={<div style={{ padding: '2rem' }}>Loading staff portal…</div>}>
                <StaffShell />
              </Suspense>
            }
          >
            <Route
              path="admin"
              element={
                <RoleGuard allowed={['admin']}>
                  <AdminDashboard />
                </RoleGuard>
              }
            />
            <Route
              path="operations"
              element={
                <RoleGuard allowed={['admin', 'operations']}>
                  <OperationsDashboard />
                </RoleGuard>
              }
            />
            <Route
              path="finance"
              element={
                <RoleGuard allowed={['admin', 'finance']}>
                  <FinanceDashboard />
                </RoleGuard>
              }
            />
            <Route
              path="film"
              element={
                <RoleGuard allowed={['admin', 'film']}>
                  <FilmPartnerDashboard />
                </RoleGuard>
              }
            />
            <Route
              path="factory"
              element={
                <RoleGuard allowed={['admin', 'factory']}>
                  <FactoryDashboard />
                </RoleGuard>
              }
            />
          </Route>
        </Routes>
        </Suspense>
      </ErrorBoundary>
    </BrowserRouter>
  </QueryClientProvider>
);
