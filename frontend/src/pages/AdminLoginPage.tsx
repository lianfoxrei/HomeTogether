import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Eye, EyeOff, Lock, Mail, ShieldCheck } from 'lucide-react';
import { adminApi } from '../services/heritageApi';
import { persistAuthSession } from '../services/authApi';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/ToastProvider';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { ThemeSwitcher } from '../components/ThemeSwitcher';

export const AdminLoginPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { refreshAuth } = useAuth();
  const { push } = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await adminApi.login({ email: email.trim(), password, rememberMe });
      if (res.accessToken && res.user) {
        persistAuthSession(res, rememberMe);
        await refreshAuth();
        push('success', t('admin.loginSuccess'));
        navigate('/admin', { replace: true });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : t('common.errorGeneric');
      setError(msg);
      push('error', msg);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="app-glass-canvas relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-4 py-10 text-slate-900 dark:text-slate-100">
      {/* Subtle Ambient Depth */}
      <div className="pointer-events-none absolute -top-24 -left-24 h-80 w-80 rounded-full bg-emerald-400/25 blur-3xl dark:bg-emerald-600/20" />
      <div className="pointer-events-none absolute -right-24 -bottom-24 h-80 w-80 rounded-full bg-teal-400/20 blur-3xl dark:bg-teal-500/15" />

      <div className="absolute top-4 right-4 z-10 flex items-center gap-2">
        <LanguageSwitcher />
        <ThemeSwitcher />
      </div>

      <div className="app-glass-popover relative w-full max-w-md rounded-3xl p-7 sm:p-8">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-600 text-white shadow-lg shadow-emerald-600/25">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              HomeTogether Admin
            </p>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
              {t('admin.loginTitle')}
            </h1>
          </div>
        </div>
        <p className="mt-2.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
          {t('admin.loginSubtitle')}
        </p>

        {error && (
          <div className="mt-4 rounded-2xl border border-rose-500/35 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:text-rose-200">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              {t('auth.email')}
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="email"
                required
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@hometogether.vn"
                className="app-glass-input w-full rounded-xl py-2.5 pr-3.5 pl-10 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              {t('auth.password')}
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type={showPwd ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="app-glass-input w-full rounded-xl py-2.5 pr-10 pl-10 text-sm"
              />
              <button
                type="button"
                onClick={() => setShowPwd((v) => !v)}
                className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="h-4 w-4 rounded accent-emerald-600"
            />
            {t('auth.rememberMe')}
          </label>

          <button
            type="submit"
            disabled={busy}
            className="w-full cursor-pointer rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 py-2.5 text-sm font-semibold text-white shadow-lg shadow-emerald-600/25 transition hover:from-emerald-500 hover:to-teal-500 disabled:opacity-50"
          >
            {busy ? t('common.loading') : t('admin.loginSubmit')}
          </button>
        </form>
      </div>
    </div>
  );
};
