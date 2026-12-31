import React, { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import '../../styles/staff.css';
import { ASSET_PATHS } from '../../config';
import { api, isMock } from '../../api';
import { usePageMeta } from '../../hooks/usePageMeta';
import type { StaffRole } from '../../types/domain';
import { ROLE_DEFAULT_ROUTE, useStaffAuthStore } from './authStore';

export const StaffLoginPage: React.FC = () => {
  usePageMeta({
    title: 'Staff Portal — Dayangaram',
    description: 'Internal staff sign-in portal for Dayangaram operations.',
    path: '/staff/login',
    noIndex: true,
  });
  const navigate = useNavigate();
  const setProfile = useStaffAuthStore((s) => s.setProfile);

  const [email, setEmail] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const requestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await api.staffRequestOtp(email);
      setOtpSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send OTP.');
    } finally {
      setLoading(false);
    }
  };

  const verifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const profile = await api.staffVerifyOtp(email, otp);
      setProfile(profile);
      if (profile.mfaRequired && !profile.mfaVerified) {
        navigate('/staff/mfa', { replace: true });
      } else {
        navigate(ROLE_DEFAULT_ROUTE[profile.role], { replace: true });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verification failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="staff-auth-wrap">
      <div className="staff-auth-card">
        <img className="staff-mark" src={ASSET_PATHS.d} alt="Dayangaram" />
        <h1>Staff Portal</h1>
        <p className="staff-muted">Use your invited email to open your team’s dashboard.</p>

        {!otpSent ? (
          <form onSubmit={requestOtp}>
            <label>
              Staff email
              <input
                type="email"
                required
                placeholder="admin@dayangaram.in"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>
            {error && (
              <p className="staff-err" role="alert">
                {error}
              </p>
            )}
            <button type="submit" className="staff-btn-primary" disabled={loading}>
              {loading ? 'Sending code…' : 'Send one-time code'}
            </button>
          </form>
        ) : (
          <form onSubmit={verifyOtp}>
            <label>
              6-digit email code
              <input
                type="text"
                inputMode="numeric"
                required
                maxLength={6}
                placeholder="123456"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
              />
            </label>
            {error && (
              <p className="staff-err" role="alert">
                {error}
              </p>
            )}
            <button type="submit" className="staff-btn-primary" disabled={loading}>
              {loading ? 'Verifying…' : 'Verify & sign in'}
            </button>
            <button type="button" className="staff-btn-ghost" onClick={() => setOtpSent(false)}>
              Change email
            </button>
          </form>
        )}

        {isMock() && (
          <div className="staff-hint">
            Demo · VJ Team uses <code>team@dayangaram.in</code>. Store operations uses{' '}
            <code>admin@dayangaram.in</code>. Other prefixes: <code>film@</code>, <code>ops@</code>,{' '}
            <code>finance@</code>, <code>factory@</code> (any 6-digit code).
          </div>
        )}
      </div>
    </div>
  );
};

export const StaffMfaPage: React.FC = () => {
  usePageMeta({
    title: 'Staff MFA Verification — Dayangaram',
    description: 'Internal second-factor verification for Dayangaram staff.',
    path: '/staff/mfa',
    noIndex: true,
  });
  const navigate = useNavigate();
  const profile = useStaffAuthStore((s) => s.profile);
  const setProfile = useStaffAuthStore((s) => s.setProfile);

  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (!profile) {
    return <Navigate to="/staff/login" replace />;
  }
  if (!profile.mfaRequired || profile.mfaVerified) {
    return <Navigate to={ROLE_DEFAULT_ROUTE[profile.role]} replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const updated = await api.staffVerifyMfa(code);
      setProfile(updated);
      navigate(ROLE_DEFAULT_ROUTE[updated.role], { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid authenticator code.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="staff-auth-wrap">
      <div className="staff-auth-card">
        <h1>Second Factor Required</h1>
        <p className="staff-muted">
          Enter the 6-digit authenticator code for <strong>{profile.email}</strong> ({profile.role}).
        </p>
        <form onSubmit={handleSubmit}>
          <label>
            Authenticator code
            <input
              type="text"
              inputMode="numeric"
              required
              maxLength={6}
              placeholder="654321"
              value={code}
              onChange={(e) => setCode(e.target.value)}
            />
          </label>
          {error && (
            <p className="staff-err" role="alert">
              {error}
            </p>
          )}
          <button type="submit" className="staff-btn-primary" disabled={loading}>
            {loading ? 'Verifying…' : 'Verify MFA'}
          </button>
        </form>
      </div>
    </div>
  );
};

export const RoleGuard: React.FC<{ allowed: StaffRole[]; children: React.ReactNode }> = ({
  allowed,
  children,
}) => {
  const profile = useStaffAuthStore((s) => s.profile);
  if (!profile) {
    return <Navigate to="/staff/login" replace />;
  }
  if (profile.mfaRequired && !profile.mfaVerified) {
    return <Navigate to="/staff/mfa" replace />;
  }
  if (!allowed.includes(profile.role)) {
    return (
      <div className="staff-auth-wrap">
        <div className="staff-auth-card">
          <h1>403 · Forbidden</h1>
          <p className="staff-muted">Your role does not have access to this dashboard.</p>
          <Navigate to={ROLE_DEFAULT_ROUTE[profile.role]} replace />
        </div>
      </div>
    );
  }
  return <>{children}</>;
};
