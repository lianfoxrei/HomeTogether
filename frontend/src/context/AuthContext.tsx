import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ShieldAlert } from 'lucide-react';
import {
  AUTH_EXPIRED_EVENT,
  accountApi,
  clearAuthSession,
  getAccessToken,
  getRefreshToken,
  type UserProfile,
} from '../services/authApi';
import { useToast } from '../components/ToastProvider';

export type AuthStatus = 'checking' | 'authenticated' | 'unauthenticated';

interface AuthContextValue {
  status: AuthStatus;
  user: UserProfile | null;
  setUser: (user: UserProfile | null) => void;
  refreshAuth: () => Promise<boolean>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  status: 'checking',
  user: null,
  setUser: () => {},
  refreshAuth: async () => false,
  signOut: async () => {},
});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { t } = useTranslation();
  const toast = useToast();

  const [status, setStatus] = useState<AuthStatus>(() =>
    getAccessToken() || getRefreshToken() ? 'checking' : 'unauthenticated'
  );
  const [user, setUser] = useState<UserProfile | null>(null);
  const [sessionExpiredOpen, setSessionExpiredOpen] = useState(false);

  const statusRef = useRef<AuthStatus>(status);
  statusRef.current = status;
  const manualSignOutRef = useRef(false);

  const notifySessionExpired = useCallback(() => {
    if (manualSignOutRef.current) return;
    setSessionExpiredOpen((alreadyOpen) => {
      if (!alreadyOpen) {
        toast.push('error', t('auth.sessionExpiredToast'));
      }
      return true;
    });
  }, [t, toast]);

  const acknowledgeSessionExpired = useCallback(() => {
    clearAuthSession();
    setSessionExpiredOpen(false);
    setUser(null);
    setStatus('unauthenticated');
  }, []);

  const refreshAuth = useCallback(async (): Promise<boolean> => {
    if (!getAccessToken() && !getRefreshToken()) {
      setUser(null);
      setStatus('unauthenticated');
      return false;
    }

    setStatus((prev) => (prev === 'authenticated' ? 'authenticated' : 'checking'));
    try {
      const profile = await accountApi.getProfile();
      setUser(profile);
      setStatus('authenticated');
      setSessionExpiredOpen(false);
      return true;
    } catch {
      const wasAuthenticated = statusRef.current === 'authenticated';
      clearAuthSession();
      if (wasAuthenticated) {
        notifySessionExpired();
      } else {
        setUser(null);
        setStatus('unauthenticated');
      }
      return false;
    }
  }, [notifySessionExpired]);

  const signOut = useCallback(async () => {
    manualSignOutRef.current = true;
    try {
      await accountApi.logout();
    } catch {
      // still clear local session on network/401
    } finally {
      clearAuthSession();
      setSessionExpiredOpen(false);
      setUser(null);
      setStatus('unauthenticated');
      setTimeout(() => {
        manualSignOutRef.current = false;
      }, 500);
    }
  }, []);

  useEffect(() => {
    void refreshAuth();
  }, [refreshAuth]);

  // Listen for global 401 session expiration from apiFetch
  useEffect(() => {
    const onExpired = () => {
      if (statusRef.current === 'authenticated' || statusRef.current === 'checking') {
        notifySessionExpired();
      }
    };
    window.addEventListener(AUTH_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, onExpired);
  }, [notifySessionExpired]);

  // Sync logout/login across browser tabs
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'hometogether_access_token' || e.key === 'hometogether_refresh_token' || e.key === null) {
        if (!getAccessToken() && !getRefreshToken()) {
          if (statusRef.current === 'authenticated') {
            notifySessionExpired();
          } else {
            setUser(null);
            setStatus('unauthenticated');
          }
        } else {
          void refreshAuth();
        }
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [refreshAuth, notifySessionExpired]);

  return (
    <AuthContext.Provider value={{ status, user, setUser, refreshAuth, signOut }}>
      {children}

      {/* Liquid Glass Session Expired / Forced Logout Notice Modal */}
      {sessionExpiredOpen && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="app-glass-popover w-full max-w-sm rounded-3xl p-6 shadow-2xl">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-600 dark:bg-amber-400/15 dark:text-amber-300">
              <ShieldAlert className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-base font-bold tracking-tight text-slate-900 dark:text-white">
              {t('auth.sessionExpiredTitle')}
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {t('auth.sessionExpiredDesc')}
            </p>
            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={acknowledgeSessionExpired}
                className="w-full rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
              >
                {t('auth.sessionExpiredCta')}
              </button>
            </div>
          </div>
        </div>
      )}
    </AuthContext.Provider>
  );
};
