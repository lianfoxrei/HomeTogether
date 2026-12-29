import React, { useCallback, useEffect, useState } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  GitBranch,
  History,
  Home,
  LayoutDashboard,
  Menu,
  Shield,
  Users,
} from 'lucide-react';
import { accountApi, type UserProfile } from '../services/authApi';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/ToastProvider';
import { AppSidebar, type SidebarNavGroup } from '../components/AppSidebar';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { ThemeSwitcher } from '../components/ThemeSwitcher';
import { ConfirmModal } from '../components/ConfirmModal';
import { AdminDashboardPage } from './app/AdminDashboardPage';
import { SecurityPage } from './app/SecurityPage';
import { NotFoundPage } from './NotFoundPage';

export const AdminPortalPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, status: authStatus, signOut } = useAuth();
  const authLoading = authStatus === 'checking';
  const { push } = useToast();

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [checking, setChecking] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const loadProfile = useCallback(async () => {
    try {
      const p = await accountApi.getProfile();
      setProfile(p);
    } catch {
      setProfile(null);
    }
  }, []);

  useEffect(() => {
    let active = true;
    if (authLoading) return;
    if (!user) {
      setProfile(null);
      setChecking(false);
      return;
    }
    setChecking(true);
    accountApi
      .getProfile()
      .then((p) => {
        if (active) setProfile(p);
      })
      .catch(() => {
        if (active) setProfile(null);
      })
      .finally(() => {
        if (active) setChecking(false);
      });
    return () => {
      active = false;
    };
  }, [authLoading, user]);

  if (authLoading || checking) {
    return (
      <div className="app-glass-canvas flex min-h-screen items-center justify-center text-sm text-slate-500 dark:text-slate-400">
        {t('common.loading')}
      </div>
    );
  }

  if (!user || !profile?.systemAdmin) {
    return <Navigate to="/admin/login" replace />;
  }

  const navGroups: SidebarNavGroup[] = [
    {
      id: 'admin-main',
      label: t('admin.navConsole'),
      items: [
        { to: '/admin', label: t('admin.tabOverview'), icon: LayoutDashboard, end: true },
        { to: '/admin/users', label: t('admin.tabUsers'), icon: Users },
        { to: '/admin/families', label: t('admin.tabFamilies'), icon: Home },
        { to: '/admin/genealogies', label: t('admin.tabGenealogies'), icon: GitBranch },
        { to: '/admin/audit', label: t('admin.tabAudit'), icon: History },
      ],
    },
  ];

  const accountNav = [
    { to: '/admin/security', label: t('appNav.security'), icon: Shield },
  ];

  const allItems = [...navGroups.flatMap((g) => g.items), ...accountNav];
  const currentTitle =
    allItems.find((item) =>
      'end' in item && item.end ? location.pathname === item.to : location.pathname.startsWith(item.to)
    )?.label || t('admin.tabOverview');

  const handleConfirmLogout = async () => {
    setLoggingOut(true);
    try {
      await signOut();
      push('info', t('auth.loggedOutToast'));
    } finally {
      setLoggingOut(false);
      setLogoutModalOpen(false);
      navigate('/admin/login', { replace: true });
    }
  };

  return (
    <div className="app-glass-canvas flex min-h-screen gap-3 text-slate-900 lg:p-3 dark:text-slate-100">
      {/* Desktop Left Sidebar (full-height sticky Liquid Glass Sidebar matching User App) */}
      <div className="hidden shrink-0 lg:block">
        <div className="sticky top-3 h-[calc(100vh-1.5rem)]">
          <AppSidebar
            collapsed={sidebarCollapsed}
            onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
            navGroups={navGroups}
            accountNav={accountNav}
            hasFamily={true}
            ready={true}
            activeFamilyName="HomeTogether Admin"
            profile={profile}
            onLockedClick={() => {}}
            onLogoutClick={() => setLogoutModalOpen(true)}
          />
        </div>
      </div>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/45 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
        >
          <div onClick={(e) => e.stopPropagation()} className="h-full w-[264px] shadow-2xl">
            <AppSidebar
              collapsed={false}
              onToggleCollapse={() => {}}
              navGroups={navGroups}
              accountNav={accountNav}
              hasFamily={true}
              ready={true}
              activeFamilyName="HomeTogether Admin"
              profile={profile}
              onLockedClick={() => {}}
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

      {/* Main Column */}
      <div className="flex min-h-screen min-w-0 flex-1 flex-col overflow-x-clip lg:min-h-[calc(100vh-1.5rem)]">
        <header className="app-glass-surface sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-slate-900/[0.08] px-4 sm:h-16 sm:px-6 lg:top-3 lg:rounded-3xl lg:border dark:border-white/[0.09]">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="cursor-pointer rounded-xl p-2 text-slate-600 hover:bg-slate-900/5 lg:hidden dark:text-slate-300 dark:hover:bg-white/10"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h2 className="text-sm font-bold text-slate-900 sm:text-base dark:text-white">
              {currentTitle}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <ThemeSwitcher />
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">
          <Routes>
            <Route index element={<AdminDashboardPage controlledTab="OVERVIEW" />} />
            <Route path="users" element={<AdminDashboardPage controlledTab="USERS" />} />
            <Route path="families" element={<AdminDashboardPage controlledTab="FAMILIES" />} />
            <Route path="genealogies" element={<AdminDashboardPage controlledTab="GENEALOGIES" />} />
            <Route path="audit" element={<AdminDashboardPage controlledTab="AUDIT" />} />
            <Route
              path="security"
              element={<SecurityPage adminMode profile={profile} onProfileReload={loadProfile} />}
            />
            <Route
              path="*"
              element={<NotFoundPage embedded homeTo="/admin" homeLabel={t('appNav.overview')} />}
            />
          </Routes>
        </main>
      </div>

      {/* Logout Confirmation Modal */}
      <ConfirmModal
        open={logoutModalOpen}
        title={t('auth.logoutConfirmTitle')}
        description={t('auth.logoutConfirmDesc')}
        confirmLabel={t('appNav.logout')}
        tone="danger"
        loading={loggingOut}
        onCancel={() => !loggingOut && setLogoutModalOpen(false)}
        onConfirm={handleConfirmLogout}
      />
    </div>
  );
};
