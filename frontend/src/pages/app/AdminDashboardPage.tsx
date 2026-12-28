import React, { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Activity,
  ArrowDownCircle,
  ArrowUpCircle,
  BarChart3,
  Crown,
  GitBranch,
  History,
  Home,
  Images,
  LayoutDashboard,
  Lock,
  Search,
  Shield,
  ShieldAlert,
  Unlock,
  Users,
  Wallet,
} from 'lucide-react';
import {
  adminApi,
  type AdminAuditItem,
  type AdminFamilyItem,
  type AdminGenealogyItem,
  type AdminOverview,
  type AdminPagedResult,
  type AdminUserItem,
} from '../../services/heritageApi';
import { useToast } from '../../components/ToastProvider';
import { GlassSelect } from '../../components/GlassSelect';
import { PaginationBar } from '../../components/PaginationBar';
import { AnimatedNumber } from '../../components/AnimatedNumber';
import { ConfirmModal } from '../../components/ConfirmModal';

export type AdminTab = 'OVERVIEW' | 'USERS' | 'FAMILIES' | 'GENEALOGIES' | 'AUDIT';

export const AdminDashboardPage: React.FC<{ controlledTab?: AdminTab }> = ({ controlledTab }) => {
  const { t, i18n } = useTranslation();
  const { push } = useToast();

  const [tab, setTab] = useState<AdminTab>(controlledTab ?? 'OVERVIEW');
  useEffect(() => {
    if (controlledTab) {
      setTab(controlledTab);
      setPage(0);
    }
  }, [controlledTab]);
  const [chartType, setChartType] = useState<'BAR' | 'LINE'>('BAR');
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [users, setUsers] = useState<AdminPagedResult<AdminUserItem> | null>(null);
  const [families, setFamilies] = useState<AdminPagedResult<AdminFamilyItem> | null>(null);
  const [genealogies, setGenealogies] = useState<AdminPagedResult<AdminGenealogyItem> | null>(null);
  const [audits, setAudits] = useState<AdminPagedResult<AdminAuditItem> | null>(null);

  // Filters & sorting
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [scopeFilter, setScopeFilter] = useState('');
  const [sortBy, setSortBy] = useState('NEWEST');
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState(false);

  // Confirm modal for status / promote / demote
  const [pendingAction, setPendingAction] = useState<{
    kind: 'LOCK' | 'UNLOCK' | 'PROMOTE' | 'DEMOTE';
    user: AdminUserItem;
  } | null>(null);
  const [actionBusy, setActionBusy] = useState(false);

  const loadOverview = useCallback(async () => {
    try {
      const ov = await adminApi.getOverview();
      setOverview(ov);
      setForbidden(false);
    } catch {
      setForbidden(true);
    }
  }, []);

  const loadTab = useCallback(async () => {
    if (tab === 'OVERVIEW') {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      if (tab === 'USERS') {
        setUsers(
          await adminApi.listUsers({
            search: search.trim() || undefined,
            status: statusFilter || undefined,
            role: roleFilter || undefined,
            sortBy,
            page,
            size: 12,
          })
        );
      } else if (tab === 'FAMILIES') {
        setFamilies(await adminApi.listFamilies({ search: search.trim() || undefined, sortBy, page, size: 12 }));
      } else if (tab === 'GENEALOGIES') {
        setGenealogies(await adminApi.listGenealogies({ search: search.trim() || undefined, sortBy, page, size: 12 }));
      } else {
        setAudits(await adminApi.listAuditLogs({ search: search.trim() || undefined, scopeType: scopeFilter || undefined, page, size: 15 }));
      }
    } catch (err) {
      push('error', err instanceof Error ? err.message : t('common.errorGeneric'));
    } finally {
      setLoading(false);
    }
  }, [tab, search, statusFilter, roleFilter, scopeFilter, sortBy, page, push, t]);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  useEffect(() => {
    if (!forbidden) void loadTab();
  }, [forbidden, loadTab]);

  const fmtDate = (iso: string | null) => {
    if (!iso) return '—';
    try {
      return new Intl.DateTimeFormat(i18n.language, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso));
    } catch {
      return iso;
    }
  };

  const executePendingAction = async () => {
    if (!pendingAction) return;
    setActionBusy(true);
    try {
      const { kind, user } = pendingAction;
      if (kind === 'LOCK' || kind === 'UNLOCK') {
        await adminApi.updateUserStatus(user.id, kind === 'LOCK' ? 'LOCKED' : 'ACTIVE');
        push('success', t('admin.userStatusUpdated'));
      } else {
        await adminApi.updateUserAdminRole(user.id, kind === 'PROMOTE');
        push('success', t('admin.userRoleUpdated'));
      }
      setPendingAction(null);
      await Promise.all([loadOverview(), loadTab()]);
    } catch (err) {
      push('error', err instanceof Error ? err.message : t('common.errorGeneric'));
    } finally {
      setActionBusy(false);
    }
  };

  if (forbidden) {
    return (
      <div className="app-glass-card mx-auto max-w-xl space-y-3 rounded-3xl p-10 text-center">
        <ShieldAlert className="mx-auto h-10 w-10 text-rose-500" />
        <h1 className="text-lg font-bold text-slate-900 dark:text-white">{t('admin.forbiddenTitle')}</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">{t('admin.forbiddenDesc')}</p>
      </div>
    );
  }

  // Growth Chart helpers
  const series = overview?.monthlySeries ?? [];
  const maxVal = Math.max(
    1,
    ...series.flatMap((m) => [m.newUsers, m.newFamilies, m.newTransactions])
  );

  // Donut chart percentages for User Status
  const totalUsersSafe = Math.max(1, overview?.totalUsers ?? 1);
  const activePct = Math.round(((overview?.activeUsers ?? 0) / totalUsersSafe) * 100);
  const regularUsersCount = Math.max(
    0,
    (overview?.totalUsers ?? 0) - (overview?.superAdminCount ?? 0) - (overview?.subAdminCount ?? 0)
  );

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="app-glass-card rounded-3xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl dark:text-white">
              {t('admin.title')}
            </h1>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{t('admin.subtitle')}</p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
            <Shield className="h-3.5 w-3.5" />
            {t('admin.systemAdminBadge')}
          </span>
        </div>

        {/* Navigation Tabs (hidden when controlled by Admin Sidebar) */}
        {!controlledTab && (
        <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-200/70 pt-4 dark:border-white/10">
          {(
            [
              { id: 'OVERVIEW' as AdminTab, label: t('admin.tabOverview'), icon: LayoutDashboard },
              { id: 'USERS' as AdminTab, label: t('admin.tabUsers'), icon: Users },
              { id: 'FAMILIES' as AdminTab, label: t('admin.tabFamilies'), icon: Home },
              { id: 'GENEALOGIES' as AdminTab, label: t('admin.tabGenealogies'), icon: GitBranch },
              { id: 'AUDIT' as AdminTab, label: t('admin.tabAudit'), icon: History },
            ]
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTab(item.id);
                  setSearch('');
                  setSortBy('NEWEST');
                  setPage(0);
                }}
                className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                  active
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'border border-slate-200/70 bg-white/60 text-slate-700 hover:bg-white dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-200'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>
        )}
      </div>

      {/* TAB 1: SYSTEM OVERVIEW + CHARTS */}
      {tab === 'OVERVIEW' && overview && (
        <div className="space-y-5">
          {/* KPI Grid */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {[
              { label: t('admin.kpiUsers'), value: overview.totalUsers, sub: `${overview.activeUsers} ${t('admin.activeShort')}`, icon: Users, accent: 'text-emerald-600 dark:text-emerald-400' },
              { label: t('admin.kpiAdmins'), value: overview.superAdminCount + overview.subAdminCount, sub: `${overview.superAdminCount} ${t('admin.roleSuperAdmin')} · ${overview.subAdminCount} ${t('admin.roleSubAdmin')}`, icon: Crown, accent: 'text-amber-600 dark:text-amber-400' },
              { label: t('admin.kpiFamilies'), value: overview.totalFamilies, icon: Home, accent: 'text-sky-600 dark:text-sky-400' },
              { label: t('admin.kpiGenealogies'), value: overview.totalGenealogies, icon: GitBranch, accent: 'text-teal-600 dark:text-teal-400' },
              { label: t('admin.kpiMemories'), value: overview.totalMemories, icon: Images, accent: 'text-rose-500 dark:text-rose-400' },
              { label: t('admin.kpiTransactions'), value: overview.totalTransactions, sub: `${overview.activeSessions} ${t('admin.kpiSessions')}`, icon: Wallet, accent: 'text-indigo-600 dark:text-indigo-400' },
            ].map((k) => {
              const Icon = k.icon;
              return (
                <div key={k.label} className="app-glass-card rounded-2xl p-4">
                  <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                    <span className="text-[11px] font-semibold">{k.label}</span>
                    <Icon className={`h-4 w-4 ${k.accent}`} />
                  </div>
                  <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
                    <AnimatedNumber value={Number(k.value) || 0} />
                  </p>
                  {k.sub && <p className="mt-0.5 truncate text-[10px] text-slate-500 dark:text-slate-400">{k.sub}</p>}
                </div>
              );
            })}
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
            {/* 6-Month Growth Chart (Bar / Line Switchable) */}
            <div className="app-glass-card rounded-3xl p-5 lg:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                    <BarChart3 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                    {t('admin.chartGrowthTitle')}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{t('admin.chartGrowthDesc')}</p>
                </div>
                <div className="inline-flex rounded-xl bg-slate-900/5 p-1 dark:bg-white/[0.06]">
                  {(['BAR', 'LINE'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setChartType(m)}
                      className={`cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                        chartType === m
                          ? 'bg-white text-emerald-700 shadow-xs dark:bg-emerald-500/20 dark:text-emerald-200'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {m === 'BAR' ? t('admin.chartBar') : t('admin.chartLine')}
                    </button>
                  ))}
                </div>
              </div>

              {/* Legend */}
              <div className="mt-3 flex flex-wrap gap-4 text-[11px] font-medium text-slate-600 dark:text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                  {t('admin.kpiUsers')}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-sky-500" />
                  {t('admin.kpiFamilies')}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
                  {t('admin.kpiTransactions')}
                </span>
              </div>

              {chartType === 'BAR' ? (
                <div className="mt-5 grid grid-cols-6 items-end gap-2 sm:gap-4 h-52 pt-4">
                  {series.map((m) => (
                    <div key={m.month} className="flex h-full flex-col items-center justify-end gap-1.5">
                      <div className="flex w-full flex-1 items-end justify-center gap-1">
                        <div
                          title={`${t('admin.kpiUsers')}: ${m.newUsers}`}
                          className="w-2.5 sm:w-3.5 rounded-t-md bg-emerald-500 transition-all"
                          style={{ height: `${Math.max(4, Math.round((m.newUsers / maxVal) * 100))}%` }}
                        />
                        <div
                          title={`${t('admin.kpiFamilies')}: ${m.newFamilies}`}
                          className="w-2.5 sm:w-3.5 rounded-t-md bg-sky-500 transition-all"
                          style={{ height: `${Math.max(4, Math.round((m.newFamilies / maxVal) * 100))}%` }}
                        />
                        <div
                          title={`${t('admin.kpiTransactions')}: ${m.newTransactions}`}
                          className="w-2.5 sm:w-3.5 rounded-t-md bg-amber-500 transition-all"
                          style={{ height: `${Math.max(4, Math.round((m.newTransactions / maxVal) * 100))}%` }}
                        />
                      </div>
                      <span className="text-[10px] font-medium tabular-nums text-slate-500 dark:text-slate-400">
                        {m.month.slice(5)}/{m.month.slice(2, 4)}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="mt-4 h-52 w-full">
                  <svg viewBox="0 0 600 190" className="h-full w-full overflow-visible">
                    {[0, 0.25, 0.5, 0.75, 1].map((g) => (
                      <line key={g} x1={20} x2={580} y1={160 - g * 135} y2={160 - g * 135} stroke="currentColor" strokeOpacity={0.08} />
                    ))}
                    {(
                      [
                        { key: 'newUsers' as const, color: '#10b981' },
                        { key: 'newFamilies' as const, color: '#0ea5e9' },
                        { key: 'newTransactions' as const, color: '#f59e0b' },
                      ]
                    ).map((line) => {
                      const pts = series.map((m, idx) => {
                        const x = 40 + idx * 104;
                        const y = 160 - (m[line.key] / maxVal) * 135;
                        return `${x},${y}`;
                      });
                      return (
                        <g key={line.key}>
                          <polyline fill="none" stroke={line.color} strokeWidth={2.5} strokeLinejoin="round" points={pts.join(' ')} />
                          {series.map((m, idx) => {
                            const x = 40 + idx * 104;
                            const y = 160 - (m[line.key] / maxVal) * 135;
                            return <circle key={m.month} cx={x} cy={y} r={4} fill={line.color} />;
                          })}
                        </g>
                      );
                    })}
                    {series.map((m, idx) => (
                      <text key={m.month} x={40 + idx * 104} y={182} textAnchor="middle" className="fill-slate-500 text-[11px] dark:fill-slate-400">
                        {m.month.slice(5)}/{m.month.slice(2, 4)}
                      </text>
                    ))}
                  </svg>
                </div>
              )}
            </div>

            {/* Account Health & Hierarchy Breakdown */}
            <div className="app-glass-card flex flex-col justify-between space-y-5 rounded-3xl p-5">
              <div>
                <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                  <Activity className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  {t('admin.chartDistributionTitle')}
                </h2>
                <div className="mt-4 flex items-center gap-5">
                  <div className="relative h-28 w-28 shrink-0">
                    <svg viewBox="0 0 36 36" className="h-full w-full -rotate-90">
                      <circle cx="18" cy="18" r="15.5" fill="none" stroke="currentColor" strokeWidth="3.5" className="text-rose-500/25" />
                      <circle
                        cx="18"
                        cy="18"
                        r="15.5"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="3.5"
                        strokeDasharray={`${activePct} ${100 - activePct}`}
                        strokeLinecap="round"
                        className="text-emerald-500"
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-lg font-bold tabular-nums text-slate-900 dark:text-white">{activePct}%</span>
                      <span className="text-[10px] text-slate-500">{t('admin.activeShort')}</span>
                    </div>
                  </div>
                  <div className="space-y-2 text-xs">
                    <p className="flex items-center gap-2 text-slate-700 dark:text-slate-200">
                      <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                      <span>ACTIVE: <strong className="tabular-nums">{overview.activeUsers}</strong></span>
                    </p>
                    <p className="flex items-center gap-2 text-slate-700 dark:text-slate-200">
                      <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
                      <span>LOCKED: <strong className="tabular-nums">{overview.lockedUsers}</strong></span>
                    </p>
                    <p className="flex items-center gap-2 text-slate-700 dark:text-slate-200">
                      <span className="h-2.5 w-2.5 rounded-full bg-indigo-500" />
                      <span>{t('admin.kpiSessions')}: <strong className="tabular-nums">{overview.activeSessions}</strong></span>
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-2.5 border-t border-slate-200/70 pt-4 dark:border-white/10">
                <p className="text-xs font-bold text-slate-800 dark:text-slate-100">{t('admin.hierarchySummaryTitle')}</p>
                {[
                  { label: t('admin.roleSuperAdmin'), count: overview.superAdminCount, cls: 'bg-amber-500' },
                  { label: t('admin.roleSubAdmin'), count: overview.subAdminCount, cls: 'bg-emerald-500' },
                  { label: t('admin.roleUser'), count: regularUsersCount, cls: 'bg-slate-400' },
                ].map((r) => (
                  <div key={r.label} className="space-y-1">
                    <div className="flex justify-between text-[11px] font-medium text-slate-600 dark:text-slate-300">
                      <span>{r.label}</span>
                      <span className="tabular-nums font-bold">{r.count}</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200/70 dark:bg-white/10">
                      <div className={`h-full rounded-full ${r.cls}`} style={{ width: `${Math.max(4, Math.round((r.count / totalUsersSafe) * 100))}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2..5: MANAGEMENT TABLES WITH SEARCH + SORT */}
      {tab !== 'OVERVIEW' && (
        <div className="app-glass-card space-y-4 rounded-3xl p-4 sm:p-5">
          {tab === 'USERS' && (
            <>
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative min-w-[200px] flex-1">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setPage(0);
                    }}
                    placeholder={t('admin.searchUsersPlaceholder')}
                    className="app-glass-input w-full rounded-xl py-2 pr-3 pl-9 text-xs"
                  />
                </div>
                <GlassSelect
                  size="sm"
                  className="w-36"
                  value={roleFilter}
                  onChange={(v) => {
                    setRoleFilter(v);
                    setPage(0);
                  }}
                  options={[
                    { value: '', label: t('admin.allRoles') },
                    { value: 'SUPER_ADMIN', label: t('admin.roleSuperAdmin') },
                    { value: 'SUB_ADMIN', label: t('admin.roleSubAdmin') },
                    { value: 'USER', label: t('admin.roleUser') },
                  ]}
                />
                <GlassSelect
                  size="sm"
                  className="w-36"
                  value={statusFilter}
                  onChange={(v) => {
                    setStatusFilter(v);
                    setPage(0);
                  }}
                  options={[
                    { value: '', label: t('admin.allStatuses') },
                    { value: 'ACTIVE', label: 'ACTIVE' },
                    { value: 'LOCKED', label: 'LOCKED' },
                  ]}
                />
                <GlassSelect
                  size="sm"
                  className="w-40"
                  value={sortBy}
                  onChange={(v) => {
                    setSortBy(v);
                    setPage(0);
                  }}
                  options={[
                    { value: 'NEWEST', label: t('admin.sortNewest') },
                    { value: 'OLDEST', label: t('admin.sortOldest') },
                    { value: 'NAME_ASC', label: t('admin.sortNameAsc') },
                    { value: 'LAST_LOGIN', label: t('admin.sortLastLogin') },
                  ]}
                />
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[740px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200/70 text-slate-500 dark:border-white/10 dark:text-slate-400">
                      <th className="py-2.5 pr-3 font-semibold">{t('admin.colUser')}</th>
                      <th className="py-2.5 px-3 font-semibold">{t('admin.colStatus')}</th>
                      <th className="py-2.5 px-3 font-semibold">{t('admin.colRole')}</th>
                      <th className="py-2.5 px-3 font-semibold">{t('admin.colLastLogin')}</th>
                      <th className="py-2.5 pl-3 text-right font-semibold">{t('admin.colActions')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/50 dark:divide-white/5">
                    {loading ? (
                      <tr><td colSpan={5} className="py-8 text-center text-slate-400">{t('common.loading')}</td></tr>
                    ) : (users?.items ?? []).map((u) => (
                      <tr key={u.id}>
                        <td className="py-3 pr-3">
                          <p className="font-semibold text-slate-900 dark:text-white">{u.fullName}</p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">{u.email}{u.username ? ` · @${u.username}` : ''}</p>
                        </td>
                        <td className="py-3 px-3">
                          <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${u.status === 'ACTIVE' ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'}`}>
                            {u.status}
                          </span>
                        </td>
                        <td className="py-3 px-3">
                          {u.systemRole === 'SUPER_ADMIN' ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 dark:text-amber-300">
                              <Crown className="h-3 w-3" />
                              {t('admin.roleSuperAdmin')}
                            </span>
                          ) : u.systemRole === 'SUB_ADMIN' ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                              <Shield className="h-3 w-3" />
                              {t('admin.roleSubAdmin')}
                            </span>
                          ) : (
                            <span className="rounded-full bg-slate-900/5 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-white/10 dark:text-slate-300">
                              {t('admin.roleUser')}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-3 tabular-nums text-slate-600 dark:text-slate-300">{fmtDate(u.lastLoginAt)}</td>
                        <td className="py-3 pl-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            {u.canLock && (
                              <button
                                type="button"
                                onClick={() => setPendingAction({ kind: u.status === 'ACTIVE' ? 'LOCK' : 'UNLOCK', user: u })}
                                className={`inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold ${u.status === 'ACTIVE' ? 'text-rose-600 hover:bg-rose-500/10' : 'text-emerald-600 hover:bg-emerald-500/10'}`}
                              >
                                {u.status === 'ACTIVE' ? <Lock className="h-3 w-3" /> : <Unlock className="h-3 w-3" />}
                                {u.status === 'ACTIVE' ? t('admin.lockUser') : t('admin.unlockUser')}
                              </button>
                            )}
                            {u.canPromote && (
                              <button
                                type="button"
                                onClick={() => setPendingAction({ kind: 'PROMOTE', user: u })}
                                className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-500/10 dark:text-emerald-300"
                              >
                                <ArrowUpCircle className="h-3 w-3" />
                                {t('admin.grantAdmin')}
                              </button>
                            )}
                            {u.canDemote && (
                              <button
                                type="button"
                                onClick={() => setPendingAction({ kind: 'DEMOTE', user: u })}
                                className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold text-amber-700 hover:bg-amber-500/10 dark:text-amber-300"
                              >
                                <ArrowDownCircle className="h-3 w-3" />
                                {t('admin.revokeAdmin')}
                              </button>
                            )}
                            {!u.canLock && !u.canPromote && !u.canDemote && (
                              <span className="text-[11px] text-slate-400">{t('admin.protectedAccount')}</span>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {users && <PaginationBar page={users.page} totalPages={users.totalPages} totalItems={users.totalItems} onPageChange={setPage} />}
            </>
          )}

          {tab === 'FAMILIES' && (
            <>
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative min-w-[200px] flex-1">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setPage(0);
                    }}
                    placeholder={t('admin.searchFamiliesPlaceholder')}
                    className="app-glass-input w-full rounded-xl py-2 pr-3 pl-9 text-xs"
                  />
                </div>
                <GlassSelect
                  size="sm"
                  className="w-44"
                  value={sortBy}
                  onChange={(v) => {
                    setSortBy(v);
                    setPage(0);
                  }}
                  options={[
                    { value: 'NEWEST', label: t('admin.sortNewest') },
                    { value: 'NAME_ASC', label: t('admin.sortNameAsc') },
                    { value: 'MEMBERS_DESC', label: t('admin.sortMostMembers') },
                  ]}
                />
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[520px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200/70 text-slate-500 dark:border-white/10 dark:text-slate-400">
                      <th className="py-2.5 pr-3 font-semibold">{t('admin.colName')}</th>
                      <th className="py-2.5 px-3 font-semibold">{t('admin.colStatus')}</th>
                      <th className="py-2.5 px-3 font-semibold">{t('admin.colMembers')}</th>
                      <th className="py-2.5 pl-3 text-right font-semibold">{t('admin.colCreatedAt')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/50 dark:divide-white/5">
                    {(families?.items ?? []).map((f) => (
                      <tr key={f.id}>
                        <td className="py-3 pr-3 font-semibold text-slate-900 dark:text-white">{f.name}</td>
                        <td className="py-3 px-3"><span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">{f.status}</span></td>
                        <td className="py-3 px-3 tabular-nums text-slate-600 dark:text-slate-300">{f.memberCount}</td>
                        <td className="py-3 pl-3 text-right tabular-nums text-slate-500 dark:text-slate-400">{fmtDate(f.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {families && <PaginationBar page={families.page} totalPages={families.totalPages} totalItems={families.totalItems} onPageChange={setPage} />}
            </>
          )}

          {tab === 'GENEALOGIES' && (
            <>
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative min-w-[200px] flex-1">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setPage(0);
                    }}
                    placeholder={t('admin.searchGenealogiesPlaceholder')}
                    className="app-glass-input w-full rounded-xl py-2 pr-3 pl-9 text-xs"
                  />
                </div>
                <GlassSelect
                  size="sm"
                  className="w-48"
                  value={sortBy}
                  onChange={(v) => {
                    setSortBy(v);
                    setPage(0);
                  }}
                  options={[
                    { value: 'NEWEST', label: t('admin.sortNewest') },
                    { value: 'NAME_ASC', label: t('admin.sortNameAsc') },
                    { value: 'FAMILIES_DESC', label: t('admin.sortMostLinkedFamilies') },
                  ]}
                />
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[520px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200/70 text-slate-500 dark:border-white/10 dark:text-slate-400">
                      <th className="py-2.5 pr-3 font-semibold">{t('admin.colName')}</th>
                      <th className="py-2.5 px-3 font-semibold">{t('admin.colStatus')}</th>
                      <th className="py-2.5 px-3 font-semibold">{t('admin.colLinkedFamilies')}</th>
                      <th className="py-2.5 pl-3 text-right font-semibold">{t('admin.colCreatedAt')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/50 dark:divide-white/5">
                    {(genealogies?.items ?? []).map((g) => (
                      <tr key={g.id}>
                        <td className="py-3 pr-3 font-semibold text-slate-900 dark:text-white">{g.name}</td>
                        <td className="py-3 px-3"><span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">{g.status}</span></td>
                        <td className="py-3 px-3 tabular-nums text-slate-600 dark:text-slate-300">{g.linkedFamilyCount}</td>
                        <td className="py-3 pl-3 text-right tabular-nums text-slate-500 dark:text-slate-400">{fmtDate(g.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {genealogies && <PaginationBar page={genealogies.page} totalPages={genealogies.totalPages} totalItems={genealogies.totalItems} onPageChange={setPage} />}
            </>
          )}

          {tab === 'AUDIT' && (
            <>
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative min-w-[200px] flex-1">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setPage(0);
                    }}
                    placeholder={t('admin.searchAuditPlaceholder')}
                    className="app-glass-input w-full rounded-xl py-2 pr-3 pl-9 text-xs"
                  />
                </div>
                <GlassSelect
                  size="sm"
                  className="w-48"
                  value={scopeFilter}
                  onChange={(v) => {
                    setScopeFilter(v);
                    setPage(0);
                  }}
                  options={[
                    { value: '', label: t('admin.filterAllActions') },
                    { value: 'STATUS', label: t('admin.filterStatusActions') },
                    { value: 'ROLE', label: t('admin.filterRoleActions') },
                  ]}
                />
              </div>
              <div className="space-y-2">
                {(audits?.items ?? []).length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-300/70 p-8 text-center text-xs text-slate-500 dark:border-white/15 dark:text-slate-400">
                    {t('admin.auditEmpty')}
                  </div>
                ) : (
                  (audits?.items ?? []).map((a) => {
                    const lang = i18n.language?.startsWith('en')
                      ? 'en'
                      : i18n.language?.startsWith('ja')
                        ? 'ja'
                        : i18n.language?.startsWith('zh')
                          ? 'zh'
                          : 'vi';
                    const actor = a.actorName || (lang === 'en' ? 'Admin' : lang === 'ja' ? '管理者' : lang === 'zh' ? '管理员' : 'Quản trị viên');
                    const target = a.targetLabel || (a.targetId ? `#${a.targetId}` : '');
                    const act = (a.action || '').toUpperCase();
                    const det = (a.detail || '').toUpperCase();
                    let sentence = '';
                    let dotCls = 'bg-sky-500';

                    if (act.includes('LOCK') || (act.includes('STATUS') && det.includes('-> LOCKED'))) {
                      dotCls = 'bg-rose-500';
                      sentence =
                        lang === 'en' ? `locked account ${target}` :
                        lang === 'ja' ? `がアカウント ${target} をロックしました` :
                        lang === 'zh' ? `锁定了账号 ${target}` :
                        `vừa khóa tài khoản ${target}`;
                    } else if (act.includes('UNLOCK') || (act.includes('STATUS') && det.includes('-> ACTIVE'))) {
                      dotCls = 'bg-emerald-500';
                      sentence =
                        lang === 'en' ? `unlocked account ${target}` :
                        lang === 'ja' ? `がアカウント ${target} のロックを解除しました` :
                        lang === 'zh' ? `解锁了账号 ${target}` :
                        `vừa mở khóa tài khoản ${target}`;
                    } else if (act.includes('PROMOTE') || (act.includes('ROLE') && (det.includes('SUB_ADMIN') || det.includes('SUPER_ADMIN')) && !det.includes('-> USER'))) {
                      dotCls = 'bg-indigo-500';
                      sentence =
                        lang === 'en' ? `promoted ${target} to Sub-Admin` :
                        lang === 'ja' ? `が ${target} をサブ管理者に昇格しました` :
                        lang === 'zh' ? `将 ${target} 提升为副管理员` :
                        `vừa nâng quyền ${target} lên Quản trị phụ`;
                    } else if (act.includes('DEMOTE') || (act.includes('ROLE') && det.includes('-> USER'))) {
                      dotCls = 'bg-amber-500';
                      sentence =
                        lang === 'en' ? `demoted ${target} back to regular user` :
                        lang === 'ja' ? `が ${target} を一般ユーザーに降格しました` :
                        lang === 'zh' ? `将 ${target} 降级为普通用户` :
                        `vừa hạ quyền quản trị của ${target} về người dùng thường`;
                    } else {
                      sentence =
                        lang === 'en' ? `performed an admin action on ${target || 'system'}` :
                        lang === 'ja' ? `が ${target || 'システム'} に対して管理操作を行いました` :
                        lang === 'zh' ? `对 ${target || '系统'} 执行了管理操作` :
                        `vừa thực hiện thao tác quản trị đối với ${target || 'hệ thống'}`;
                    }

                    const cleanNote = (a.detail || '').replace(/^(?:ACTIVE|LOCKED|USER|SUB_ADMIN|SUPER_ADMIN)\s*->\s*(?:ACTIVE|LOCKED|USER|SUB_ADMIN|SUPER_ADMIN)\s*(?:\|\s*)?/i, '').trim();

                    return (
                      <div key={a.id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200/60 bg-white/55 px-4 py-3 text-xs dark:border-white/10 dark:bg-white/[0.03]">
                        <div className="flex items-start gap-2.5">
                          <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${dotCls}`} />
                          <div>
                            <p className="leading-relaxed text-slate-700 dark:text-slate-200">
                              <span className="font-semibold text-slate-900 dark:text-white">{actor}</span>{' '}
                              {sentence}
                            </p>
                            {cleanNote && (
                              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">{cleanNote}</p>
                            )}
                          </div>
                        </div>
                        <span className="text-[11px] tabular-nums text-slate-400">{fmtDate(a.createdAt)}</span>
                      </div>
                    );
                  })
                )}
              </div>
              {audits && <PaginationBar page={audits.page} totalPages={audits.totalPages} totalItems={audits.totalItems} onPageChange={setPage} />}
            </>
          )}
        </div>
      )}

      {/* Confirmation Modal */}
      <ConfirmModal
        open={pendingAction !== null}
        title={
          pendingAction?.kind === 'LOCK'
            ? t('admin.confirmLockTitle')
            : pendingAction?.kind === 'UNLOCK'
              ? t('admin.confirmUnlockTitle')
              : pendingAction?.kind === 'PROMOTE'
                ? t('admin.confirmPromoteTitle')
                : t('admin.confirmDemoteTitle')
        }
        description={t('admin.confirmActionDesc', { email: pendingAction?.user.email ?? '' })}
        tone={pendingAction?.kind === 'LOCK' || pendingAction?.kind === 'DEMOTE' ? 'danger' : 'warning'}
        loading={actionBusy}
        onCancel={() => setPendingAction(null)}
        onConfirm={executePendingAction}
      />
    </div>
  );
};
