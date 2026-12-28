import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LoadingScreen } from './LoadingScreen';

interface RouteGuardProps {
  children: React.ReactNode;
}

export function getSafeRedirectPath(raw: unknown, fallback = '/app'): string {
  if (typeof raw !== 'string') return fallback;
  if (raw.startsWith('/app') && !raw.startsWith('//') && !raw.includes('://')) {
    return raw;
  }
  return fallback;
}

/**
 * Only allows verified authenticated users.
 * Shows the full-screen Liquid Glass loader while checking/refreshing the session
 * so protected content never flashes for invalid/expired tokens.
 */
export const ProtectedRoute: React.FC<RouteGuardProps> = ({ children }) => {
  const location = useLocation();
  const { status } = useAuth();

  if (status === 'checking') {
    return <LoadingScreen indeterminate />;
  }

  if (status === 'unauthenticated') {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    );
  }

  return <>{children}</>;
};

/**
 * Only allows unauthenticated (guest) visitors (e.g. /login, /register, /forgot-password).
 * Already signed-in users are redirected smoothly to their intended /app route or /app.
 */
export const GuestOnlyRoute: React.FC<RouteGuardProps> = ({ children }) => {
  const location = useLocation();
  const { status } = useAuth();

  if (status === 'checking') {
    return <LoadingScreen indeterminate />;
  }

  if (status === 'authenticated') {
    const state = location.state as { from?: string } | null;
    const target = getSafeRedirectPath(state?.from, '/app');
    return <Navigate to={target} replace />;
  }

  return <>{children}</>;
};
