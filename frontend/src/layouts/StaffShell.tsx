import React from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { api } from '../api';
import { STAFF_ADMIN_NAV } from '../config/navigation';
import { ROLE_DEFAULT_ROUTE, useStaffAuthStore } from '../features/auth/authStore';
import '../styles/staff.css';

export const StaffShell: React.FC = () => {
  const profile = useStaffAuthStore((s) => s.profile);
  const clearSession = useStaffAuthStore((s) => s.clearSession);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = async () => {
    await api.staffLogout();
    queryClient.removeQueries({ queryKey: ['staff'] });
    clearSession();
    navigate('/staff/login', { replace: true });
  };

  const navItems = profile
    ? [
        { to: ROLE_DEFAULT_ROUTE[profile.role], label: `${profile.role.toUpperCase()} Dashboard` },
        ...(profile.role === 'admin' ? STAFF_ADMIN_NAV : []),
      ]
    : [];

  return (
    <div className="staff-shell">
      <aside className="staff-sidebar" aria-label="Staff navigation">
        <div className="staff-brand">
          <strong>DAYANGARAM</strong>
          <span>Staff Operations</span>
        </div>
        {profile && (
          <div className="staff-role-pill">
            <span>{profile.role.toUpperCase()}</span>
            <small>{profile.email}</small>
          </div>
        )}
        <nav>
          {navItems.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={location.pathname === item.to ? 'active' : ''}
            >
              {item.label}
            </Link>
          ))}
          <Link to="/">Storefront ↗</Link>
        </nav>
        {profile && (
          <button type="button" className="staff-logout" onClick={handleLogout}>
            Sign out
          </button>
        )}
      </aside>
      <main className="staff-main" tabIndex={-1}>
        <Outlet />
      </main>
    </div>
  );
};
