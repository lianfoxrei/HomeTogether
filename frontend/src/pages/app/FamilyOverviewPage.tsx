import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { gsap } from '../../lib/gsap';
import { AnimatedNumber } from '../../components/AnimatedNumber';
import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  Circle,
  Clock,
  MapPin,
  PiggyBank,
  PieChart as PieChartIcon,
  Receipt,
  Settings2,
  Tags,
  Target,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import { useActiveFamily } from '../../context/ActiveFamilyContext';
import {
  calendarApi,
  financeApi,
  taskApi,
  type BudgetItem,
  type FamilyEventItem,
  type FamilyTaskItem,
  type FinanceSummary,
  type FinanceTransactionItem,
  type SavingsGoalItem,
} from '../../services/familyLifeApi';
import type { DashboardSummary, UserProfile } from '../../services/authApi';
import { useToast } from '../../components/ToastProvider';
import { FamiliesPage } from './FamiliesPage';

interface FamilyOverviewPageProps {
  profile: UserProfile | null;
  summary: DashboardSummary | null;
  unreadCount: number;
  onFamiliesChanged: () => void;
}

export const FamilyOverviewPage: React.FC<FamilyOverviewPageProps> = ({
  profile,
  summary,
  unreadCount,
  onFamiliesChanged,
}) => {
  const { t, i18n } = useTranslation();
  const toast = useToast();
  const { activeFamily, activeFamilyId, loading: famLoading } = useActiveFamily();

  const [financeSummary, setFinanceSummary] = useState<FinanceSummary | null>(null);
  const [recentTxs, setRecentTxs] = useState<FinanceTransactionItem[]>([]);
  const [budgets, setBudgets] = useState<BudgetItem[]>([]);
  const [goals, setGoals] = useState<SavingsGoalItem[]>([]);
  const [events, setEvents] = useState<FamilyEventItem[]>([]);
  const [tasks, setTasks] = useState<FamilyTaskItem[]>([]);
  const [chartMode, setChartMode] = useState<'line' | 'pie'>('line');
  const [loading, setLoading] = useState(true);
  const [waveProgress, setWaveProgress] = useState(0);
  const chartWrapRef = useRef<HTMLDivElement | null>(null);

  const loadOverview = useCallback(async () => {
    if (!activeFamilyId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const nowIso = new Date().toISOString();
      const [fin, txPage, bList, gList, evs, tPage] = await Promise.all([
        financeApi.getSummary(activeFamilyId),
        financeApi.listTransactions(activeFamilyId, { page: 0, size: 5 }),
        financeApi.listBudgets(activeFamilyId),
        financeApi.listSavingsGoals(activeFamilyId),
        calendarApi.listEvents(activeFamilyId, nowIso),
        taskApi.listTasks(activeFamilyId, { page: 0, size: 8 }),
      ]);
      setFinanceSummary(fin);
      setRecentTxs(txPage.items);
      setBudgets(bList);
      setGoals(gList);
      setEvents(evs.slice(0, 4));
      setTasks(tPage.items.filter((x) => x.status !== 'CANCELLED').slice(0, 5));
    } catch {
      // handled gracefully
    } finally {
      setLoading(false);
    }
  }, [activeFamilyId]);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  // GSAP wavy curve morph (0 -> 1): chart oscillates smoothly like a liquid wave then settles on exact family data
  useEffect(() => {
    if (loading || !financeSummary) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setWaveProgress(1);
      return;
    }

    const proxy = { t: 0 };
    setWaveProgress(0);
    const tween = gsap.to(proxy, {
      t: 1,
      duration: 1.45,
      delay: 0.14,
      ease: 'power2.out',
      onUpdate: () => setWaveProgress(proxy.t),
      onComplete: () => setWaveProgress(1),
    });
    return () => {
      tween.kill();
    };
  }, [loading, financeSummary, chartMode]);

  if (!famLoading && !activeFamily) {
    return (
      <FamiliesPage
        profile={profile}
        summary={summary}
        unreadCount={unreadCount}
        onFamiliesChanged={onFamiliesChanged}
      />
    );
  }

  const canWrite = Boolean(activeFamily && activeFamily.myRole !== 'VIEWER');

  const formatMoney = (val: number) => {
    try {
      return new Intl.NumberFormat(i18n.language, { maximumFractionDigits: 0 }).format(val) + ' ₫';
    } catch {
      return `${val} ₫`;
    }
  };

  const formatDateTime = (iso: string) => {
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

  const handleToggleTask = async (task: FamilyTaskItem) => {
    if (!activeFamilyId || !canWrite) return;
    const next = task.status === 'COMPLETED' ? 'TODO' : 'COMPLETED';
    try {
      await taskApi.updateTask(activeFamilyId, task.id, { status: next });
      await loadOverview();
    } catch (err) {
      toast.push('error', err instanceof Error ? err.message : t('family.actionError'));
    }
  };

  const activeGoals = goals.filter((g) => g.status !== 'CANCELLED');
  const totalSaved = activeGoals.reduce((s, g) => s + g.currentAmount, 0);
  const totalGoalTarget = activeGoals.reduce((s, g) => s + g.targetAmount, 0);
  const goalPct = totalGoalTarget > 0 ? Math.min(100, Math.round((totalSaved / totalGoalTarget) * 100)) : 0;
  const budgetAlertCount = budgets.filter((b) => b.exceeded || b.warningTriggered).length;
  const completedTasksCount = tasks.filter((x) => x.status === 'COMPLETED').length;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Active Family Header + Finance KPI Strip */}
      <div className="app-glass-card rounded-3xl p-6 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl bg-indigo-500/12 text-lg font-bold text-indigo-700 ring-1 ring-inset ring-indigo-500/20 dark:bg-indigo-400/15 dark:text-indigo-200">
              {(activeFamily?.name || 'H').charAt(0).toUpperCase()}
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl dark:text-white">
                {activeFamily?.name || t('appNav.overview')}
              </h1>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {t('family.memberCount', { count: activeFamily?.memberCount ?? 0 })} ·{' '}
                {t('overview.monthlySnapshot')}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {activeFamily && (
              <Link
                to={`/app/families/${activeFamily.id}`}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-900/10 bg-white/75 px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-white dark:border-white/12 dark:bg-white/[0.06] dark:text-slate-200"
              >
                <Users className="h-3.5 w-3.5" />
                {t('overview.manageMembers')}
              </Link>
            )}
            <Link
              to="/app/finance/categories"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-900/10 bg-white/75 px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-white dark:border-white/12 dark:bg-white/[0.06] dark:text-slate-200"
            >
              <Tags className="h-3.5 w-3.5" />
              {t('appNav.financeCategories')}
            </Link>
          </div>
        </div>

        {/* Finance KPI Strip */}
        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          <Link
            to="/app/finance"
            className="flex items-center justify-between rounded-2xl border border-slate-900/[0.06] bg-white/55 px-4 py-3.5 transition hover:bg-white/85 dark:border-white/[0.08] dark:bg-white/[0.04] dark:hover:bg-white/[0.08]"
          >
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {t('finance.totalIncome')}
              </p>
              <p className="mt-1 text-xl font-bold tabular-nums text-emerald-700 dark:text-emerald-300">
                <AnimatedNumber value={financeSummary?.totalIncome ?? 0} formatter={formatMoney} />
              </p>
            </div>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400">
              <ArrowDownLeft className="h-4 w-4" />
            </span>
          </Link>

          <Link
            to="/app/finance"
            className="flex items-center justify-between rounded-2xl border border-slate-900/[0.06] bg-white/55 px-4 py-3.5 transition hover:bg-white/85 dark:border-white/[0.08] dark:bg-white/[0.04] dark:hover:bg-white/[0.08]"
          >
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {t('finance.totalExpense')}
              </p>
              <p className="mt-1 text-xl font-bold tabular-nums text-rose-700 dark:text-rose-300">
                <AnimatedNumber value={financeSummary?.totalExpense ?? 0} formatter={formatMoney} />
              </p>
            </div>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-500/12 text-rose-600 dark:text-rose-400">
              <ArrowUpRight className="h-4 w-4" />
            </span>
          </Link>

          <Link
            to="/app/finance"
            className="flex items-center justify-between rounded-2xl border border-slate-900/[0.06] bg-white/55 px-4 py-3.5 transition hover:bg-white/85 dark:border-white/[0.08] dark:bg-white/[0.04] dark:hover:bg-white/[0.08]"
          >
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {t('finance.netBalance')}
              </p>
              <p className="mt-1 text-xl font-bold tabular-nums text-slate-900 dark:text-white">
                <AnimatedNumber value={financeSummary?.netBalance ?? 0} formatter={formatMoney} />
              </p>
            </div>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/12 text-indigo-600 dark:text-indigo-400">
              <Wallet className="h-4 w-4" />
            </span>
          </Link>
        </div>
      </div>

      {/* Monthly Transactions Chart (Line / Donut Switcher) */}
      <section ref={chartWrapRef} className="app-glass-card rounded-3xl p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-4.5 w-4.5 text-indigo-500" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              {t('overview.monthlyChartTitle', 'Biểu đồ thu chi theo tháng')}
            </h2>
          </div>
          <div className="flex items-center gap-1 rounded-xl bg-slate-900/[0.05] p-1 text-xs dark:bg-white/[0.06]">
            <button
              type="button"
              onClick={() => setChartMode('line')}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 font-semibold transition ${
                chartMode === 'line'
                  ? 'bg-white text-indigo-700 shadow-xs dark:bg-slate-800 dark:text-indigo-300'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <TrendingUp className="h-3.5 w-3.5" />
              {t('overview.chartLine', 'Đường')}
            </button>
            <button
              type="button"
              onClick={() => setChartMode('pie')}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 font-semibold transition ${
                chartMode === 'pie'
                  ? 'bg-white text-indigo-700 shadow-xs dark:bg-slate-800 dark:text-indigo-300'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <PieChartIcon className="h-3.5 w-3.5" />
              {t('overview.chartPie', 'Tròn')}
            </button>
          </div>
        </div>

        {loading ? (
          <p className="py-10 text-center text-xs text-slate-500">{t('common.loading')}</p>
        ) : chartMode === 'line' ? (
          (() => {
            const series = financeSummary?.monthlySeries ?? [];
            const maxVal = Math.max(
              1,
              ...series.flatMap((p) => [p.income, p.expense])
            );
            const w = 640;
            const h = 190;
            const padX = 36;
            const padY = 20;
            const innerW = w - padX * 2;
            const innerH = h - padY * 2;
            const toX = (i: number) =>
              series.length <= 1 ? w / 2 : padX + (i / (series.length - 1)) * innerW;
            const baselineY = padY + innerH;
            const toTargetY = (v: number) => baselineY - (v / maxVal) * innerH;
            const damp = 1 - waveProgress;
            const toWaveY = (v: number, i: number, phase: number) => {
              const targetY = toTargetY(v);
              const baseRise = baselineY + (targetY - baselineY) * waveProgress;
              const waveOffset = Math.sin(i * 1.45 + waveProgress * Math.PI * 3.2 + phase) * 34 * damp;
              return Math.max(padY - 4, Math.min(baselineY, baseRise + waveOffset));
            };
            const buildSmoothPath = (pts: Array<{ x: number; y: number }>) => {
              if (pts.length === 0) return '';
              if (pts.length === 1) return `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
              let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
              for (let i = 0; i < pts.length - 1; i++) {
                const p0 = pts[i];
                const p1 = pts[i + 1];
                const cx = ((p0.x + p1.x) / 2).toFixed(1);
                d += ` C ${cx} ${p0.y.toFixed(1)}, ${cx} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
              }
              return d;
            };
            const incPts = series.map((p, i) => ({ x: toX(i), y: toWaveY(p.income, i, 0) }));
            const expPts = series.map((p, i) => ({ x: toX(i), y: toWaveY(p.expense, i, Math.PI * 0.7) }));
            const incPath = buildSmoothPath(incPts);
            const expPath = buildSmoothPath(expPts);

            return (
              <div className="space-y-3">
                <div className="overflow-x-auto">
                  <svg viewBox={`0 0 ${w} ${h}`} className="h-48 w-full min-w-[460px]">
                    {[0.25, 0.5, 0.75, 1].map((r) => {
                      const y = padY + innerH * (1 - r);
                      return (
                        <line
                          key={r}
                          x1={padX}
                          y1={y}
                          x2={w - padX}
                          y2={y}
                          stroke="currentColor"
                          className="text-slate-900/[0.07] dark:text-white/[0.08]"
                          strokeDasharray="4 4"
                        />
                      );
                    })}
                    {series.length > 0 && (
                      <>
                        <path
                          d={incPath}
                          fill="none"
                          stroke="#10b981"
                          strokeWidth={3}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className="overview-wave-path"
                        />
                        <path
                          d={expPath}
                          fill="none"
                          stroke="#f43f5e"
                          strokeWidth={3}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className="overview-wave-path"
                        />
                        {series.map((p, i) => (
                          <g key={p.month}>
                            <circle cx={incPts[i].x} cy={incPts[i].y} r={4} fill="#10b981" className="overview-wave-dot" />
                            <circle cx={expPts[i].x} cy={expPts[i].y} r={4} fill="#f43f5e" className="overview-wave-dot" />
                            <text
                              x={toX(i)}
                              y={h - 4}
                              textAnchor="middle"
                              className="fill-slate-500 text-[10px] font-medium dark:fill-slate-400"
                            >
                              {p.month.slice(5)}/{p.month.slice(2, 4)}
                            </text>
                          </g>
                        ))}
                      </>
                    )}
                  </svg>
                </div>
                <div className="flex items-center justify-center gap-6 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700 dark:text-emerald-300">
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                    {t('finance.income')}
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-medium text-rose-700 dark:text-rose-300">
                    <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
                    {t('finance.expense')}
                  </span>
                </div>
              </div>
            );
          })()
        ) : (
          (() => {
            const breakdown = (financeSummary?.breakdown ?? []).filter((b) => b.total > 0);
            const totalAll = breakdown.reduce((s, b) => s + b.total, 0);
            const palette = ['#6366f1', '#10b981', '#f59e0b', '#f43f5e', '#0ea5e9', '#8b5cf6'];
            const r = 56;
            const circ = 2 * Math.PI * r;
            let offset = 0;

            return breakdown.length === 0 ? (
              <p className="py-10 text-center text-xs text-slate-500 dark:text-slate-400">
                {t('finance.noTransactions')}
              </p>
            ) : (
              <div className="flex flex-col items-center gap-6 sm:flex-row sm:justify-around">
                <div className="relative flex h-40 w-40 shrink-0 items-center justify-center">
                  <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90">
                    {breakdown.slice(0, 6).map((b, idx) => {
                      const ratio = totalAll > 0 ? b.total / totalAll : 0;
                      const seg = ratio * circ * waveProgress;
                      const dashOffset = -offset;
                      offset += ratio * circ;
                      return (
                        <circle
                          key={b.categoryId}
                          cx={70}
                          cy={70}
                          r={r}
                          fill="transparent"
                          stroke={palette[idx % palette.length]}
                          strokeWidth={18}
                          strokeDasharray={`${seg} ${circ - seg}`}
                          strokeDashoffset={dashOffset}
                          className="overview-donut-seg"
                        />
                      );
                    })}
                  </svg>
                  <div className="absolute text-center">
                    <p className="text-[10px] font-medium text-slate-400">
                      {t('finance.totalExpense')}
                    </p>
                    <p className="text-xs font-bold tabular-nums text-slate-900 dark:text-white">
                      <AnimatedNumber value={financeSummary?.totalExpense ?? 0} formatter={formatMoney} />
                    </p>
                  </div>
                </div>
                <div className="grid w-full max-w-sm gap-2">
                  {breakdown.slice(0, 6).map((b, idx) => (
                    <div
                      key={b.categoryId}
                      className="flex items-center justify-between gap-3 rounded-xl border border-slate-900/[0.06] bg-white/55 px-3 py-2 text-xs dark:border-white/[0.07] dark:bg-white/[0.04]"
                    >
                      <span className="flex items-center gap-2 truncate font-medium text-slate-700 dark:text-slate-200">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: palette[idx % palette.length] }}
                        />
                        <span className="truncate">{b.categoryName}</span>
                      </span>
                      <span className="shrink-0 font-semibold tabular-nums text-slate-900 dark:text-white">
                        {formatMoney(b.total)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })()
        )}
      </section>

      {/* Finance Sub-Modules: Budgets & Savings Goals + Recent Transactions */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Monthly Budgets Overview */}
        <section className="app-glass-card rounded-3xl p-6">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Target className="h-4.5 w-4.5 text-indigo-500" />
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                {t('finance.tabBudgets')}
              </h2>
              {budgetAlertCount > 0 && (
                <span className="rounded-full bg-rose-500/15 px-2 py-0.5 text-[11px] font-semibold text-rose-600 dark:text-rose-300">
                  {budgetAlertCount} {t('finance.thresholdAlerts', 'cảnh báo')}
                </span>
              )}
            </div>
            <Link
              to="/app/finance/budgets"
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
            >
              {t('overview.viewAll')}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {loading ? (
            <p className="py-6 text-center text-xs text-slate-500">{t('common.loading')}</p>
          ) : budgets.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
              {t('finance.noBudgets')}
            </p>
          ) : (
            <div className="space-y-3">
              {budgets.slice(0, 3).map((b) => {
                const pct = Math.min(100, Math.max(0, b.usagePercent));
                const isExceeded = b.exceeded || b.usagePercent >= 100;
                const isWarn = !isExceeded && (b.warningTriggered || b.usagePercent >= 75);
                return (
                  <div
                    key={b.id}
                    className="rounded-2xl border border-slate-900/[0.06] bg-white/55 p-3.5 dark:border-white/[0.07] dark:bg-white/[0.04]"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-slate-900 dark:text-white">{b.name}</span>
                      <span
                        className={`font-bold tabular-nums ${
                          isExceeded
                            ? 'text-rose-600 dark:text-rose-400'
                            : isWarn
                              ? 'text-amber-600 dark:text-amber-300'
                              : 'text-emerald-600 dark:text-emerald-400'
                        }`}
                      >
                        {b.usagePercent}%
                      </span>
                    </div>
                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-900/10 dark:bg-white/10">
                      <div
                        className={`h-full rounded-full ${
                          isExceeded ? 'bg-rose-500' : isWarn ? 'bg-amber-500' : 'bg-emerald-500'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="mt-1.5 flex justify-between text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                      <span>{formatMoney(b.spentAmount)}</span>
                      <span>{formatMoney(b.limitAmount)}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Savings Goals Overview */}
        <section className="app-glass-card rounded-3xl p-6">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <PiggyBank className="h-4.5 w-4.5 text-indigo-500" />
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                {t('finance.tabGoals')}
              </h2>
            </div>
            <Link
              to="/app/finance/goals"
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
            >
              {t('overview.viewAll')}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {loading ? (
            <p className="py-6 text-center text-xs text-slate-500">{t('common.loading')}</p>
          ) : goals.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
              {t('finance.noGoals')}
            </p>
          ) : (
            <div className="space-y-3">
              <div className="rounded-2xl border border-indigo-500/15 bg-indigo-500/[0.06] p-3.5 dark:border-indigo-400/20 dark:bg-indigo-400/10">
                <div className="flex items-baseline justify-between">
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    {t('finance.totalSaved', 'Tổng đã tích lũy')}
                  </span>
                  <span className="text-xs font-bold tabular-nums text-indigo-700 dark:text-indigo-300">
                    {goalPct}%
                  </span>
                </div>
                <p className="mt-1 text-base font-bold tabular-nums text-slate-900 dark:text-white">
                  {formatMoney(totalSaved)}{' '}
                  <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                    / {formatMoney(totalGoalTarget)}
                  </span>
                </p>
              </div>
              {goals.slice(0, 2).map((g) => {
                const st = (g.status || 'ACTIVE').toUpperCase();
                const pct = Math.min(100, Math.max(0, g.progressPercent));
                const barCls =
                  st === 'COMPLETED' || g.progressPercent >= 100
                    ? 'bg-emerald-500'
                    : st === 'CANCELLED'
                      ? 'bg-slate-400'
                      : 'bg-indigo-500';
                return (
                  <div
                    key={g.id}
                    className="rounded-2xl border border-slate-900/[0.06] bg-white/55 p-3 dark:border-white/[0.07] dark:bg-white/[0.04]"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-900 dark:text-white">{g.name}</span>
                      <span className="tabular-nums text-slate-500 dark:text-slate-400">
                        {g.progressPercent}%
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-900/10 dark:bg-white/10">
                      <div className={`h-full rounded-full ${barCls}`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Recent Transactions */}
      <section className="app-glass-card rounded-3xl p-6">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Receipt className="h-4.5 w-4.5 text-indigo-500" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              {t('finance.recentTransactions', 'Giao dịch gần đây')}
            </h2>
          </div>
          <Link
            to="/app/finance"
            className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
          >
            {t('overview.viewAll')}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        {loading ? (
          <p className="py-6 text-center text-xs text-slate-500">{t('common.loading')}</p>
        ) : recentTxs.length === 0 ? (
          <p className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
            {t('finance.noTransactions')}
          </p>
        ) : (
          <div className="divide-y divide-slate-900/[0.06] dark:divide-white/[0.07]">
            {recentTxs.map((tx) => (
              <div key={tx.id} className="flex items-center justify-between gap-3 py-2.5 text-xs">
                <div className="min-w-0">
                  <p className="truncate font-semibold text-slate-900 dark:text-white">{tx.title}</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {tx.categoryName} · {tx.transactionDate} · {tx.createdByName}
                  </p>
                </div>
                <span
                  className={`shrink-0 font-bold tabular-nums ${
                    tx.type === 'INCOME'
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {tx.type === 'INCOME' ? '+' : '-'}
                  {formatMoney(tx.amount)}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Upcoming Events + Family Tasks */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Upcoming Calendar Events */}
        <section className="app-glass-card rounded-3xl p-6">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Calendar className="h-4.5 w-4.5 text-indigo-500" />
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                {t('overview.upcomingEvents')}
              </h2>
            </div>
            <Link
              to="/app/calendar"
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
            >
              {t('overview.viewAll')}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {loading ? (
            <p className="py-6 text-center text-xs text-slate-500">{t('common.loading')}</p>
          ) : events.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
              {t('calendar.empty')}
            </p>
          ) : (
            <div className="divide-y divide-slate-900/[0.06] dark:divide-white/[0.08]">
              {events.map((ev) => (
                <div key={ev.id} className="py-3 first:pt-1 last:pb-1">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">{ev.title}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      {formatDateTime(ev.startAt)}
                    </span>
                    {ev.location && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5" />
                        {ev.location}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Family Tasks */}
        <section className="app-glass-card rounded-3xl p-6">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Settings2 className="h-4.5 w-4.5 text-indigo-500" />
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                {t('overview.familyTasks')}
              </h2>
              {tasks.length > 0 && (
                <span className="rounded-full bg-indigo-500/12 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-indigo-700 dark:text-indigo-300">
                  {completedTasksCount}/{tasks.length}
                </span>
              )}
            </div>
            <Link
              to="/app/tasks"
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
            >
              {t('overview.viewAll')}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {loading ? (
            <p className="py-6 text-center text-xs text-slate-500">{t('common.loading')}</p>
          ) : tasks.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
              {t('tasks.empty')}
            </p>
          ) : (
            <div className="divide-y divide-slate-900/[0.06] dark:divide-white/[0.08]">
              {tasks.map((task) => {
                const done = task.status === 'COMPLETED';
                return (
                  <div
                    key={task.id}
                    className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-1"
                  >
                    <button
                      type="button"
                      disabled={!canWrite}
                      onClick={() => handleToggleTask(task)}
                      className="flex min-w-0 cursor-pointer items-center gap-2.5 text-left"
                    >
                      {done ? (
                        <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <Circle className="h-4.5 w-4.5 shrink-0 text-indigo-500 dark:text-indigo-400" />
                      )}
                      <span
                        className={`truncate text-sm font-medium ${
                          done
                            ? 'text-slate-400 line-through'
                            : 'text-slate-900 dark:text-white'
                        }`}
                      >
                        {task.title}
                      </span>
                    </button>
                    {task.assignedToName && (
                      <span className="shrink-0 rounded-full bg-slate-900/[0.05] px-2.5 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-white/[0.08] dark:text-slate-300">
                        {task.assignedToName}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
