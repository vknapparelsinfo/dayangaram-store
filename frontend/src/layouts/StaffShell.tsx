import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { LayoutDashboard, LogOut, Users } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { api, isMock } from '../api';
import { ASSET_PATHS } from '../config';
import { STAFF_ADMIN_NAV, ROUTES } from '../config/navigation';
import { ROLE_DEFAULT_ROUTE, useStaffAuthStore } from '../features/auth/authStore';
import { useCartStore } from '../features/cart/cartStore';
import '../styles/staff.css';
import '../styles/staff-portal.css';

export function StaffShell() {
  const { profile, clearSession } = useStaffAuthStore();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const isAdmin = profile?.role === 'admin';
  async function logout() {
    try {
      await api.staffLogout();
    } finally {
      queryClient.removeQueries({ queryKey: ['staff'] });
      queryClient.removeQueries({ queryKey: ['orders'] });
      queryClient.removeQueries({ queryKey: ['checkout'] });
      useCartStore.getState().clearSensitiveState();
      clearSession();
      navigate(ROUTES.staffLogin, { replace: true });
    }
  }
  return (
    <div className="staff-shell">
      <div className="portal-top" role="banner">
        <div className="row">
          <Link className="flex portal-brand" to="/" aria-label="Dayangaram storefront">
            <img src={ASSET_PATHS.d} alt="" />
            DAYANGARAM <small>STAFF</small>
          </Link>
          {isAdmin && (
            <nav aria-label="Staff navigation">
              <NavLink to={ROLE_DEFAULT_ROUTE.admin}>
                <LayoutDashboard size={17} /> Store operations
              </NavLink>
              <NavLink to={ROUTES.staffFilm}>
                <Users size={17} /> VJ Team
              </NavLink>
            </nav>
          )}
          <div className="flex right">
            {isMock() && <span className="demo">Demo data</span>}
            {profile && (
              <button type="button" className="logout" title={profile.email} onClick={logout}>
                <LogOut size={16} /> Sign out
              </button>
            )}
          </div>
        </div>
      </div>
      <main className="portal-main" tabIndex={-1}>
        <Outlet />
        {isAdmin && (
          <div className="tools-nav" role="navigation" aria-label="Other staff tools">
            <b>Staff tools</b>
            {STAFF_ADMIN_NAV.filter((item) => item.to !== ROUTES.staffFilm).map((item) => (
              <NavLink key={item.to} to={item.to}>
                {item.to === ROUTES.staffOperations ? 'Dispatch' : item.label}
              </NavLink>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
