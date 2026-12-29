import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Link,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import gsap from 'gsap';
import {
  Bell,
  Calendar,
  Check,
  CheckCheck,
  CheckSquare,
  ChevronDown,
  GitBranch,
  Home,
  Images,
  LayoutDashboard,
  LogOut,
  Menu,
  PiggyBank,
  Plus,
  Shield,
  Tags,
  Target,
  User as UserIcon,
  Users,
  Wallet,
} from 'lucide-react';
import { AppSidebar, type SidebarNavGroup } from '../components/AppSidebar';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { localizeNotification } from '../utils/localizeNotification';
import { NotFoundPage } from './NotFoundPage';
import { ThemeSwitcher } from '../components/ThemeSwitcher';
import { useToast } from '../components/ToastProvider';
import { useAuth } from '../context/AuthContext';
import { ActiveFamilyProvider, useActiveFamily } from '../context/ActiveFamilyContext';
import {
  accountApi,
  notificationApi,
  type DashboardSummary,
  type NotificationItem,
  type UserProfile,
} from '../services/authApi';
import { ProfilePage } from './app/ProfilePage';
import { SecurityPage } from './app/SecurityPage';
import { FamiliesPage } from './app/FamiliesPage';
import { FamilyDetailPage } from './app/FamilyDetailPage';
import { FamilyOverviewPage } from './app/FamilyOverviewPage';
import { FinancePage } from './app/FinancePage';
import { FinanceBudgetsPage } from './app/FinanceBudgetsPage';
import { FinanceGoalsPage } from './app/FinanceGoalsPage';
import { FinanceCategoriesPage } from './app/FinanceCategoriesPage';
import { CalendarPage } from './app/CalendarPage';
import { TasksPage } from './app/TasksPage';
import MemoriesPage from './app/MemoriesPage';
import GenealogyPage from './app/GenealogyPage';
import { AiAssistantWidget } from '../components/AiAssistantWidget';

