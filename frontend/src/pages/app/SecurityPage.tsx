import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  Clock,
  Globe,
  KeyRound,
  Laptop,
  LogOut,
  MapPin,
  Shield,
  Smartphone,
  Tablet,
  X,
  XCircle,
} from 'lucide-react';
import {
  accountApi,
  authApi,
  type LoginHistoryItem,
  type PageResponse,
  type SessionItem,
  type UserProfile,
} from '../../services/authApi';
import { mountGoogleSignInButton } from '../../lib/googleGsi';
import { useTheme } from '../../context/ThemeContext';
import { GlassSelect } from '../../components/GlassSelect';
import { PaginationBar } from '../../components/PaginationBar';
import { ConfirmModal } from '../../components/ConfirmModal';
import { useToast } from '../../components/ToastProvider';

const SESSION_PAGE_SIZE = 10;

interface SecurityPageProps {
  profile: UserProfile | null;
  onProfileReload: () => Promise<void>;
  /** When true (System Admin Portal), show only Change Password + Active Sessions + Login History */
  adminMode?: boolean;
}

export const SecurityPage: React.FC<SecurityPageProps> = ({
  profile,
  onProfileReload,
  adminMode = false,
}) => {
  const { t, i18n } = useTranslation();
  const { resolvedTheme } = useTheme();
  const toast = useToast();
  const [confirmSessionAction, setConfirmSessionAction] = useState<
    | { type: 'single'; session: SessionItem }
    | { type: 'others' }
    | null
  >(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  // Password state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [revokeOthers, setRevokeOthers] = useState(true);
  const [pwdSaving, setPwdSaving] = useState(false);
  const [pwdMsg, setPwdMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Google link state
  const googleBtnRef = useRef<HTMLDivElement | null>(null);
  const [googleMsg, setGoogleMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [googleBusy, setGoogleBusy] = useState(false);

  // Email notification preferences state
  const [budgetEmailEnabled, setBudgetEmailEnabled] = useState<boolean>(
    profile?.emailBudgetAlertsEnabled ?? true
  );
  const [scheduleEmailEnabled, setScheduleEmailEnabled] = useState<boolean>(
    profile?.emailScheduleRemindersEnabled ?? true
  );
  const [taskEmailEnabled, setTaskEmailEnabled] = useState<boolean>(
    profile?.emailTaskRemindersEnabled ?? true
  );
  const [prefSaving, setPrefSaving] = useState(false);
  const [prefMsg, setPrefMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    if (profile) {
      setBudgetEmailEnabled(profile.emailBudgetAlertsEnabled ?? true);
      setScheduleEmailEnabled(profile.emailScheduleRemindersEnabled ?? true);
      setTaskEmailEnabled(profile.emailTaskRemindersEnabled ?? true);
    }
  }, [profile]);

  const handleToggleEmailPref = async (
    field: 'emailBudgetAlertsEnabled' | 'emailScheduleRemindersEnabled' | 'emailTaskRemindersEnabled',
    nextVal: boolean
  ) => {
    setPrefSaving(true);
    setPrefMsg(null);
    if (field === 'emailBudgetAlertsEnabled') setBudgetEmailEnabled(nextVal);
    else if (field === 'emailScheduleRemindersEnabled') setScheduleEmailEnabled(nextVal);
    else setTaskEmailEnabled(nextVal);
    try {
      await accountApi.updateProfile({ [field]: nextVal });
      await onProfileReload();
      setPrefMsg({ type: 'ok', text: t('security.emailPrefsSaved') });
    } catch (err) {
      if (field === 'emailBudgetAlertsEnabled') setBudgetEmailEnabled(!nextVal);
      else if (field === 'emailScheduleRemindersEnabled') setScheduleEmailEnabled(!nextVal);
      else setTaskEmailEnabled(!nextVal);
      setPrefMsg({
        type: 'err',
        text: err instanceof Error ? err.message : t('security.loadError'),
      });
    } finally {
      setPrefSaving(false);
    }
  };

  // Sessions state
  const [sessions, setSessions] = useState<SessionItem[]>([]);
  const [sessionPage, setSessionPage] = useState(0);
  const [sessionsLoading, setSessionsLoading] = useState(true);
  const [sessionMsg, setSessionMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Login history state
  const [history, setHistory] = useState<PageResponse<LoginHistoryItem> | null>(null);
  const [historyPage, setHistoryPage] = useState(0);
  const [outcomeFilter, setOutcomeFilter] = useState('');
  const [methodFilter, setMethodFilter] = useState('');
  const [selectedHistory, setSelectedHistory] = useState<LoginHistoryItem | null>(null);

  const loadSessions = useCallback(async () => {
    setSessionsLoading(true);
    try {
      const data = await accountApi.getSessions();
      setSessions(data);
    } catch (err) {
      setSessionMsg({
        type: 'err',
        text: err instanceof Error ? err.message : t('security.loadError'),
      });
    } finally {
      setSessionsLoading(false);
    }
  }, [t]);

  const loadHistory = useCallback(async () => {
    try {
      const data = await accountApi.getLoginHistory({
        page: historyPage,
        size: 10,
        outcome: outcomeFilter || undefined,
        loginMethod: methodFilter || undefined,
      });
      setHistory(data);
    } catch {
      // handled silently if empty/unloaded
    }
  }, [historyPage, outcomeFilter, methodFilter]);

  useEffect(() => {
    void loadSessions();
  }, [loadSessions]);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  const isGoogleLinked = Boolean(profile?.linkedProviders?.includes('GOOGLE'));

  // Render Google Sign-In button when not yet linked (skipped in Admin mode)
  useEffect(() => {
    if (adminMode) return;
    const container = googleBtnRef.current;
    if (isGoogleLinked || !container) return;
    let active = true;
    let unmountBtn: (() => void) | undefined;
    authApi
      .getConfig()
      .then((cfg) => {
        if (!active || !cfg.googleEnabled || !cfg.googleClientId) return;
        unmountBtn = mountGoogleSignInButton(
          container,
          cfg.googleClientId,
          async (credential) => {
            setGoogleBusy(true);
            setGoogleMsg(null);
            try {
              await accountApi.linkGoogle(credential);
              await onProfileReload();
              setGoogleMsg({ type: 'ok', text: t('security.googleLinkedOk') });
            } catch (err) {
              setGoogleMsg({
                type: 'err',
                text: err instanceof Error ? err.message : t('security.googleError'),
              });
            } finally {
              setGoogleBusy(false);
            }
          },
          {
            theme: resolvedTheme === 'dark' ? 'filled_black' : 'outline',
            size: 'large',
            width: Math.min(360, Math.max(280, (container.parentElement?.clientWidth ?? 340) - 8)),
            shape: 'pill',
            locale: i18n.language,
            text: 'continue_with',
          }
        );
      })
      .catch(() => {});
    return () => {
      active = false;
      unmountBtn?.();
    };
  }, [adminMode, isGoogleLinked, onProfileReload, resolvedTheme, i18n.language, t]);

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdMsg(null);
    if (newPassword !== confirmPassword) {
      setPwdMsg({ type: 'err', text: t('security.passwordMismatch') });
      return;
    }
    setPwdSaving(true);
    try {
      await accountApi.changePassword({
        currentPassword: profile?.hasPassword ? currentPassword : null,
        newPassword,
        revokeOtherSessions: revokeOthers,
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      await onProfileReload();
      await loadSessions();
      setPwdMsg({ type: 'ok', text: t('security.passwordSaved') });
    } catch (err) {
      setPwdMsg({
        type: 'err',
        text: err instanceof Error ? err.message : t('security.passwordError'),
      });
    } finally {
      setPwdSaving(false);
    }
  };

  const handleUnlinkGoogle = async () => {
    setGoogleBusy(true);
    setGoogleMsg(null);
    try {
      await accountApi.unlinkGoogle();
      await onProfileReload();
      setGoogleMsg({ type: 'ok', text: t('security.googleUnlinkedOk') });
    } catch (err) {
      setGoogleMsg({
        type: 'err',
        text: err instanceof Error ? err.message : t('security.googleError'),
      });
    } finally {
      setGoogleBusy(false);
    }
  };

  const handleRevokeSession = async (sessionId: number) => {
    setSessionMsg(null);
    setConfirmBusy(true);
    try {
      await accountApi.revokeSession(sessionId);
      await loadSessions();
      toast.push('success', t('security.sessionRevoked'));
      setConfirmSessionAction(null);
    } catch (err) {
      const msg = err instanceof Error ? err.message : t('security.loadError');
      setSessionMsg({ type: 'err', text: msg });
      toast.push('error', msg);
    } finally {
      setConfirmBusy(false);
    }
  };

  const handleLogoutOthers = async () => {
    setSessionMsg(null);
    setConfirmBusy(true);
    try {
      await accountApi.logoutAll(true);
      await loadSessions();
      toast.push('success', t('security.otherSessionsRevoked'));
      setConfirmSessionAction(null);
    } catch (err) {
      const msg = err instanceof Error ? err.message : t('security.loadError');
      setSessionMsg({ type: 'err', text: msg });
      toast.push('error', msg);
    } finally {
      setConfirmBusy(false);
    }
  };

  const formatDateTime = (iso: string | null) => {
    if (!iso) return '—';
    try {
      return new Intl.DateTimeFormat(i18n.language, {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(new Date(iso));
    } catch {
      return iso;
    }
  };

  const formatLocation = (
    city: string | null,
    region: string | null,
    country: string | null,
    source: string | null
  ) => {
    const parts = [city, region, country].filter(Boolean);
    if (parts.length === 0) return t('security.locationUnknown');
    const text = parts.join(', ');
    if (source === 'IP_GEOLOCATION') {
      return `${text} (${t('security.locationApproxIp')})`;
    }
    return text;
  };

  const DeviceIcon = ({ type }: { type: string | null }) => {
    if (type === 'MOBILE') return <Smartphone className="h-5 w-5" />;
    if (type === 'TABLET') return <Tablet className="h-5 w-5" />;
    return <Laptop className="h-5 w-5" />;
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          {t('security.title')}
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          {adminMode ? t('security.adminSubtitle') : t('security.subtitle')}
        </p>
      </div>

      {/* Password (& Google for regular users) */}
      <div className={adminMode ? 'grid gap-6' : 'grid gap-6 lg:grid-cols-2'}>
        <form
          onSubmit={handlePasswordSubmit}
          className="app-glass-card space-y-4 rounded-3xl p-6"
        >
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
              <KeyRound className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                {profile?.hasPassword
                  ? t('security.changePasswordTitle')
                  : t('security.setPasswordTitle')}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t('security.passwordHint')}
              </p>
            </div>
          </div>

          {pwdMsg && (
            <div
              className={`rounded-xl border px-3.5 py-2.5 text-xs ${
                pwdMsg.type === 'ok'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200'
                  : 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200'
              }`}
            >
              {pwdMsg.text}
            </div>
          )}

          {profile?.hasPassword && (
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                {t('security.currentPassword')}
              </label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800/80 dark:text-white"
              />
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              {t('security.newPassword')}
            </label>
            <input
              type="password"
              required
              minLength={8}
              maxLength={128}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800/80 dark:text-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              {t('security.confirmPassword')}
            </label>
            <input
              type="password"
              required
              minLength={8}
              maxLength={128}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800/80 dark:text-white"
            />
          </div>

          <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
            <input
              type="checkbox"
              checked={revokeOthers}
              onChange={(e) => setRevokeOthers(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            {t('security.revokeOthersOnChange')}
          </label>

          <button
            type="submit"
            disabled={pwdSaving}
            className="w-full rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
          >
            {pwdSaving ? t('profile.saving') : t('security.updatePassword')}
          </button>
        </form>

        {/* Google Account (regular users only) */}
        {!adminMode && (
        <div className="app-glass-card flex flex-col justify-between space-y-4 rounded-3xl p-6">
          <div className="space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                <Globe className="h-4.5 w-4.5" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  {t('security.googleTitle')}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {t('security.googleDesc')}
                </p>
              </div>
            </div>

            {googleMsg && (
              <div
                className={`rounded-xl border px-3.5 py-2.5 text-xs ${
                  googleMsg.type === 'ok'
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200'
                    : 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200'
                }`}
              >
                {googleMsg.text}
              </div>
            )}

            <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium text-slate-900 dark:text-white">Google</span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                    isGoogleLinked
                      ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                      : 'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                  }`}
                >
                  {isGoogleLinked ? t('security.connected') : t('security.notConnected')}
                </span>
              </div>
              {!profile?.hasPassword && isGoogleLinked && (
                <p className="mt-2 text-xs text-amber-700 dark:text-amber-300">
                  {t('security.unlinkNeedsPassword')}
                </p>
              )}
            </div>
          </div>

          <div>
            {isGoogleLinked ? (
              <button
                type="button"
                disabled={googleBusy || !profile?.hasPassword}
                onClick={handleUnlinkGoogle}
                className="w-full rounded-xl border border-rose-300 px-4 py-2.5 text-sm font-semibold text-rose-700 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-rose-800 dark:text-rose-300 dark:hover:bg-rose-950/40"
              >
                {t('security.unlinkGoogle')}
              </button>
            ) : (
              <div className="flex justify-center">
                <div
                  ref={googleBtnRef}
                  className="inline-flex h-[40px] items-center justify-center overflow-hidden rounded-full ring-1 ring-slate-200/80 dark:bg-[#131314] dark:ring-white/15"
                />
              </div>
            )}
          </div>
        </div>
        )}
      </div>

      {/* Email Notification Preferences (regular users only) */}
      {!adminMode && (
      <section className="app-glass-card space-y-4 rounded-3xl p-6">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
            <Bell className="h-4.5 w-4.5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              {t('security.emailPrefsTitle')}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t('security.emailPrefsSubtitle')}
            </p>
          </div>
        </div>

        {prefMsg && (
          <div
            className={`rounded-xl border px-3.5 py-2.5 text-xs ${
              prefMsg.type === 'ok'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200'
                : 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200'
            }`}
          >
            {prefMsg.text}
          </div>
        )}

        <div className="divide-y divide-slate-200/70 dark:divide-slate-700/60">
          <label className="flex cursor-pointer items-center justify-between gap-4 py-3">
            <div className="min-w-0">
              <p className="text-sm font-medium text-slate-900 dark:text-white">
                {t('security.budgetAlertEmailLabel')}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t('security.budgetAlertEmailDesc')}
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={budgetEmailEnabled}
              disabled={prefSaving}
              onClick={() => handleToggleEmailPref('emailBudgetAlertsEnabled', !budgetEmailEnabled)}
              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors disabled:opacity-50 ${
                budgetEmailEnabled ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-700'
              }`}
            >
              <span
                className={`inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow transition-transform ${
                  budgetEmailEnabled ? 'translate-x-5.5' : 'translate-x-1'
                }`}
              />
            </button>
          </label>

          <label className="flex cursor-pointer items-center justify-between gap-4 py-3">
            <div className="min-w-0">
              <p className="text-sm font-medium text-slate-900 dark:text-white">
                {t('security.scheduleReminderEmailLabel')}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t('security.scheduleReminderEmailDesc')}
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={scheduleEmailEnabled}
              disabled={prefSaving}
              onClick={() => handleToggleEmailPref('emailScheduleRemindersEnabled', !scheduleEmailEnabled)}
              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors disabled:opacity-50 ${
                scheduleEmailEnabled ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-700'
              }`}
            >
              <span
                className={`inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow transition-transform ${
                  scheduleEmailEnabled ? 'translate-x-5.5' : 'translate-x-1'
                }`}
              />
            </button>
          </label>

          <label className="flex cursor-pointer items-center justify-between gap-4 py-3">
            <div className="min-w-0">
              <p className="text-sm font-medium text-slate-900 dark:text-white">
                {t('security.taskReminderEmailLabel')}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t('security.taskReminderEmailDesc')}
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={taskEmailEnabled}
              disabled={prefSaving}
              onClick={() => handleToggleEmailPref('emailTaskRemindersEnabled', !taskEmailEnabled)}
              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors disabled:opacity-50 ${
                taskEmailEnabled ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-700'
              }`}
            >
              <span
                className={`inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow transition-transform ${
                  taskEmailEnabled ? 'translate-x-5.5' : 'translate-x-1'
                }`}
              />
            </button>
          </label>
        </div>
      </section>
      )}

      {/* Active Sessions */}
      <section className="app-glass-card space-y-4 rounded-3xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
              <Shield className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                {t('security.devicesTitle')}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t('security.devicesSubtitle')}
              </p>
            </div>
          </div>
          {sessions.length > 1 && (
            <button
              type="button"
              onClick={() => setConfirmSessionAction({ type: 'others' })}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-rose-300 px-3.5 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-50 dark:border-rose-800 dark:text-rose-300 dark:hover:bg-rose-950/40"
            >
              <LogOut className="h-3.5 w-3.5" />
              {t('security.logoutAllOthers')}
            </button>
          )}
        </div>

        {sessionMsg && (
          <div
            className={`rounded-xl border px-3.5 py-2.5 text-xs ${
              sessionMsg.type === 'ok'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200'
                : 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200'
            }`}
          >
            {sessionMsg.text}
          </div>
        )}

        <div className="divide-y divide-slate-200/70 dark:divide-slate-800">
          {sessionsLoading ? (
            <p className="py-4 text-sm text-slate-500">{t('common.loading', 'Loading...')}</p>
          ) : sessions.length === 0 ? (
            <p className="py-4 text-sm text-slate-500">{t('security.noSessions')}</p>
          ) : (
            sessions
              .slice(
                Math.min(sessionPage, Math.max(0, Math.ceil(sessions.length / SESSION_PAGE_SIZE) - 1)) *
                  SESSION_PAGE_SIZE,
                (Math.min(sessionPage, Math.max(0, Math.ceil(sessions.length / SESSION_PAGE_SIZE) - 1)) +
                  1) *
                  SESSION_PAGE_SIZE
              )
              .map((s) => (
              <div
                key={s.id}
                className="flex flex-wrap items-center justify-between gap-4 py-4 first:pt-2 last:pb-1"
              >
                <div className="flex items-start gap-3">
                  <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    <DeviceIcon type={s.deviceType} />
                  </div>
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">
                        {s.deviceName || `${s.browser || 'Browser'} · ${s.operatingSystem || 'OS'}`}
                      </p>
                      {s.isCurrent && (
                        <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300">
                          {t('security.thisDevice')}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5" />
                        {formatLocation(
                          s.locationCity,
                          s.locationRegion,
                          s.locationCountry,
                          s.locationSource
                        )}
                      </span>
                      {s.ipAddress && <span>IP: {s.ipAddress}</span>}
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" />
                        {t('security.lastActive')}: {formatDateTime(s.lastSeenAt)}
                      </span>
                    </div>
                  </div>
                </div>
                {!s.isCurrent && (
                  <button
                    type="button"
                    onClick={() => setConfirmSessionAction({ type: 'single', session: s })}
                    className="cursor-pointer rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 dark:border-slate-700 dark:text-slate-300 dark:hover:border-rose-800 dark:hover:bg-rose-950/40 dark:hover:text-rose-300"
                  >
                    {t('security.signOutDevice')}
                  </button>
                )}
              </div>
            ))
          )}
        </div>
        <PaginationBar
          page={Math.min(
            sessionPage,
            Math.max(0, Math.ceil(sessions.length / SESSION_PAGE_SIZE) - 1)
          )}
          totalPages={Math.max(1, Math.ceil(sessions.length / SESSION_PAGE_SIZE))}
          totalItems={sessions.length}
          onPageChange={setSessionPage}
        />
      </section>

      {/* Login History */}
      <section className="app-glass-card space-y-4 rounded-3xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              {t('security.historyTitle')}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t('security.historySubtitle')}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <GlassSelect
              value={outcomeFilter}
              onChange={(val) => {
                setOutcomeFilter(val);
                setHistoryPage(0);
              }}
              size="sm"
              align="right"
              className="w-40"
              options={[
                { value: '', label: t('security.allOutcomes') },
                { value: 'SUCCESS', label: t('security.outcomeSuccess') },
                { value: 'FAILED', label: t('security.outcomeFailed') },
                { value: 'BLOCKED', label: t('security.outcomeBlocked') },
              ]}
            />
            <GlassSelect
              value={methodFilter}
              onChange={(val) => {
                setMethodFilter(val);
                setHistoryPage(0);
              }}
              size="sm"
              align="right"
              className="w-36"
              options={[
                { value: '', label: t('security.allMethods') },
                { value: 'PASSWORD', label: 'Email' },
                { value: 'GOOGLE', label: 'Google' },
              ]}
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <th className="py-2.5 pr-3 font-medium">{t('security.colTime')}</th>
                <th className="py-2.5 pr-3 font-medium">{t('security.colDevice')}</th>
                <th className="py-2.5 pr-3 font-medium">{t('security.colMethod')}</th>
                <th className="py-2.5 pr-3 font-medium">{t('security.colLocation')}</th>
                <th className="py-2.5 font-medium">{t('security.colStatus')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {!history || history.items.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-slate-500">
                    {t('security.noHistory')}
                  </td>
                </tr>
              ) : (
                history.items.map((item) => (
                  <tr
                    key={item.id}
                    onClick={() => setSelectedHistory(item)}
                    className="cursor-pointer transition hover:bg-slate-50 dark:hover:bg-slate-800/50"
                  >
                    <td className="py-3 pr-3 whitespace-nowrap text-slate-700 dark:text-slate-300">
                      {formatDateTime(item.occurredAt)}
                    </td>
                    <td className="py-3 pr-3 text-slate-900 dark:text-white">
                      {item.deviceName || '—'}
                    </td>
                    <td className="py-3 pr-3 text-slate-600 dark:text-slate-300">
                      {item.loginMethod === 'GOOGLE' ? 'Google' : 'Email'}
                    </td>
                    <td className="py-3 pr-3 text-slate-600 dark:text-slate-400">
                      {formatLocation(
                        item.locationCity,
                        item.locationRegion,
                        item.locationCountry,
                        item.locationSource
                      )}
                    </td>
                    <td className="py-3">
                      <div className="flex items-center gap-1.5">
                        {item.outcome === 'SUCCESS' ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 font-medium text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                            <CheckCircle2 className="h-3 w-3" />
                            {t('security.outcomeSuccess')}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 font-medium text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
                            <XCircle className="h-3 w-3" />
                            {item.outcome === 'BLOCKED'
                              ? t('security.outcomeBlocked')
                              : t('security.outcomeFailed')}
                          </span>
                        )}
                        {item.suspicious && (
                          <span
                            title={item.suspiciousReason || ''}
                            className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 font-medium text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                          >
                            <AlertTriangle className="h-3 w-3" />
                            {t('security.newDevice')}
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {history && (
          <PaginationBar
            page={history.page}
            totalPages={history.totalPages}
            totalItems={history.totalElements}
            onPageChange={setHistoryPage}
          />
        )}
      </section>

      {/* Detail Modal */}
      {selectedHistory && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
          onClick={() => setSelectedHistory(null)}
        >
          <div
            className="app-glass-popover w-full max-w-md rounded-3xl p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                {t('security.detailTitle')}
              </h3>
              <button
                type="button"
                onClick={() => setSelectedHistory(null)}
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <dl className="mt-4 space-y-2.5 text-sm">
              {[
                [t('security.colTime'), formatDateTime(selectedHistory.occurredAt)],
                [t('security.colDevice'), selectedHistory.deviceName || '—'],
                [t('security.osBrowser'), `${selectedHistory.operatingSystem || '—'} / ${selectedHistory.browser || '—'}`],
                [t('security.colMethod'), selectedHistory.loginMethod === 'GOOGLE' ? 'Google' : 'Email'],
                [t('security.colStatus'), selectedHistory.outcome],
                ['IP', selectedHistory.ipAddress || '—'],
                [
                  t('security.colLocation'),
                  formatLocation(
                    selectedHistory.locationCity,
                    selectedHistory.locationRegion,
                    selectedHistory.locationCountry,
                    selectedHistory.locationSource
                  ),
                ],
                ...(selectedHistory.failureReason
                  ? [[t('security.reason'), selectedHistory.failureReason]]
                  : []),
              ].map(([label, val]) => (
                <div key={label} className="flex justify-between gap-4 border-b border-slate-100 pb-2 last:border-none dark:border-slate-800">
                  <dt className="text-slate-500 dark:text-slate-400">{label}</dt>
                  <dd className="text-right font-medium text-slate-900 dark:text-white">{val}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      )}

      <ConfirmModal
        open={confirmSessionAction !== null}
        title={
          confirmSessionAction?.type === 'single'
            ? t('security.confirmRevokeDeviceTitle')
            : t('security.confirmLogoutOthersTitle')
        }
        description={
          confirmSessionAction?.type === 'single'
            ? t('security.confirmRevokeDeviceDesc', {
                device:
                  confirmSessionAction.session.deviceName ||
                  `${confirmSessionAction.session.browser || 'Browser'} · ${confirmSessionAction.session.operatingSystem || 'OS'}`,
              })
            : t('security.confirmLogoutOthersDesc', {
                count: Math.max(0, sessions.filter((s) => !s.isCurrent).length),
              })
        }
        confirmLabel={
          confirmSessionAction?.type === 'single'
            ? t('security.signOutDevice')
            : t('security.logoutAllOthers')
        }
        tone="danger"
        loading={confirmBusy}
        onCancel={() => {
          if (!confirmBusy) setConfirmSessionAction(null);
        }}
        onConfirm={() => {
          if (!confirmSessionAction) return;
          if (confirmSessionAction.type === 'single') {
            return handleRevokeSession(confirmSessionAction.session.id);
          }
          return handleLogoutOthers();
        }}
      />
    </div>
  );
};
