import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { useTranslation } from 'react-i18next';
import {
  AlertTriangle,
  CalendarRange,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Flame,
  Pencil,
  Plus,
  Target,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import { useActiveFamily } from '../../context/ActiveFamilyContext';
import { financeApi, type BudgetItem, type FinanceCategory } from '../../services/familyLifeApi';
import { useToast } from '../../components/ToastProvider';
import { ConfirmModal } from '../../components/ConfirmModal';
import { GlassSelect } from '../../components/GlassSelect';
import { GlassDatePicker } from '../../components/GlassDatePicker';
import { CurrencyInput } from '../../components/CurrencyInput';
import { ActivityLogButton } from '../../components/ActivityLogButton';
import { PaginationBar } from '../../components/PaginationBar';
import { AnimatedNumber } from '../../components/AnimatedNumber';

const BUDGET_PAGE_SIZE = 10;

function getMonthKey(year: number, month: number) {
  return `${year}-${String(month + 1).padStart(2, '0')}`;
}

function budgetOverlapsMonth(b: BudgetItem, year: number, month: number) {
  const monthStart = `${year}-${String(month + 1).padStart(2, '0')}-01`;
  const lastDay = new Date(year, month + 1, 0).getDate();
  const monthEnd = `${year}-${String(month + 1).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
  return b.startDate <= monthEnd && b.endDate >= monthStart;
}

function formatUsagePct(pct: number): string {
  if (pct > 1000) return '>100%';
  return `${Math.round(pct)}%`;
}

export const FinanceBudgetsPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const toast = useToast();
  const { activeFamily, activeFamilyId: familyId } = useActiveFamily();
  const pulseHeroRef = useRef<HTMLDivElement | null>(null);

  const [budgets, setBudgets] = useState<BudgetItem[]>([]);
  const [categories, setCategories] = useState<FinanceCategory[]>([]);
  const [loading, setLoading] = useState(true);

  // Month filter state
  const now = useMemo(() => new Date(), []);
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());
  const [showAllMonths, setShowAllMonths] = useState(false);
  const [budgetPage, setBudgetPage] = useState(0);

  // Create modal
  const [showModal, setShowModal] = useState(false);
  const [name, setName] = useState('');
  const [limitAmount, setLimitAmount] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [startDate, setStartDate] = useState(() =>
    new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10)
  );
  const [endDate, setEndDate] = useState(() =>
    new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().slice(0, 10)
  );
  const [saving, setSaving] = useState(false);

  // Edit limit / dates / Delete active budget (OWNER & ADMIN only)
  const [editingBudget, setEditingBudget] = useState<BudgetItem | null>(null);
  const [editName, setEditName] = useState('');
  const [editLimit, setEditLimit] = useState('');
  const [editStartDate, setEditStartDate] = useState('');
  const [editEndDate, setEditEndDate] = useState('');
  const [updating, setUpdating] = useState(false);
  const [deletingBudget, setDeletingBudget] = useState<BudgetItem | null>(null);
  const [deletingBusy, setDeletingBusy] = useState(false);

  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const getBudgetPhase = (b: BudgetItem): 'FUTURE' | 'RUNNING' | 'PAST' => {
    if (b.endDate < todayIso) return 'PAST';
    if (b.startDate > todayIso) return 'FUTURE';
    return 'RUNNING';
  };

  const canManage = Boolean(
    activeFamily && (activeFamily.myRole === 'OWNER' || activeFamily.myIsAdmin)
  );

  const load = useCallback(async () => {
    if (!familyId) return;
    setLoading(true);
    try {
      const [bList, cats] = await Promise.all([
        financeApi.listBudgets(familyId),
        financeApi.listCategories(familyId),
      ]);
      setBudgets(bList);
      setCategories(cats.filter((c) => c.type === 'EXPENSE'));
    } catch (err) {
      toast.push('error', err instanceof Error ? err.message : t('family.actionError'));
    } finally {
      setLoading(false);
    }
  }, [familyId, t, toast]);

  useEffect(() => {
    void load();
  }, [load]);

  const formatMoney = (val: number) => {
    try {
      return new Intl.NumberFormat(i18n.language, { maximumFractionDigits: 0 }).format(val) + ' ₫';
    } catch {
      return `${val} ₫`;
    }
  };

  const monthLabel = useMemo(() => {
    try {
      return new Intl.DateTimeFormat(i18n.language, { month: 'long', year: 'numeric' }).format(
        new Date(viewYear, viewMonth, 1)
      );
    } catch {
      return getMonthKey(viewYear, viewMonth);
    }
  }, [i18n.language, viewYear, viewMonth]);

  const visibleBudgets = useMemo(() => {
    if (showAllMonths) return budgets;
    return budgets.filter((b) => budgetOverlapsMonth(b, viewYear, viewMonth));
  }, [budgets, showAllMonths, viewYear, viewMonth]);

  useEffect(() => {
    setBudgetPage(0);
  }, [familyId, viewYear, viewMonth, showAllMonths]);

  const totalBudgetPages = Math.max(1, Math.ceil(visibleBudgets.length / BUDGET_PAGE_SIZE));
  const safeBudgetPage = Math.min(budgetPage, totalBudgetPages - 1);
  const pagedBudgets = useMemo(
    () =>
      visibleBudgets.slice(
        safeBudgetPage * BUDGET_PAGE_SIZE,
        (safeBudgetPage + 1) * BUDGET_PAGE_SIZE
      ),
    [visibleBudgets, safeBudgetPage]
  );

  // Group by YYYY-MM when showing all months
  const groupedByMonth = useMemo(() => {
    const map = new Map<string, BudgetItem[]>();
    pagedBudgets.forEach((b) => {
      const key = showAllMonths ? b.startDate.slice(0, 7) : getMonthKey(viewYear, viewMonth);
      const arr = map.get(key) ?? [];
      arr.push(b);
      map.set(key, arr);
    });
    return [...map.entries()].sort((a, b) => b[0].localeCompare(a[0]));
  }, [pagedBudgets, showAllMonths, viewYear, viewMonth]);

  const monthStats = useMemo(() => {
    const totalLimit = visibleBudgets.reduce((sum, b) => sum + b.limitAmount, 0);
    const totalSpent = visibleBudgets.reduce((sum, b) => sum + b.spentAmount, 0);
    const alertCount = visibleBudgets.filter((b) => b.exceeded || b.warningTriggered).length;
    const activeCount = visibleBudgets.filter((b) => b.status === 'ACTIVE').length;
    const usagePct = totalLimit > 0 ? (totalSpent / totalLimit) * 100 : 0;
    return { totalLimit, totalSpent, alertCount, activeCount, usagePct };
  }, [visibleBudgets]);

  // Smooth GSAP heartbeat double-beat + sonar wave pulse on active budget overview ring
  useEffect(() => {
    const el = pulseHeroRef.current;
    if (!el || visibleBudgets.length === 0) return;

    const ctx = gsap.context(() => {
      const wave1 = el.querySelector('.budget-pulse-wave-1');
      const wave2 = el.querySelector('.budget-pulse-wave-2');
      const ring = el.querySelector('.budget-pulse-ring');

      if (wave1) {
        gsap.fromTo(
          wave1,
          { scale: 0.9, opacity: 0.65 },
          {
            scale: 1.42,
            opacity: 0,
            duration: 1.8,
            repeat: -1,
            ease: 'power2.out',
          }
        );
      }
      if (wave2) {
        gsap.fromTo(
          wave2,
          { scale: 0.9, opacity: 0.55 },
          {
            scale: 1.36,
            opacity: 0,
            duration: 1.8,
            delay: 0.55,
            repeat: -1,
            ease: 'power2.out',
          }
        );
      }
      if (ring) {
        const beat = gsap.timeline({ repeat: -1, repeatDelay: 0.85 });
        beat
          .to(ring, { scale: 1.06, duration: 0.16, ease: 'power2.out' })
          .to(ring, { scale: 0.985, duration: 0.14, ease: 'power2.in' })
          .to(ring, { scale: 1.045, duration: 0.15, ease: 'power2.out' })
          .to(ring, { scale: 1, duration: 0.35, ease: 'sine.out' });
      }
    }, el);
    return () => ctx.revert();
  }, [visibleBudgets.length, monthStats.usagePct]);

  const goPrevMonth = () => {
    setShowAllMonths(false);
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    setShowAllMonths(false);
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const formatMonthKeyHeading = (ym: string) => {
    const [y, m] = ym.split('-').map(Number);
    if (!y || !m) return ym;
    try {
      return new Intl.DateTimeFormat(i18n.language, { month: 'long', year: 'numeric' }).format(
        new Date(y, m - 1, 1)
      );
    } catch {
      return ym;
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!familyId) return;
    setSaving(true);
    try {
      await financeApi.createBudget(familyId, {
        name: name.trim(),
        limitAmount: Number(limitAmount),
        categoryId: categoryId ? Number(categoryId) : null,
        startDate,
        endDate,
      });
      setShowModal(false);
      setName('');
      setLimitAmount('');
      await load();
      toast.push('success', t('finance.budgetCreated'));
      window.dispatchEvent(new Event('ht:notifications-refresh'));
    } catch (err) {
      toast.push('error', err instanceof Error ? err.message : t('family.actionError'));
    } finally {
      setSaving(false);
    }
  };

  const openEditBudget = (b: BudgetItem) => {
    setEditingBudget(b);
    setEditName(b.name);
    setEditLimit(String(b.limitAmount));
    setEditStartDate(b.startDate);
    setEditEndDate(b.endDate);
  };

  const handleUpdateBudget = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!familyId || !editingBudget) return;
    const phase = getBudgetPhase(editingBudget);
    setUpdating(true);
    try {
      await financeApi.updateBudget(familyId, editingBudget.id, {
        name: editName.trim() || undefined,
        limitAmount: Number(editLimit),
        startDate: phase === 'PAST' ? undefined : editStartDate,
        endDate: phase === 'PAST' ? undefined : editEndDate,
      });
      setEditingBudget(null);
      await load();
      toast.push('success', t('finance.budgetUpdated', 'Đã cập nhật ngân sách.'));
      window.dispatchEvent(new Event('ht:notifications-refresh'));
    } catch (err) {
      toast.push('error', err instanceof Error ? err.message : t('family.actionError'));
    } finally {
      setUpdating(false);
    }
  };

  const confirmDeleteBudget = async () => {
    if (!familyId || !deletingBudget) return;
    setDeletingBusy(true);
    try {
      const res = await financeApi.deleteBudget(familyId, deletingBudget.id);
      setDeletingBudget(null);
      await load();
      toast.push(
        'success',
        res.message === 'HARD_DELETED'
          ? t('trash.permanentDeletedOk')
          : t('finance.budgetDeleted', 'Đã xóa ngân sách.')
      );
    } catch (err) {
      toast.push('error', err instanceof Error ? err.message : t('family.actionError'));
    } finally {
      setDeletingBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {t('finance.tabBudgets')}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {t('finance.budgetsSubtitle')}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <ActivityLogButton
            filterPrefixes={['FINANCE_BUDGET', 'BUDGET']}
            trashScope="budgets"
            onRestored={() => void load()}
          />
          {canManage && (
            <button
              type="button"
              onClick={() => {
                setStartDate(new Date(viewYear, viewMonth, 1).toISOString().slice(0, 10));
                setEndDate(new Date(viewYear, viewMonth + 1, 0).toISOString().slice(0, 10));
                setShowModal(true);
              }}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-indigo-600/20 transition hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400"
            >
              <Plus className="h-4 w-4" />
              {t('finance.addBudget')}
            </button>
          )}
        </div>
      </div>

      {/* Active Budget GSAP Heartbeat Overview Card */}
      <div
        ref={pulseHeroRef}
        className="app-glass-card relative overflow-hidden rounded-3xl p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-6">
          <div className="min-w-0 flex-1">
            <div className="inline-flex items-center gap-2 text-xs font-bold tracking-wider text-indigo-700 uppercase dark:text-indigo-300">
              <Wallet className="h-4 w-4" />
              <span>{t('finance.activeBudgetOverview', 'Tổng quan ngân sách đang hiệu lực')}</span>
            </div>
            <p className="mt-2 text-3xl font-extrabold tracking-tight tabular-nums text-slate-900 sm:text-4xl dark:text-white">
              <AnimatedNumber value={monthStats.totalLimit} formatter={formatMoney} />
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {t('finance.activeBudgetSummarySub', 'Tổng hạn mức của {{count}} ngân sách trong kỳ đang chọn', {
                count: visibleBudgets.length,
              })}
            </p>
          </div>

          {/* GSAP Heartbeat Double-Beat + Sonar Ring Gauge */}
          <div className="relative flex h-32 w-32 shrink-0 items-center justify-center">
            <span
              aria-hidden="true"
              className={`budget-pulse-wave-1 pointer-events-none absolute h-24 w-24 rounded-full border-2 ${
                monthStats.usagePct >= 100
                  ? 'border-rose-500/70 bg-rose-500/20'
                  : monthStats.usagePct >= 75
                    ? 'border-amber-500/70 bg-amber-500/20'
                    : 'border-indigo-500/65 bg-indigo-500/18'
              }`}
            />
            <span
              aria-hidden="true"
              className={`budget-pulse-wave-2 pointer-events-none absolute h-24 w-24 rounded-full border-2 ${
                monthStats.usagePct >= 100
                  ? 'border-rose-400/60 bg-rose-500/15'
                  : monthStats.usagePct >= 75
                    ? 'border-amber-400/60 bg-amber-500/15'
                    : 'border-sky-400/60 bg-indigo-500/12'
              }`}
            />
            <div
              className={`budget-pulse-ring relative z-10 flex h-24 w-24 flex-col items-center justify-center rounded-full border-[5px] bg-white/95 shadow-md dark:bg-slate-900/95 ${
                monthStats.usagePct >= 100
                  ? 'border-rose-500 text-rose-600 shadow-rose-500/20 dark:text-rose-400'
                  : monthStats.usagePct >= 75
                    ? 'border-amber-500 text-amber-700 shadow-amber-500/20 dark:text-amber-300'
                    : 'border-indigo-500 text-indigo-700 shadow-indigo-500/20 dark:text-indigo-300'
              }`}
            >
              <span className="text-lg font-extrabold leading-none tabular-nums">
                <AnimatedNumber value={monthStats.usagePct} formatter={formatUsagePct} />
              </span>
              <span className="mt-1 text-[10px] font-medium text-slate-500 dark:text-slate-400">
                {t('finance.usedLabel', 'đã sử dụng')}
              </span>
            </div>
          </div>
        </div>

        {/* Full-width Threshold Progress Bar */}
        <div className="mt-5 h-2.5 overflow-hidden rounded-full bg-slate-900/10 dark:bg-white/10">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              monthStats.usagePct >= 100
                ? 'bg-gradient-to-r from-rose-500 to-red-600'
                : monthStats.usagePct >= 75
                  ? 'bg-gradient-to-r from-amber-400 to-orange-500'
                  : 'bg-gradient-to-r from-indigo-600 to-sky-400'
            }`}
            style={{ width: `${Math.min(100, Math.max(0, monthStats.usagePct))}%` }}
          />
        </div>
      </div>

      {/* Month Navigator & Monthly Summary */}
      <div className="app-glass-card rounded-3xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={goPrevMonth}
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-slate-900/10 bg-white/70 text-slate-700 transition hover:bg-white dark:border-white/12 dark:bg-white/[0.06] dark:text-slate-200"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-2 rounded-xl border border-indigo-500/20 bg-indigo-500/[0.08] px-4 py-2 text-sm font-bold capitalize text-indigo-800 dark:border-indigo-400/25 dark:bg-indigo-400/15 dark:text-indigo-200">
              <CalendarRange className="h-4 w-4" />
              <span>{showAllMonths ? t('finance.allMonths', 'Tất cả các tháng') : monthLabel}</span>
            </div>
            <button
              type="button"
              onClick={goNextMonth}
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-slate-900/10 bg-white/70 text-slate-700 transition hover:bg-white dark:border-white/12 dark:bg-white/[0.06] dark:text-slate-200"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setViewYear(now.getFullYear());
                setViewMonth(now.getMonth());
                setShowAllMonths(false);
              }}
              className="cursor-pointer rounded-xl border border-slate-900/10 bg-white/70 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-white dark:border-white/12 dark:bg-white/[0.06] dark:text-slate-200"
            >
              {t('finance.thisMonth', 'Tháng này')}
            </button>
            <button
              type="button"
              onClick={() => setShowAllMonths((v) => !v)}
              className={`cursor-pointer rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                showAllMonths
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'border border-slate-900/10 bg-white/70 text-slate-700 hover:bg-white dark:border-white/12 dark:bg-white/[0.06] dark:text-slate-200'
              }`}
            >
              {t('finance.allMonths', 'Tất cả các tháng')} ({budgets.length})
            </button>
          </div>
        </div>

        {/* Monthly Threshold Stats */}
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-900/[0.06] bg-white/55 px-4 py-3 dark:border-white/[0.07] dark:bg-white/[0.04]">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t('finance.totalBudgetLimit', 'Tổng hạn mức')}
            </p>
            <p className="mt-1 text-lg font-bold tabular-nums text-slate-900 dark:text-white">
              <AnimatedNumber value={monthStats.totalLimit} formatter={formatMoney} />
            </p>
          </div>
          <div className="rounded-2xl border border-slate-900/[0.06] bg-white/55 px-4 py-3 dark:border-white/[0.07] dark:bg-white/[0.04]">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t('finance.totalBudgetSpent', 'Đã sử dụng')}
            </p>
            <p className="mt-1 text-lg font-bold tabular-nums text-indigo-700 dark:text-indigo-300">
              <AnimatedNumber value={monthStats.totalSpent} formatter={formatMoney} />
            </p>
          </div>
          <div className="rounded-2xl border border-slate-900/[0.06] bg-white/55 px-4 py-3 dark:border-white/[0.07] dark:bg-white/[0.04]">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t('finance.thresholdAlerts', 'Cảnh báo ngưỡng')}
            </p>
            <p className="mt-1 flex items-center gap-2 text-lg font-bold tabular-nums text-slate-900 dark:text-white">
              {monthStats.alertCount > 0 && (
                <span className="relative flex h-2.5 w-2.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-400 opacity-75" />
                  <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-rose-500" />
                </span>
              )}
              <AnimatedNumber value={monthStats.alertCount} />
            </p>
          </div>
        </div>
      </div>

      {/* Budget Cards Grouped by Month with Pulse Threshold Indicator */}
      {loading ? (
        <div className="app-glass-card rounded-3xl p-8 text-center text-sm text-slate-500">
          {t('common.loading')}
        </div>
      ) : groupedByMonth.length === 0 ? (
        <div className="app-glass-card rounded-3xl p-12 text-center">
          <Target className="mx-auto h-10 w-10 text-slate-400" />
          <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">{t('finance.noBudgets')}</p>
        </div>
      ) : (
        <div className="space-y-6">
          {groupedByMonth.map(([monthKey, items]) => (
            <div key={monthKey} className="space-y-3">
              {showAllMonths && (
                <h2 className="px-1 text-sm font-bold capitalize text-slate-700 dark:text-slate-200">
                  {formatMonthKeyHeading(monthKey)}
                </h2>
              )}
              <div className="grid gap-4 sm:grid-cols-2">
                {items.map((b) => {
                  const pct = Math.min(100, Math.max(0, b.usagePercent));
                  const isExceeded = b.exceeded || b.usagePercent >= 100;
                  const isWarning = !isExceeded && (b.warningTriggered || b.usagePercent >= 75);

                  return (
                    <div
                      key={b.id}
                      className={`app-glass-card relative overflow-hidden rounded-3xl p-5 transition ${
                        isExceeded
                          ? 'ring-1 ring-rose-500/40 dark:ring-rose-400/40'
                          : isWarning
                            ? 'ring-1 ring-amber-500/35 dark:ring-amber-400/35'
                            : ''
                      }`}
                    >
                      {/* Top Row: Heartbeat Pulse Status + Title + Percentage */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3">
                          {/* Heartbeat Pulse Orb expressing threshold */}
                          <div className="relative mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center">
                            {(isExceeded || isWarning) && (
                              <span
                                className={`absolute inline-flex h-full w-full rounded-2xl opacity-50 motion-safe:animate-ping ${
                                  isExceeded ? 'bg-rose-400' : 'bg-amber-400'
                                }`}
                                style={{ animationDuration: isExceeded ? '1.5s' : '2.4s' }}
                              />
                            )}
                            <span
                              className={`relative flex h-10 w-10 items-center justify-center rounded-2xl ${
                                isExceeded
                                  ? 'bg-rose-500/15 text-rose-600 dark:bg-rose-500/20 dark:text-rose-300'
                                  : isWarning
                                    ? 'bg-amber-500/15 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300'
                                    : 'bg-emerald-500/15 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-300'
                              }`}
                            >
                              {isExceeded ? (
                                <Flame className="h-4.5 w-4.5" />
                              ) : isWarning ? (
                                <AlertTriangle className="h-4.5 w-4.5" />
                              ) : (
                                <CheckCircle2 className="h-4.5 w-4.5" />
                              )}
                            </span>
                          </div>

                          <div>
                            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                              {b.name}
                            </h3>
                            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                              {b.categoryName || t('finance.allExpenseCategories')} · {b.startDate} →{' '}
                              {b.endDate}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <span
                            className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-bold tabular-nums ${
                              isExceeded
                                ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                                : isWarning
                                  ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
                                  : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            }`}
                          >
                            {formatUsagePct(b.usagePercent)}
                          </span>
                          {canManage && b.status === 'ACTIVE' && getBudgetPhase(b) !== 'PAST' && (
                            <>
                              <button
                                type="button"
                                onClick={() => openEditBudget(b)}
                                title={t('finance.editBudgetLimit', 'Sửa ngân sách')}
                                className="cursor-pointer rounded-xl p-1.5 text-slate-400 transition hover:bg-slate-900/5 hover:text-indigo-600 dark:hover:bg-white/10 dark:hover:text-indigo-300"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeletingBudget(b)}
                                title={t('common.delete')}
                                className="cursor-pointer rounded-xl p-1.5 text-slate-400 transition hover:bg-rose-500/10 hover:text-rose-600"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </>
                          )}
                          {getBudgetPhase(b) === 'PAST' && (
                            <span className="rounded-full bg-slate-900/[0.06] px-2 py-0.5 text-[10px] font-semibold text-slate-500 dark:bg-white/10 dark:text-slate-400">
                              {t('finance.budgetEndedBadge', 'Đã kết thúc')}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Threshold Gauge Bar */}
                      <div className="mt-5">
                        <div className="relative h-2.5 overflow-hidden rounded-full bg-slate-900/10 dark:bg-white/10">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${
                              isExceeded
                                ? 'bg-gradient-to-r from-rose-500 to-red-600'
                                : isWarning
                                  ? 'bg-gradient-to-r from-amber-400 to-orange-500'
                                  : 'bg-gradient-to-r from-emerald-500 to-teal-400'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <div className="mt-2.5 flex items-center justify-between text-xs tabular-nums">
                          <span className="font-semibold text-slate-700 dark:text-slate-200">
                            {t('finance.spent')}: <AnimatedNumber value={b.spentAmount} formatter={formatMoney} />
                          </span>
                          <span className="text-slate-500 dark:text-slate-400">
                            {t('finance.limit')}: <AnimatedNumber value={b.limitAmount} formatter={formatMoney} />
                          </span>
                        </div>
                        <p
                          className={`mt-1.5 text-[11px] font-semibold ${
                            isExceeded
                              ? 'text-rose-600 dark:text-rose-400'
                              : isWarning
                                ? 'text-amber-700 dark:text-amber-300'
                                : 'text-emerald-700 dark:text-emerald-300'
                          }`}
                        >
                          {isExceeded
                            ? t('finance.budgetOverMsg', 'Đã vượt hạn mức {{amount}}', {
                                amount: formatMoney(Math.abs(b.remainingAmount)),
                              })
                            : isWarning
                              ? t('finance.budgetWarnMsg', 'Sắp chạm ngưỡng · còn {{amount}}', {
                                  amount: formatMoney(b.remainingAmount),
                                })
                              : t('finance.budgetSafeMsg', 'An toàn · còn {{amount}}', {
                                  amount: formatMoney(b.remainingAmount),
                                })}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
          <PaginationBar
            page={safeBudgetPage}
            totalPages={totalBudgetPages}
            totalItems={visibleBudgets.length}
            onPageChange={setBudgetPage}
          />
        </div>
      )}

      {/* Create Budget Modal */}
      {showModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-sm"
          onClick={() => setShowModal(false)}
        >
          <div
            className="app-glass-popover w-full max-w-md rounded-3xl p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {t('finance.addBudget')}
              </h2>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="rounded-xl p-1 text-slate-400 hover:bg-slate-900/5 dark:hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="mt-4 space-y-3.5">
              <input
                type="text"
                required
                placeholder={t('finance.budgetName')}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="app-glass-input w-full rounded-xl px-3.5 py-2.5 text-sm dark:text-white"
              />
              <CurrencyInput
                required
                placeholder={t('finance.limit')}
                value={limitAmount}
                onChange={setLimitAmount}
              />
              <GlassSelect
                value={categoryId}
                onChange={setCategoryId}
                options={[
                  { value: '', label: t('finance.allExpenseCategories') },
                  ...categories.map((c) => ({
                    value: String(c.id),
                    label: c.name,
                  })),
                ]}
              />
              <div className="grid grid-cols-2 gap-3">
                <GlassDatePicker value={startDate} onChange={setStartDate} allowClear={false} />
                <GlassDatePicker value={endDate} onChange={setEndDate} allowClear={false} />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="rounded-xl border border-slate-900/10 px-4 py-2 text-sm text-slate-600 dark:border-white/12 dark:text-slate-300"
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                >
                  {t('profile.save')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Active Budget Limit Modal (OWNER / ADMIN) */}
      {editingBudget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-sm"
          onClick={() => setEditingBudget(null)}
        >
          <div
            className="app-glass-popover w-full max-w-md rounded-3xl p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {t('finance.editBudgetLimit', 'Sửa hạn mức ngân sách')}
              </h2>
              <button
                type="button"
                onClick={() => setEditingBudget(null)}
                className="rounded-xl p-1 text-slate-400 hover:bg-slate-900/5 dark:hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleUpdateBudget} className="mt-4 space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  {t('finance.budgetName')}
                </label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="app-glass-input w-full rounded-xl px-3.5 py-2.5 text-sm dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  {t('finance.limit')}
                </label>
                <CurrencyInput
                  required
                  value={editLimit}
                  onChange={setEditLimit}
                />
              </div>
              {(() => {
                const phase = getBudgetPhase(editingBudget);
                const lockStart = phase === 'RUNNING' && editingBudget.spentAmount > 0;
                return (
                  <div className="space-y-1.5">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                          {t('finance.startDate', 'Ngày bắt đầu')}
                        </label>
                        <GlassDatePicker
                          value={editStartDate}
                          onChange={setEditStartDate}
                          disabled={lockStart}
                          allowClear={false}
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                          {t('finance.endDate', 'Ngày kết thúc')}
                        </label>
                        <GlassDatePicker
                          value={editEndDate}
                          onChange={setEditEndDate}
                          allowClear={false}
                        />
                      </div>
                    </div>
                    {lockStart && (
                      <p className="text-[11px] text-amber-700 dark:text-amber-300">
                        {t(
                          'finance.startDateLockedHint',
                          'Ngân sách đang chạy đã có giao dịch nên khóa ngày bắt đầu; bạn vẫn có thể chỉnh ngày kết thúc.'
                        )}
                      </p>
                    )}
                  </div>
                );
              })()}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingBudget(null)}
                  className="rounded-xl border border-slate-900/10 px-4 py-2 text-sm text-slate-600 dark:border-white/12 dark:text-slate-300"
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={updating}
                  className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                >
                  {t('profile.save')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deletingBudget)}
        title={t('finance.deleteBudgetTitle', 'Xóa ngân sách?')}
        description={t('finance.confirmDeleteBudget', 'Bạn có chắc muốn xóa ngân sách "{{name}}"?', {
          name: deletingBudget?.name ?? '',
        })}
        confirmLabel={t('common.delete')}
        tone="danger"
        loading={deletingBusy}
        onConfirm={confirmDeleteBudget}
        onCancel={() => setDeletingBudget(null)}
      />
    </div>
  );
};