const AppShellInner: React.FC = () => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const { signOut, setUser } = useAuth();
  const {
    families,
    activeFamily,
    activeFamilyId,
    setActiveFamilyId,
    reloadFamilies,
    loading: familiesLoading,
  } = useActiveFamily();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    try {
      return window.localStorage.getItem('hometogether_sidebar_collapsed') === '1';
    } catch {
      return false;
    }
  });
  const toggleSidebarCollapse = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem('hometogether_sidebar_collapsed', next ? '1' : '0');
      } catch {
        // ignore
      }
      return next;
    });
  };
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loaded, setLoaded] = useState(false);

  // Track broken family/profile avatar URLs so navbar stays uniform
  const [brokenFamAvatars, setBrokenFamAvatars] = useState<Record<number, boolean>>({});
  const [brokenProfileAvatar, setBrokenProfileAvatar] = useState(false);

  useEffect(() => {
    setBrokenProfileAvatar(false);
  }, [profile?.avatarUrl]);

  // Navbar Family Switcher dropdown
  const [familyMenuOpen, setFamilyMenuOpen] = useState(false);
  const familyMenuRef = useRef<HTMLDivElement | null>(null);

  // Notification dropdown
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifLoading, setNotifLoading] = useState(false);
  const notifRef = useRef<HTMLDivElement | null>(null);

  // Profile dropdown
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement | null>(null);

  // Logout confirmation modal
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const mainContentRef = useRef<HTMLDivElement | null>(null);

  // Subtle GSAP content entrance whenever switching menu routes
  useEffect(() => {
    const el = mainContentRef.current;
    if (!el) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        el,
        { opacity: 0, y: 8, force3D: true },
        { opacity: 1, y: 0, duration: 0.26, ease: 'power2.out', force3D: true, clearProps: 'transform,opacity' }
      );
    }, el);
    return () => ctx.revert();
  }, [location.pathname]);

  const loadData = useCallback(async () => {
    try {
      const [p, s] = await Promise.all([
        accountApi.getProfile(),
        accountApi.getDashboardSummary(),
      ]);
      setProfile(p);
      setUser(p);
      setSummary(s);
      setUnreadCount(s.unreadNotificationCount);
    } catch (err) {
      if (err instanceof Error && err.message === 'UNAUTHORIZED') {
        // Handled globally by AuthContext (shows Session Expired modal + Toast before redirecting)
      }
    } finally {
      setLoaded(true);
    }
  }, [setUser]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleFamiliesChanged = useCallback(async () => {
    await Promise.all([reloadFamilies(), loadData()]);
  }, [reloadFamilies, loadData]);

  const loadNotifications = useCallback(async () => {
    setNotifLoading(true);
    try {
      const res = await notificationApi.list(false, 0, 15);
      setNotifications(res.items);
      setUnreadCount(res.unreadCount);
    } catch {
      // keep silent
    } finally {
      setNotifLoading(false);
    }
  }, []);

  useEffect(() => {
    const onRefresh = () => {
      void loadNotifications();
    };
    window.addEventListener('ht:notifications-refresh', onRefresh);
    return () => window.removeEventListener('ht:notifications-refresh', onRefresh);
  }, [loadNotifications]);

  useEffect(() => {
    const onMouseDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (familyMenuOpen && familyMenuRef.current && !familyMenuRef.current.contains(target)) {
        setFamilyMenuOpen(false);
      }
      if (notifOpen && notifRef.current && !notifRef.current.contains(target)) {
        setNotifOpen(false);
      }
      if (profileMenuOpen && profileMenuRef.current && !profileMenuRef.current.contains(target)) {
        setProfileMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setFamilyMenuOpen(false);
        setNotifOpen(false);
        setProfileMenuOpen(false);
        setLogoutModalOpen(false);
      }
    };
    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [familyMenuOpen, notifOpen, profileMenuOpen]);

  const handleToggleNotif = () => {
    setFamilyMenuOpen(false);
    setProfileMenuOpen(false);
    setNotifOpen((prev) => {
      const next = !prev;
      if (next) void loadNotifications();
      return next;
    });
  };

  const handleMarkRead = async (item: NotificationItem) => {
    if (!item.read) {
      try {
        await notificationApi.markRead(item.id);
        setNotifications((prev) => prev.map((n) => (n.id === item.id ? { ...n, read: true } : n)));
        setUnreadCount((c) => Math.max(0, c - 1));
      } catch {
        // ignore
      }
    }
    setNotifOpen(false);
    if (item.referenceType === 'FAMILY' && item.referenceId) {
      navigate(`/app/families/${item.referenceId}`);
    } else if (item.referenceType === 'FAMILY_INVITATION') {
      navigate('/app/families');
    } else if (item.referenceType === 'FINANCE_BUDGET') {
      navigate('/app/finance/budgets');
    } else if (item.referenceType === 'FINANCE_AUDIT' && item.referenceId) {
      navigate(`/app/families/${item.referenceId}`);
    } else if (item.referenceType === 'SAVINGS_GOAL') {
      navigate('/app/finance/goals');
    } else if (item.referenceType === 'CALENDAR') {
      navigate('/app/calendar');
    } else if (item.referenceType === 'TASKS') {
      navigate('/app/tasks');
    } else if (item.referenceType === 'MEMORY') {
      navigate('/app/memories');
    } else if (item.referenceType === 'GENEALOGY') {
      navigate('/app/genealogy');
    } else if (item.referenceType === 'SECURITY') {
      navigate('/app/security');
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationApi.markAllRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      setUnreadCount(0);
      toast.push('success', t('notifications.allRead'));
    } catch {
      toast.push('error', t('family.actionError'));
    }
  };

  const handleConfirmLogout = async () => {
    setLoggingOut(true);
    try {
      await signOut();
      toast.push('info', t('auth.loggedOutToast'));
    } finally {
      setLoggingOut(false);
      setLogoutModalOpen(false);
      navigate('/login', { replace: true });
    }
  };

  const hasFamily = families.length > 0 || (summary?.familyCount ?? 0) > 0;
  const ready = loaded && !familiesLoading;

  const formatTime = (iso: string) => {
    try {
      return new Intl.DateTimeFormat(i18n.language, {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(iso));
    } catch {
      return iso;
    }
  };

  const navGroups: SidebarNavGroup[] = [
    {
      id: 'home',
      label: t('appNav.groupHome'),
      items: [
        { to: '/app', label: t('appNav.overview'), icon: LayoutDashboard, end: true, requiresFamily: false },
        { to: '/app/families', label: t('appNav.families'), icon: Users, requiresFamily: false },
      ],
    },
    {
      id: 'finance',
      label: t('appNav.groupFinance'),
      items: [
        { to: '/app/finance', label: t('finance.tabTransactions'), icon: Wallet, end: true, requiresFamily: true },
        { to: '/app/finance/budgets', label: t('finance.tabBudgets'), icon: Target, requiresFamily: true },
        { to: '/app/finance/goals', label: t('finance.tabGoals'), icon: PiggyBank, requiresFamily: true },
        { to: '/app/finance/categories', label: t('appNav.financeCategories'), icon: Tags, requiresFamily: true },
      ],
    },
    {
      id: 'life',
      label: t('appNav.groupLife'),
      items: [
        { to: '/app/calendar', label: t('appNav.calendar'), icon: Calendar, requiresFamily: true },
        { to: '/app/tasks', label: t('appNav.tasks'), icon: CheckSquare, requiresFamily: true },
        { to: '/app/memories', label: t('appNav.memories'), icon: Images, requiresFamily: true },
        { to: '/app/genealogy', label: t('appNav.genealogy'), icon: GitBranch, requiresFamily: true },
      ],
    },
  ];

  const accountNav = [
    { to: '/app/profile', label: t('appNav.profile'), icon: UserIcon },
    { to: '/app/security', label: t('appNav.security'), icon: Shield },
  ];

  const allNav = [...navGroups.flatMap((g) => g.items), ...accountNav];
  const currentTitle =
    allNav.find((item) =>
      'end' in item && item.end
        ? location.pathname === item.to
        : location.pathname.startsWith(item.to)
    )?.label || t('appNav.overview');

  return (
    <div className="app-glass-canvas flex min-h-screen gap-3 text-slate-900 lg:p-3 dark:text-slate-100">
      {/* Desktop Liquid Glass Sidebar (GSAP gliding active pill + collapsible groups) */}
      <div className="hidden shrink-0 lg:block">
        <div className="sticky top-3 h-[calc(100vh-1.5rem)]">
          <AppSidebar
            collapsed={sidebarCollapsed}
            onToggleCollapse={toggleSidebarCollapse}
            navGroups={navGroups}
            accountNav={accountNav}
            hasFamily={hasFamily}
            ready={ready}
            activeFamilyName={activeFamily?.name}
            profile={profile}
            onLockedClick={() => toast.push('info', t('appNav.joinFamilyToUnlock'))}
            onLogoutClick={() => setLogoutModalOpen(true)}
          />
        </div>
      </div>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/45 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
        >
          <div
            className="h-full w-[264px] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <AppSidebar
              collapsed={false}
              onToggleCollapse={() => {}}
              navGroups={navGroups}
              accountNav={accountNav}
              hasFamily={hasFamily}
              ready={ready}
              activeFamilyName={activeFamily?.name}
              profile={profile}
              onLockedClick={() => toast.push('info', t('appNav.joinFamilyToUnlock'))}
              onLogoutClick={() => {
                setSidebarOpen(false);
                setLogoutModalOpen(true);
              }}
              mobile
              onCloseMobile={() => setSidebarOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Liquid Glass Workspace Column */}
      <div className="flex min-h-screen min-w-0 flex-1 flex-col overflow-x-clip lg:min-h-[calc(100vh-1.5rem)]">
        <header className="app-glass-surface sticky top-0 z-50 flex h-14 items-center justify-between gap-1.5 border-b border-slate-900/[0.08] px-2.5 sm:h-16 sm:gap-2 sm:px-6 lg:top-3 lg:rounded-3xl lg:border dark:border-white/[0.09]">
          <div className="flex min-w-0 flex-1 items-center gap-1.5 sm:gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="shrink-0 rounded-lg p-1.5 text-slate-600 hover:bg-slate-900/5 sm:p-2 lg:hidden dark:text-slate-300 dark:hover:bg-white/10"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h2 className="hidden truncate text-sm font-semibold tracking-tight text-slate-900 md:block dark:text-white">
              {currentTitle}
            </h2>

            {/* Navbar Family Switcher — mobile-first compact pill + full-width popover on mobile */}
            {families.length > 0 && (
              <div ref={familyMenuRef} className="relative min-w-0">
                <button
                  type="button"
                  onClick={() => {
                    setNotifOpen(false);
                    setProfileMenuOpen(false);
                    setFamilyMenuOpen((v) => !v);
                  }}
                  title={t('overview.switchFamily')}
                  className="inline-flex h-8 max-w-[148px] cursor-pointer items-center gap-1.5 rounded-full border border-emerald-600/25 bg-emerald-500/[0.1] py-0.5 pr-2 pl-1 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-500/[0.18] sm:h-9 sm:max-w-[230px] sm:gap-2 sm:pr-3 sm:pl-1.5 dark:border-emerald-400/25 dark:bg-emerald-400/12 dark:text-emerald-200 dark:hover:bg-emerald-400/20"
                >
                  <span className="flex h-6 w-6 min-h-6 min-w-6 shrink-0 items-center justify-center overflow-hidden rounded-full bg-emerald-600/20 text-emerald-700 ring-1 ring-emerald-600/25 dark:bg-emerald-400/20 dark:text-emerald-200 dark:ring-emerald-300/25">
                    {activeFamily?.avatarUrl && !brokenFamAvatars[activeFamily.id] ? (
                      <img
                        src={activeFamily.avatarUrl}
                        alt={activeFamily.name}
                        onError={() =>
                          setBrokenFamAvatars((prev) => ({ ...prev, [activeFamily.id]: true }))
                        }
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <Home className="h-3.5 w-3.5" />
                    )}
                  </span>
                  <span className="truncate">{activeFamily?.name}</span>
                  <ChevronDown className="h-3.5 w-3.5 shrink-0 opacity-70" />
                </button>

                {familyMenuOpen && (
                  <div className="app-glass-popover fixed inset-x-3 top-16 z-[80] overflow-hidden rounded-2xl bg-white p-1.5 shadow-2xl ring-1 ring-slate-900/10 sm:absolute sm:inset-x-auto sm:top-full sm:left-0 sm:mt-2 sm:w-64 dark:bg-slate-900 dark:ring-white/15">
                    <p className="px-3 py-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                      {t('overview.switchFamily')}
                    </p>
                    <div className="max-h-60 space-y-0.5 overflow-y-auto">
                      {families.map((fam) => {
                        const selected = fam.id === activeFamilyId;
                        return (
                          <button
                            key={fam.id}
                            type="button"
                            onClick={() => {
                              setActiveFamilyId(fam.id);
                              setFamilyMenuOpen(false);
                              if (/^\/app\/families\/\d+/.test(location.pathname)) {
                                navigate(`/app/families/${fam.id}`);
                              }
                              toast.push('info', t('overview.switchedFamily', { name: fam.name }));
                            }}
                            className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs transition ${
                              selected
                                ? 'bg-emerald-600/12 font-semibold text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-200'
                                : 'font-medium text-slate-700 hover:bg-slate-900/[0.05] dark:text-slate-200 dark:hover:bg-white/[0.07]'
                            }`}
                          >
                            <div className="flex min-w-0 items-center gap-2.5">
                              <span className="flex h-6 w-6 min-h-6 min-w-6 shrink-0 items-center justify-center overflow-hidden rounded-full bg-emerald-600/15 text-[11px] font-bold text-emerald-700 ring-1 ring-emerald-600/20 dark:bg-emerald-400/15 dark:text-emerald-200 dark:ring-emerald-300/20">
                                {fam.avatarUrl && !brokenFamAvatars[fam.id] ? (
                                  <img
                                    src={fam.avatarUrl}
                                    alt={fam.name}
                                    onError={() =>
                                      setBrokenFamAvatars((prev) => ({ ...prev, [fam.id]: true }))
                                    }
                                    className="h-full w-full object-cover"
                                  />
                                ) : (
                                  <Home className="h-3.5 w-3.5" />
                                )}
                              </span>
                              <span className="truncate">{fam.name}</span>
                            </div>
                            {selected && <Check className="h-3.5 w-3.5 shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                    <div className="mt-1 border-t border-slate-900/[0.08] pt-1 dark:border-white/[0.08]">
                      <Link
                        to="/app/families"
                        onClick={() => setFamilyMenuOpen(false)}
                        className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-emerald-700 transition-colors hover:bg-emerald-500/10 dark:text-emerald-300"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        {t('overview.manageAllFamilies')}
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            <LanguageSwitcher />
            <ThemeSwitcher />

            {/* Notification Bell */}
            <div ref={notifRef} className="relative">
              <button
                type="button"
                onClick={handleToggleNotif}
                aria-label={t('notifications.title')}
                className="relative flex h-8 w-8 items-center justify-center rounded-full border border-slate-900/10 bg-white/60 text-slate-700 transition hover:bg-white/90 sm:h-9 sm:w-9 dark:border-white/12 dark:bg-white/[0.06] dark:text-slate-200 dark:hover:bg-white/12"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white tabular-nums shadow-xs">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="app-glass-popover fixed inset-x-3 top-16 z-[80] overflow-hidden rounded-2xl bg-white shadow-2xl ring-1 ring-slate-900/10 sm:absolute sm:inset-x-auto sm:top-full sm:right-0 sm:mt-2 sm:w-96 dark:bg-slate-900 dark:ring-white/15">
                  <div className="flex items-center justify-between border-b border-slate-900/[0.08] px-4 py-3 dark:border-white/[0.08]">
                    <span className="text-sm font-semibold text-slate-900 dark:text-white">
                      {t('notifications.title')}
                    </span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={handleMarkAllRead}
                        className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-emerald-700 hover:underline dark:text-emerald-300"
                      >
                        <CheckCheck className="h-3.5 w-3.5" />
                        {t('notifications.markAllRead')}
                      </button>
                    )}
                  </div>
                  <div className="max-h-80 divide-y divide-slate-900/[0.06] overflow-y-auto dark:divide-white/[0.06]">
                    {notifLoading ? (
                      <p className="px-4 py-6 text-center text-xs text-slate-500">
                        {t('common.loading')}
                      </p>
                    ) : notifications.length === 0 ? (
                      <p className="px-4 py-8 text-center text-xs text-slate-500 dark:text-slate-400">
                        {t('notifications.empty')}
                      </p>
                    ) : (
                      notifications.map((n) => {
                        const isBudgetExceeded = n.type === 'FINANCE_BUDGET_EXCEEDED';
                        const isBudgetWarn = n.type === 'FINANCE_BUDGET_80';
                        const loc = localizeNotification(n);
                        return (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => handleMarkRead(n)}
                          className={`flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-slate-900/[0.03] dark:hover:bg-white/[0.04] ${
                            !n.read
                              ? isBudgetExceeded
                                ? 'bg-rose-500/[0.08] dark:bg-rose-500/[0.12]'
                                : isBudgetWarn
                                  ? 'bg-amber-500/[0.08] dark:bg-amber-500/[0.12]'
                                  : 'bg-indigo-500/[0.06] dark:bg-indigo-400/[0.08]'
                              : ''
                          }`}
                        >
                          <span
                            className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                              n.read
                                ? 'bg-transparent'
                                : isBudgetExceeded
                                  ? 'bg-rose-600 dark:bg-rose-400'
                                  : isBudgetWarn
                                    ? 'bg-amber-500 dark:bg-amber-400'
                                    : 'bg-indigo-600 dark:bg-indigo-400'
                            }`}
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              {isBudgetExceeded && (
                                <span className="shrink-0 rounded-md bg-rose-500/15 px-1.5 py-0.5 text-[10px] font-bold text-rose-700 dark:text-rose-300">
                                  {t('notifications.badgeBudgetExceeded')}
                                </span>
                              )}
                              {isBudgetWarn && (
                                <span className="shrink-0 rounded-md bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-300">
                                  {t('notifications.badgeBudgetNear')}
                                </span>
                              )}
                              <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                                {loc.title}
                              </p>
                            </div>
                            <p className="mt-0.5 line-clamp-2 text-xs text-slate-600 dark:text-slate-400">
                              {loc.content}
                            </p>
                            <p className="mt-1 text-[11px] text-slate-400">
                              {formatTime(n.createdAt)}
                            </p>
                          </div>
                        </button>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Profile Dropdown */}
            <div ref={profileMenuRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setFamilyMenuOpen(false);
                  setNotifOpen(false);
                  setProfileMenuOpen((v) => !v);
                }}
                className="flex h-8 items-center gap-1.5 rounded-full border border-slate-900/10 bg-white/60 p-0.5 text-xs font-medium text-slate-700 transition hover:bg-white/90 sm:h-9 sm:gap-2 sm:py-1 sm:pr-2.5 sm:pl-1 dark:border-white/12 dark:bg-white/[0.06] dark:text-slate-200 dark:hover:bg-white/12"
              >
                <span className="flex h-7 w-7 min-h-7 min-w-7 shrink-0 items-center justify-center overflow-hidden rounded-full bg-teal-700 text-xs font-bold text-white shadow-xs ring-1 ring-teal-600/20 dark:bg-teal-600">
                  {profile?.avatarUrl && !brokenProfileAvatar ? (
                    <img
                      src={profile.avatarUrl}
                      alt={profile.fullName || t('appNav.profile')}
                      onError={() => setBrokenProfileAvatar(true)}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    (profile?.fullName || 'H').charAt(0).toUpperCase()
                  )}
                </span>
                <span className="hidden max-w-[130px] truncate sm:inline">
                  {profile?.fullName || t('appNav.profile')}
                </span>
                <ChevronDown className="hidden h-3.5 w-3.5 text-slate-400 sm:block" />
              </button>

              {profileMenuOpen && (
                <div className="app-glass-popover absolute top-full right-0 z-[80] mt-2 w-56 overflow-hidden rounded-2xl bg-white p-1.5 shadow-2xl ring-1 ring-slate-900/10 dark:bg-slate-900 dark:ring-white/15">
                  <div className="border-b border-slate-900/[0.08] px-3 py-2.5 dark:border-white/[0.08]">
                    <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                      {profile?.fullName || ''}
                    </p>
                    <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                      {profile?.username ? `@${profile.username}` : profile?.email || ''}
                    </p>
                  </div>
                  <div className="py-1">
                    <Link
                      to="/app/profile"
                      onClick={() => setProfileMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-900/[0.05] dark:text-slate-200 dark:hover:bg-white/[0.07]"
                    >
                      <UserIcon className="h-4 w-4 text-slate-500 dark:text-slate-400" />
                      {t('appNav.profile')}
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        setLogoutModalOpen(true);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-rose-600 transition hover:bg-rose-500/10 dark:text-rose-400"
                    >
                      <LogOut className="h-4 w-4" />
                      {t('appNav.logout')}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 p-3 sm:p-6 lg:p-8">
          <div ref={mainContentRef}>
          <Routes>
            <Route
              index
              element={
                ready && !hasFamily ? (
                  <Navigate to="/app/families" replace />
                ) : (
                  <FamilyOverviewPage
                    profile={profile}
                    summary={summary}
                    unreadCount={unreadCount}
                    onFamiliesChanged={handleFamiliesChanged}
                  />
                )
              }
            />
            <Route
              path="families"
              element={
                <FamiliesPage
                  profile={profile}
                  summary={summary}
                  unreadCount={unreadCount}
                  onFamiliesChanged={handleFamiliesChanged}
                />
              }
            />
            <Route
              path="families/:familyId"
              element={
                <FamilyDetailPage
                  currentUserId={profile?.id ?? null}
                  onFamiliesChanged={handleFamiliesChanged}
                />
              }
            />
            <Route
              path="profile"
              element={
                <ProfilePage
                  profile={profile}
                  onProfileUpdated={(next) => {
                    setProfile(next);
                    setUser(next);
                    window.dispatchEvent(new CustomEvent('ht:profile-updated', { detail: next }));
                  }}
                />
              }
            />
            <Route
              path="security"
              element={<SecurityPage profile={profile} onProfileReload={loadData} />}
            />
            <Route
              path="finance"
              element={ready && !hasFamily ? <Navigate to="/app/families" replace /> : <FinancePage />}
            />
            <Route
              path="finance/budgets"
              element={ready && !hasFamily ? <Navigate to="/app/families" replace /> : <FinanceBudgetsPage />}
            />
            <Route
              path="finance/goals"
              element={ready && !hasFamily ? <Navigate to="/app/families" replace /> : <FinanceGoalsPage />}
            />
            <Route
              path="finance/categories"
              element={
                ready && !hasFamily ? <Navigate to="/app/families" replace /> : <FinanceCategoriesPage />
              }
            />
            <Route
              path="calendar"
              element={ready && !hasFamily ? <Navigate to="/app/families" replace /> : <CalendarPage />}
            />
            <Route
              path="tasks"
              element={ready && !hasFamily ? <Navigate to="/app/families" replace /> : <TasksPage />}
            />
            <Route
              path="memories"
              element={ready && !hasFamily ? <Navigate to="/app/families" replace /> : <MemoriesPage />}
            />
            <Route
              path="genealogy"
              element={ready && !hasFamily ? <Navigate to="/app/families" replace /> : <GenealogyPage />}
            />
            <Route
              path="*"
              element={<NotFoundPage embedded homeTo="/app" homeLabel={t('appNav.overview')} />}
            />
          </Routes>
          </div>
        </main>
      </div>

      {/* Floating Scoped Read-Only AI Chatbot (Bottom-Right) */}
      <AiAssistantWidget
        authenticated={true}
        activeFamilyId={activeFamilyId}
        activeFamilyName={activeFamily?.name ?? null}
      />

      {/* Logout Confirmation Modal (Liquid Glass) */}
      {logoutModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
          onClick={() => !loggingOut && setLogoutModalOpen(false)}
        >
          <div
            className="app-glass-popover w-full max-w-sm rounded-3xl p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-rose-500/12 text-rose-600 dark:bg-rose-400/15 dark:text-rose-400">
              <LogOut className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-base font-bold tracking-tight text-slate-900 dark:text-white">
              {t('auth.logoutConfirmTitle')}
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              {t('auth.logoutConfirmDesc')}
            </p>
            <div className="mt-6 flex justify-end gap-2.5">
              <button
                type="button"
                disabled={loggingOut}
                onClick={() => setLogoutModalOpen(false)}
                className="rounded-xl border border-slate-900/10 bg-white/70 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-white dark:border-white/12 dark:bg-white/[0.06] dark:text-slate-200 dark:hover:bg-white/12"
              >
                {t('common.cancel')}
              </button>
              <button
                type="button"
                disabled={loggingOut}
                onClick={handleConfirmLogout}
                className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-700 disabled:opacity-60"
              >
                {loggingOut ? t('common.loading') : t('appNav.logout')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const AppShellPage: React.FC = () => (
  <ActiveFamilyProvider>
    <AppShellInner />
  </ActiveFamilyProvider>
);
