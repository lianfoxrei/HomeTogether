import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Archive,
  ArrowUpDown,
  Ban,
  Calendar,
  CheckCircle2,
  Coins,
  History,
  Pencil,
  PiggyBank,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import { useActiveFamily } from '../../context/ActiveFamilyContext';
import {
  financeApi,
  type GoalContributionItem,
  type SavingsGoalContributionsResponse,
  type SavingsGoalItem,
} from '../../services/familyLifeApi';
import { useToast } from '../../components/ToastProvider';
import { GlassDatePicker } from '../../components/GlassDatePicker';
import { GlassSelect } from '../../components/GlassSelect';
import { CurrencyInput } from '../../components/CurrencyInput';
import { ActivityLogButton } from '../../components/ActivityLogButton';
import { ConfirmModal } from '../../components/ConfirmModal';
import { PaginationBar } from '../../components/PaginationBar';
import { AnimatedNumber } from '../../components/AnimatedNumber';

type GoalStatusFilter = 'ALL' | 'ACTIVE' | 'COMPLETED' | 'ARCHIVE' | 'CANCELLED';
type ContribSort = 'DATE_DESC' | 'DATE_ASC' | 'AMOUNT_DESC' | 'AMOUNT_ASC';

const GOAL_PAGE_SIZE = 12;
const CONTRIB_PAGE_SIZE = 10;

export const FinanceGoalsPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const toast = useToast();
  const { activeFamily, activeFamilyId: familyId } = useActiveFamily();

  const [goals, setGoals] = useState<SavingsGoalItem[]>([]);
  const [archivedGoals, setArchivedGoals] = useState<SavingsGoalItem[]>([]);
  const [permDeleteGoal, setPermDeleteGoal] = useState<SavingsGoalItem | null>(null);
  const [permDeleteBusy, setPermDeleteBusy] = useState(false);
  const [goalPage, setGoalPage] = useState(0);
  const [contribMemberFilter, setContribMemberFilter] = useState('');
  const [contribSort, setContribSort] = useState<ContribSort>('DATE_DESC');
  const [contribPage, setContribPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<GoalStatusFilter>('ALL');

  // Create modal
  const [showModal, setShowModal] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [currentAmount, setCurrentAmount] = useState('0');
  const [targetDate, setTargetDate] = useState('');
  const [saving, setSaving] = useState(false);

  // Edit goal modal (OWNER / ADMIN)
  const [editingGoal, setEditingGoal] = useState<SavingsGoalItem | null>(null);
  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editTarget, setEditTarget] = useState('');
  const [editTargetDate, setEditTargetDate] = useState('');
  const [editStatus, setEditStatus] = useState('ACTIVE');
  const [editReason, setEditReason] = useState('');
  const [updating, setUpdating] = useState(false);

  // Delete goal warning modal (suggests ARCHIVED / COMPLETED if currentAmount > 0)
  const [deletingGoal, setDeletingGoal] = useState<SavingsGoalItem | null>(null);
  const [deleteReason, setDeleteReason] = useState('');
  const [deletingBusy, setDeletingBusy] = useState(false);

  // Contributions drawer/modal (all members can view; non-VIEWER can add; OWNER/ADMIN or creator <=24h can edit/delete)
  const [contribGoal, setContribGoal] = useState<SavingsGoalItem | null>(null);
  const [contribData, setContribData] = useState<SavingsGoalContributionsResponse | null>(null);
  const [contribLoading, setContribLoading] = useState(false);
  const [showAddContribModal, setShowAddContribModal] = useState(false);
  const [newContribAmount, setNewContribAmount] = useState('');
  const [newContribDate, setNewContribDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [newContribNote, setNewContribNote] = useState('');
  const [addingContrib, setAddingContrib] = useState(false);

  // Edit / delete individual contribution
  const [editingContrib, setEditingContrib] = useState<GoalContributionItem | null>(null);
  const [editContribAmount, setEditContribAmount] = useState('');
  const [editContribDate, setEditContribDate] = useState('');
  const [editContribNote, setEditContribNote] = useState('');
  const [editContribReason, setEditContribReason] = useState('');

  const canManage = Boolean(
    activeFamily && (activeFamily.myRole === 'OWNER' || activeFamily.myIsAdmin)
  );
  const canContribute = Boolean(activeFamily && activeFamily.myRole !== 'VIEWER');

  const load = useCallback(async () => {
    if (!familyId) return;
    setLoading(true);
    try {
      const list = await financeApi.listSavingsGoals(familyId);
      setGoals(list);
      if (canManage) {
        const archived = await financeApi.listTrashedSavingsGoals(familyId).catch(() => []);
        setArchivedGoals(archived);
      } else {
        setArchivedGoals([]);
      }
    } catch (err) {
      toast.push('error', err instanceof Error ? err.message : t('family.actionError'));
    } finally {
      setLoading(false);
    }
  }, [familyId, canManage, t, toast]);

  useEffect(() => {
    void load();
  }, [load]);

  const loadContributions = useCallback(
    async (goalId: number) => {
      if (!familyId) return;
      setContribLoading(true);
      try {
        const res = await financeApi.listGoalContributions(familyId, goalId);
        setContribData(res);
      } catch (err) {
        toast.push('error', err instanceof Error ? err.message : t('family.actionError'));
      } finally {
        setContribLoading(false);
      }
    },
    [familyId, t, toast]
  );

  const openContributions = (goal: SavingsGoalItem) => {
    setContribGoal(goal);
    setContribMemberFilter('');
    setContribSort('DATE_DESC');
    setContribPage(0);
    setEditingContrib(null);
    setNewContribAmount('');
    setNewContribNote('');
    setNewContribDate(new Date().toISOString().slice(0, 10));
    void loadContributions(goal.id);
  };

  const formatMoney = (val: number) => {
    try {
      return new Intl.NumberFormat(i18n.language, { maximumFractionDigits: 0 }).format(val) + ' ₫';
    } catch {
      return `${val} ₫`;
    }
  };

  const normalizeStatus = (
    g: SavingsGoalItem
  ): 'ACTIVE' | 'COMPLETED' | 'ARCHIVED' | 'CANCELLED' => {
    const s = (g.status || 'ACTIVE').toUpperCase();
    if (s === 'CANCELLED') return 'CANCELLED';
    if (s === 'ARCHIVED') return 'ARCHIVED';
    if (s === 'COMPLETED' || g.progressPercent >= 100) return 'COMPLETED';
    return 'ACTIVE';
  };

  const stats = useMemo(() => {
    let activeCount = 0;
    let completedCount = 0;
    let archivedOrCancelled = 0;
    let totalSaved = 0;
    goals.forEach((g) => {
      const st = normalizeStatus(g);
      if (st === 'COMPLETED') completedCount++;
      else if (st === 'CANCELLED' || st === 'ARCHIVED') archivedOrCancelled++;
      else activeCount++;
      if (st !== 'CANCELLED') totalSaved += g.currentAmount;
    });
    return { activeCount, completedCount, archivedOrCancelled, totalSaved };
  }, [goals]);

  const visibleGoals = useMemo(() => {
    if (statusFilter === 'ALL') return goals;
    return goals.filter((g) => normalizeStatus(g) === statusFilter);
  }, [goals, statusFilter]);

  useEffect(() => {
    setGoalPage(0);
  }, [familyId, statusFilter]);

  const totalGoalPages = Math.max(1, Math.ceil(visibleGoals.length / GOAL_PAGE_SIZE));
  const safeGoalPage = Math.min(goalPage, totalGoalPages - 1);
  const pagedGoals = visibleGoals.slice(
    safeGoalPage * GOAL_PAGE_SIZE,
    (safeGoalPage + 1) * GOAL_PAGE_SIZE
  );

  const filteredContribs = useMemo(() => {
    if (!contribData) return [];
    const base = contribMemberFilter
      ? contribData.items.filter((c) => String(c.userId) === contribMemberFilter)
      : contribData.items;
    return [...base].sort((a, b) => {
      if (contribSort === 'DATE_ASC') return a.contributedAt.localeCompare(b.contributedAt);
      if (contribSort === 'AMOUNT_DESC') return b.amount - a.amount;
      if (contribSort === 'AMOUNT_ASC') return a.amount - b.amount;
      return b.contributedAt.localeCompare(a.contributedAt);
    });
  }, [contribData, contribMemberFilter, contribSort]);

  const totalContribPages = Math.max(1, Math.ceil(filteredContribs.length / CONTRIB_PAGE_SIZE));
  const safeContribPage = Math.min(contribPage, totalContribPages - 1);
  const pagedContribs = filteredContribs.slice(
    safeContribPage * CONTRIB_PAGE_SIZE,
    (safeContribPage + 1) * CONTRIB_PAGE_SIZE
  );

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!familyId) return;
    setSaving(true);
    try {
      await financeApi.createSavingsGoal(familyId, {
        name: name.trim(),
        description: description.trim() || null,
        targetAmount: Number(targetAmount),
        currentAmount: Number(currentAmount) || 0,
        targetDate: targetDate || null,
      });
      setShowModal(false);
      setName('');
      setDescription('');
      setTargetAmount('');
      setCurrentAmount('0');
      setTargetDate('');
      await load();
      toast.push('success', t('finance.goalCreated'));
    } catch (err) {
      toast.push('error', err instanceof Error ? err.message : t('family.actionError'));
    } finally {
      setSaving(false);
    }
  };

  const openEditGoalModal = (goal: SavingsGoalItem) => {
    setEditingGoal(goal);
    setEditName(goal.name);
    setEditDesc(goal.description || '');
    setEditTarget(String(goal.targetAmount));
    setEditTargetDate(goal.targetDate || '');
    setEditStatus(normalizeStatus(goal));
    setEditReason('');
  };

  const handleSaveEditGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!familyId || !editingGoal) return;
    setUpdating(true);
    try {
      await financeApi.updateSavingsGoal(familyId, editingGoal.id, {
        name: editName.trim(),
        description: editDesc.trim() || null,
        targetAmount: Number(editTarget),
        targetDate: editTargetDate || null,
        status: editStatus,
        reason: editReason.trim() || null,
      });
      setEditingGoal(null);
      await load();
      toast.push('success', t('finance.goalUpdated'));
    } catch (err) {
      toast.push('error', err instanceof Error ? err.message : t('family.actionError'));
    } finally {
      setUpdating(false);
    }
  };

  const handleConfirmSoftDeleteGoal = async () => {
    if (!familyId || !deletingGoal) return;
    setDeletingBusy(true);
    try {
      const res = await financeApi.deleteSavingsGoal(
        familyId,
        deletingGoal.id,
        deleteReason.trim() || undefined
      );
      setDeletingGoal(null);
      setDeleteReason('');
      await load();
      if (res.message === 'HARD_DELETED') {
        toast.push('success', t('trash.permanentDeletedOk'));
      } else {
        toast.push('info', t('finance.goalArchivedToVault'));
      }
    } catch (err) {
      toast.push('error', err instanceof Error ? err.message : t('family.actionError'));
    } finally {
      setDeletingBusy(false);
    }
  };

  const handleRestoreGoal = async (goalId: number) => {
    if (!familyId) return;
    try {
      await financeApi.restoreSavingsGoal(familyId, goalId);
      await load();
      toast.push('success', t('trash.restoredOk'));
    } catch (err) {
      toast.push('error', err instanceof Error ? err.message : t('family.actionError'));
    }
  };

  const handlePermanentDeleteGoal = async () => {
    if (!familyId || !permDeleteGoal) return;
    setPermDeleteBusy(true);
    try {
      await financeApi.permanentDeleteSavingsGoal(familyId, permDeleteGoal.id);
      setPermDeleteGoal(null);
      await load();
      toast.push('success', t('trash.permanentDeletedOk'));
    } catch (err) {
      toast.push('error', err instanceof Error ? err.message : t('family.actionError'));
    } finally {
      setPermDeleteBusy(false);
    }
  };

  const handleAddContribution = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!familyId || !contribGoal || !newContribAmount) return;
    setAddingContrib(true);
    try {
      await financeApi.addGoalContribution(familyId, contribGoal.id, {
        amount: Number(newContribAmount),
        contributedAt: newContribDate,
        note: newContribNote.trim() || null,
      });
      setNewContribAmount('');
      setNewContribNote('');
      setShowAddContribModal(false);
      await Promise.all([load(), loadContributions(contribGoal.id)]);
      toast.push('success', 'Đã ghi nhận khoản đóng góp.');
    } catch (err) {
      toast.push('error', err instanceof Error ? err.message : t('family.actionError'));
    } finally {
      setAddingContrib(false);
    }
  };

  const handleSaveEditContrib = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!familyId || !contribGoal || !editingContrib) return;
    try {
      await financeApi.updateGoalContribution(familyId, contribGoal.id, editingContrib.id, {
        amount: Number(editContribAmount),
        contributedAt: editContribDate,
        note: editContribNote.trim() || null,
        reason: editContribReason.trim() || null,
      });
      setEditingContrib(null);
      await Promise.all([load(), loadContributions(contribGoal.id)]);
      toast.push('success', 'Đã cập nhật khoản đóng góp.');
    } catch (err) {
      toast.push('error', err instanceof Error ? err.message : t('family.actionError'));
    }
  };

  const handleDeleteContrib = async (c: GoalContributionItem) => {
    if (!familyId || !contribGoal) return;
    try {
      await financeApi.deleteGoalContribution(familyId, contribGoal.id, c.id);
      await Promise.all([load(), loadContributions(contribGoal.id)]);
      toast.push('info', 'Đã chuyển khoản đóng góp vào thùng rác (30 ngày).');
    } catch (err) {
      toast.push('error', err instanceof Error ? err.message : t('family.actionError'));
    }
  };

  const handleRestoreContrib = async (contribId: number) => {
    if (!familyId || !contribGoal) return;
    try {
      await financeApi.restoreGoalContribution(familyId, contribGoal.id, contribId);
      await Promise.all([load(), loadContributions(contribGoal.id)]);
      toast.push('success', 'Đã khôi phục khoản đóng góp.');
    } catch (err) {
      toast.push('error', err instanceof Error ? err.message : t('family.actionError'));
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {t('finance.tabGoals')}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {t('finance.goalsSubtitle')}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <ActivityLogButton filterPrefixes={['SAVINGS_GOAL', 'SAVINGS_CONTRIBUTION']} />
          {canManage && (
            <button
              type="button"
              onClick={() => setShowModal(true)}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-indigo-600/20 transition hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400"
            >
              <Plus className="h-4 w-4" />
              {t('finance.addGoal')}
            </button>
          )}
        </div>
      </div>

      {/* Savings Vault Summary Banner */}
      <div className="app-glass-card rounded-3xl p-5 sm:p-6">
        <div className="grid gap-4 sm:grid-cols-4">
          <div className="rounded-2xl border border-indigo-500/15 bg-indigo-500/[0.06] px-4 py-3 dark:border-indigo-400/20 dark:bg-indigo-400/10">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t('finance.totalSaved', 'Tổng đã tích lũy')}
            </p>
            <p className="mt-1 text-lg font-bold tabular-nums text-indigo-700 dark:text-indigo-300">
              <AnimatedNumber value={stats.totalSaved} formatter={formatMoney} />
            </p>
          </div>
          <div className="rounded-2xl border border-slate-900/[0.06] bg-white/55 px-4 py-3 dark:border-white/[0.07] dark:bg-white/[0.04]">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t('finance.goalActive', 'Đang thực hiện')}
            </p>
            <p className="mt-1 text-lg font-bold tabular-nums text-sky-600 dark:text-sky-400">
              <AnimatedNumber value={stats.activeCount} />
            </p>
          </div>
          <div className="rounded-2xl border border-slate-900/[0.06] bg-white/55 px-4 py-3 dark:border-white/[0.07] dark:bg-white/[0.04]">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t('finance.goalCompleted', 'Đã hoàn thành')}
            </p>
            <p className="mt-1 text-lg font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
              <AnimatedNumber value={stats.completedCount} />
            </p>
          </div>
          <div className="rounded-2xl border border-slate-900/[0.06] bg-white/55 px-4 py-3 dark:border-white/[0.07] dark:bg-white/[0.04]">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t('finance.goalArchivedOrCancelled', 'Lưu trữ / Đã hủy')}
            </p>
            <p className="mt-1 text-lg font-bold tabular-nums text-slate-600 dark:text-slate-300">
              <AnimatedNumber value={stats.archivedOrCancelled} />
            </p>
          </div>
        </div>

        {/* Status Filter Pills */}
        <div className="mt-4 flex flex-wrap gap-2">
          {(
            [
              { id: 'ALL', label: t('finance.allTypes', 'Tất cả') },
              { id: 'ACTIVE', label: t('finance.goalActive', 'Đang thực hiện') },
              { id: 'COMPLETED', label: t('finance.goalCompleted', 'Đã hoàn thành') },
              { id: 'CANCELLED', label: t('finance.goalCancelled', 'Đã hủy') },
              ...(canManage
                ? [{ id: 'ARCHIVE' as const, label: `${t('finance.goalArchiveTab')} (${archivedGoals.length})` }]
                : []),
            ] as const
          ).map((tab) => {
            const active = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'bg-indigo-600 text-white shadow-sm dark:bg-indigo-500'
                    : 'border border-slate-900/10 bg-white/70 text-slate-600 hover:bg-white dark:border-white/12 dark:bg-white/[0.06] dark:text-slate-300'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Goal Cards or Archive */}
      {statusFilter === 'ARCHIVE' ? (
        <section className="app-glass-card rounded-3xl p-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                {t('finance.goalArchiveTab')} ({archivedGoals.length})
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {t('trash.retention30DaysHint')}
              </p>
            </div>
          </div>
          {archivedGoals.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
              {t('trash.archiveEmpty')}
            </p>
          ) : (
            <div className="divide-y divide-slate-900/[0.06] dark:divide-white/[0.08]">
              {archivedGoals.map((ag) => (
                <div key={ag.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-1 last:pb-1">
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">{ag.name}</p>
                    <p className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
                      {formatMoney(ag.currentAmount)} / {formatMoney(ag.targetAmount)}
                    </p>
                  </div>
                  {canManage && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleRestoreGoal(ag.id)}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        {t('trash.restore')}
                      </button>
                      <button
                        type="button"
                        onClick={() => setPermDeleteGoal(ag)}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-rose-500/25 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-500/20 dark:text-rose-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        {t('trash.permanentDelete')}
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      ) : loading ? (
        <div className="app-glass-card rounded-3xl p-8 text-center text-sm text-slate-500">
          {t('common.loading')}
        </div>
      ) : visibleGoals.length === 0 ? (
        <div className="app-glass-card rounded-3xl p-12 text-center">
          <PiggyBank className="mx-auto h-10 w-10 text-slate-400" />
          <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">{t('finance.noGoals')}</p>
        </div>
      ) : (
        <>
        <div className="grid gap-4 md:grid-cols-2">
          {pagedGoals.map((g) => {
            const st = normalizeStatus(g);
            const pct = Math.min(100, Math.max(0, g.progressPercent));
            const remaining = Math.max(0, g.targetAmount - g.currentAmount);

            const statusMeta =
              st === 'COMPLETED'
                ? {
                    badge:
                      'bg-emerald-500/15 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300',
                    bar: 'bg-gradient-to-r from-emerald-500 to-teal-400',
                    iconBg:
                      'bg-emerald-500/15 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-300',
                    ring: 'ring-1 ring-emerald-500/30',
                    label: t('finance.goalCompleted', 'Đã hoàn thành'),
                    Icon: CheckCircle2,
                  }
                : st === 'ARCHIVED'
                  ? {
                      badge: 'bg-amber-500/15 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300',
                      bar: 'bg-gradient-to-r from-amber-400 to-amber-500',
                      iconBg: 'bg-amber-500/15 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300',
                      ring: 'opacity-90',
                      label: t('finance.goalArchived', 'Lưu trữ'),
                      Icon: Archive,
                    }
                  : st === 'CANCELLED'
                    ? {
                        badge: 'bg-rose-500/12 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300',
                        bar: 'bg-gradient-to-r from-slate-400 to-rose-400/75 dark:from-slate-600 dark:to-rose-500/60',
                        iconBg: 'bg-rose-500/12 text-rose-500 dark:bg-rose-500/20 dark:text-rose-300',
                        ring: 'opacity-80',
                        label: t('finance.goalCancelled', 'Đã hủy'),
                        Icon: Ban,
                      }
                    : {
                        badge: 'bg-sky-500/15 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300',
                        bar: 'bg-gradient-to-r from-indigo-600 via-blue-500 to-sky-400',
                        iconBg:
                          'bg-indigo-500/15 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-300',
                        ring: '',
                        label: t('finance.goalActive', 'Đang thực hiện'),
                        Icon: TrendingUp,
                      };

            const StatusIcon = statusMeta.Icon;

            return (
              <div
                key={g.id}
                className={`app-glass-card flex flex-col justify-between rounded-3xl p-5 transition ${statusMeta.ring}`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-3">
                      <span
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${statusMeta.iconBg}`}
                      >
                        <StatusIcon className="h-4.5 w-4.5" />
                      </span>
                      <div>
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                          {g.name}
                        </h3>
                        <div className="mt-1 flex flex-wrap items-center gap-2">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${statusMeta.badge}`}
                          >
                            {statusMeta.label}
                          </span>
                          {g.targetDate && (
                            <span className="inline-flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                              <Calendar className="h-3 w-3" />
                              {g.targetDate}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {canManage && (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditGoalModal(g)}
                          title={t('finance.editGoal', 'Sửa mục tiêu')}
                          className="cursor-pointer rounded-xl p-1.5 text-slate-400 transition hover:bg-slate-900/5 hover:text-indigo-600 dark:hover:bg-white/10 dark:hover:text-indigo-300"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setDeletingGoal(g);
                            setDeleteReason('');
                          }}
                          title={t('common.delete')}
                          className="cursor-pointer rounded-xl p-1.5 text-slate-400 transition hover:bg-rose-500/10 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </div>

                  {g.description && (
                    <p className="mt-2.5 text-xs text-slate-600 dark:text-slate-400">
                      {g.description}
                    </p>
                  )}

                  {/* Color-Coded Progress Track */}
                  <div className="mt-4">
                    <div className="mb-1.5 flex items-baseline justify-between">
                      <span className="text-lg font-bold tabular-nums text-slate-900 dark:text-white">
                        <AnimatedNumber value={g.currentAmount} formatter={formatMoney} />
                      </span>
                      <span className="text-xs font-bold tabular-nums text-slate-500 dark:text-slate-400">
                        <AnimatedNumber value={g.progressPercent} formatter={(v) => `${Math.round(v)}%`} />
                      </span>
                    </div>
                    <div className="h-3 overflow-hidden rounded-full bg-slate-900/10 dark:bg-white/10">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${statusMeta.bar}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="mt-2 flex items-center justify-between text-xs tabular-nums text-slate-500 dark:text-slate-400">
                      <span>
                        {t('finance.targetAmount')}: <AnimatedNumber value={g.targetAmount} formatter={formatMoney} />
                      </span>
                      {st === 'ACTIVE' && (
                        <span>
                          {t('finance.remainingToGoal', 'Còn thiếu {{amount}}', {
                            amount: formatMoney(remaining),
                          })}
                        </span>
                      )}
                      {st === 'COMPLETED' && (
                        <span className="inline-flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400">
                          <Sparkles className="h-3.5 w-3.5" />
                          {t('finance.goalReached', 'Đã đạt mục tiêu!')}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Contributions & History action (visible to ALL family members) */}
                <div className="mt-4 flex items-center justify-end border-t border-slate-900/[0.06] pt-3 dark:border-white/[0.07]">
                  <button
                    type="button"
                    onClick={() => openContributions(g)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-indigo-500/25 bg-indigo-500/[0.07] px-3 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-500/15 dark:border-indigo-400/25 dark:text-indigo-300"
                  >
                    <History className="h-3.5 w-3.5" />
                    {t('finance.viewContributions', 'Đóng góp & Lịch sử')}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
        <PaginationBar
          page={safeGoalPage}
          totalPages={totalGoalPages}
          totalItems={visibleGoals.length}
          onPageChange={setGoalPage}
        />
        </>
      )}

      {/* Create Goal Modal */}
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
                {t('finance.addGoal')}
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
                placeholder={t('finance.goalName')}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="app-glass-input w-full rounded-xl px-3.5 py-2.5 text-sm dark:text-white"
              />
              <textarea
                rows={2}
                placeholder="Ghi chú mục tiêu (tùy chọn)"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="app-glass-input w-full rounded-xl px-3.5 py-2 text-sm dark:text-white"
              />
              <div className="grid grid-cols-2 gap-3">
                <CurrencyInput
                  required
                  placeholder={t('finance.targetAmount')}
                  value={targetAmount}
                  onChange={setTargetAmount}
                />
                <CurrencyInput
                  placeholder={t('finance.currentAmount')}
                  value={currentAmount}
                  onChange={setCurrentAmount}
                />
              </div>
              <GlassDatePicker value={targetDate} onChange={setTargetDate} />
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

      {/* Edit Goal Modal (OWNER / ADMIN) */}
      {editingGoal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-sm"
          onClick={() => setEditingGoal(null)}
        >
          <div
            className="app-glass-popover w-full max-w-md rounded-3xl p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Sửa mục tiêu tiết kiệm
              </h2>
              <button
                type="button"
                onClick={() => setEditingGoal(null)}
                className="rounded-xl p-1 text-slate-400 hover:bg-slate-900/5 dark:hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSaveEditGoal} className="mt-4 space-y-3.5">
              <input
                type="text"
                required
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                placeholder={t('finance.goalName')}
                className="app-glass-input w-full rounded-xl px-3.5 py-2.5 text-sm dark:text-white"
              />
              <textarea
                rows={2}
                value={editDesc}
                onChange={(e) => setEditDesc(e.target.value)}
                placeholder="Ghi chú mục tiêu"
                className="app-glass-input w-full rounded-xl px-3.5 py-2 text-sm dark:text-white"
              />
              <div className="grid grid-cols-2 gap-3">
                <CurrencyInput
                  required
                  value={editTarget}
                  onChange={setEditTarget}
                  placeholder={t('finance.targetAmount')}
                />
                <GlassDatePicker value={editTargetDate} onChange={setEditTargetDate} />
              </div>
              <GlassSelect
                value={editStatus}
                onChange={setEditStatus}
                options={[
                  { value: 'ACTIVE', label: 'Đang thực hiện' },
                  { value: 'COMPLETED', label: 'Đã hoàn thành' },
                  { value: 'ARCHIVED', label: 'Lưu trữ' },
                  { value: 'CANCELLED', label: 'Đã hủy' },
                ]}
              />
              <input
                type="text"
                value={editReason}
                onChange={(e) => setEditReason(e.target.value)}
                placeholder="Lý do chỉnh sửa (ghi nhật ký minh bạch)"
                className="app-glass-input w-full rounded-xl px-3.5 py-2 text-xs dark:text-white"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingGoal(null)}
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

      {/* Delete Goal Warning Modal (suggests ARCHIVED / COMPLETED if currentAmount > 0) */}
      {deletingGoal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
          onClick={() => setDeletingGoal(null)}
        >
          <div
            className="app-glass-popover w-full max-w-md rounded-3xl p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Xóa mục tiêu &ldquo;{deletingGoal.name}&rdquo;?
            </h2>
            {deletingGoal.currentAmount > 0 ? (
              <div className="mt-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-900 dark:text-amber-200">
                Mục tiêu này đang có <strong>{formatMoney(deletingGoal.currentAmount)}</strong> đã đóng
                góp. Nên chuyển sang <strong>Lưu trữ</strong> hoặc <strong>Hoàn thành</strong> để giữ
                lịch sử đối soát thay vì xóa vào thùng rác 30 ngày.
              </div>
            ) : (
              <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">
                {t('finance.goalZeroHardDeleteHint')}
              </p>
            )}
            <input
              type="text"
              value={deleteReason}
              onChange={(e) => setDeleteReason(e.target.value)}
              placeholder="Lý do (tùy chọn, lưu vào nhật ký)"
              className="app-glass-input mt-3 w-full rounded-xl px-3.5 py-2 text-xs dark:text-white"
            />
            <div className="mt-4 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeletingGoal(null)}
                className="rounded-xl border border-slate-900/10 px-3.5 py-2 text-xs font-semibold text-slate-600 dark:border-white/12 dark:text-slate-300"
              >
                {t('common.cancel')}
              </button>
              <button
                type="button"
                disabled={deletingBusy}
                onClick={handleConfirmSoftDeleteGoal}
                className="cursor-pointer rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
              >
                {deletingGoal.currentAmount > 0
                  ? t('finance.stillDeleteGoal')
                  : t('trash.permanentDelete')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Contributions History & Add Modal (All Family Members) */}
      {contribGoal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
          onClick={() => setContribGoal(null)}
        >
          <div
            className="app-glass-popover max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-3xl p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  {contribGoal.name} · Lịch sử đóng góp
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Mọi thành viên đều xem được minh bạch tổng đóng góp và từng lần góp.
                </p>
              </div>
              <div className="flex items-center gap-2">
                {canContribute &&
                  contribGoal.status !== 'CANCELLED' &&
                  contribGoal.status !== 'ARCHIVED' && (
                    <button
                      type="button"
                      onClick={() => {
                        setNewContribAmount('');
                        setNewContribNote('');
                        setNewContribDate(new Date().toISOString().slice(0, 10));
                        setShowAddContribModal(true);
                      }}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-700"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Đóng góp
                    </button>
                  )}
                <button
                  type="button"
                  onClick={() => setContribGoal(null)}
                  className="rounded-xl p-1 text-slate-400 hover:bg-slate-900/5 dark:hover:bg-white/10"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Member Totals */}
            {contribData && contribData.memberTotals.length > 0 && (
              <div className="mt-4">
                <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
                  <Users className="h-3.5 w-3.5 text-indigo-500" />
                  Tổng đóng góp theo thành viên
                </p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {contribData.memberTotals.map((m) => (
                    <div
                      key={m.userId}
                      className="flex items-center justify-between rounded-2xl border border-slate-900/[0.06] bg-white/60 px-3.5 py-2.5 text-xs dark:border-white/[0.08] dark:bg-white/[0.04]"
                    >
                      <div>
                        <p className="font-semibold text-slate-900 dark:text-white">{m.fullName}</p>
                        <p className="text-[11px] text-slate-500">{m.count} lần góp</p>
                      </div>
                      <span className="font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                        {formatMoney(m.totalAmount)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Contribution Filter & Sort + List */}
            <div className="mt-4">
              {contribData && contribData.items.length > 0 && (
                <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <GlassSelect
                    value={contribMemberFilter}
                    onChange={(v) => {
                      setContribMemberFilter(v);
                      setContribPage(0);
                    }}
                    size="sm"
                    className="w-full sm:w-48"
                    options={[
                      { value: '', label: t('finance.allContributors') },
                      ...contribData.memberTotals.map((m) => ({
                        value: String(m.userId),
                        label: `${m.fullName} (${m.count})`,
                      })),
                    ]}
                  />
                  <div className="flex items-center gap-1.5">
                    <ArrowUpDown className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <GlassSelect
                      value={contribSort}
                      onChange={(v) => {
                        setContribSort(v as ContribSort);
                        setContribPage(0);
                      }}
                      size="sm"
                      align="right"
                      className="w-full sm:w-44"
                      options={[
                        { value: 'DATE_DESC', label: t('finance.sortContribNewest') },
                        { value: 'DATE_ASC', label: t('finance.sortContribOldest') },
                        { value: 'AMOUNT_DESC', label: t('finance.sortContribAmountDesc') },
                        { value: 'AMOUNT_ASC', label: t('finance.sortContribAmountAsc') },
                      ]}
                    />
                  </div>
                </div>
              )}
              {contribLoading ? (
                <p className="py-6 text-center text-xs text-slate-500">{t('common.loading')}</p>
              ) : !contribData || filteredContribs.length === 0 ? (
                <p className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
                  {t('finance.noContributions')}
                </p>
              ) : (
                <>
                <div className="divide-y divide-slate-900/[0.06] dark:divide-white/[0.07]">
                  {pagedContribs.map((c) => (
                    <div
                      key={c.id}
                      className="flex flex-wrap items-center justify-between gap-2 py-3 text-xs"
                    >
                      <div>
                        <p className="font-semibold text-slate-900 dark:text-white">
                          {c.fullName}{' '}
                          <span className="font-normal text-slate-400">· {c.contributedAt}</span>
                        </p>
                        {c.note && (
                          <p className="mt-0.5 text-slate-500 dark:text-slate-400">{c.note}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                          +{formatMoney(c.amount)}
                        </span>
                        {c.canEdit && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingContrib(c);
                                setEditContribAmount(String(c.amount));
                                setEditContribDate(c.contributedAt);
                                setEditContribNote(c.note || '');
                                setEditContribReason('');
                              }}
                              className="cursor-pointer rounded-lg p-1 text-slate-400 hover:bg-slate-900/5 hover:text-indigo-600"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteContrib(c)}
                              className="cursor-pointer rounded-lg p-1 text-slate-400 hover:bg-rose-500/10 hover:text-rose-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
                <PaginationBar
                  page={safeContribPage}
                  totalPages={totalContribPages}
                  totalItems={filteredContribs.length}
                  onPageChange={setContribPage}
                />
                </>
              )}
            </div>

            {/* Trashed Contributions (OWNER / ADMIN, 30 days) */}
            {canManage && contribData && contribData.trashedItems.length > 0 && (
              <div className="mt-4 border-t border-slate-900/[0.08] pt-3 dark:border-white/[0.08]">
                <p className="mb-2 text-xs font-semibold text-slate-500">
                  Khoản đóng góp đã xóa (Thùng rác 30 ngày)
                </p>
                <div className="space-y-2">
                  {contribData.trashedItems.map((tc) => (
                    <div
                      key={tc.id}
                      className="flex items-center justify-between rounded-xl bg-slate-900/[0.03] px-3 py-2 text-xs dark:bg-white/[0.04]"
                    >
                      <span className="text-slate-600 dark:text-slate-300">
                        {tc.fullName} · {formatMoney(tc.amount)} · {tc.contributedAt}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRestoreContrib(tc.id)}
                        className="inline-flex cursor-pointer items-center gap-1 font-semibold text-emerald-600 hover:underline dark:text-emerald-400"
                      >
                        <RotateCcw className="h-3 w-3" />
                        Khôi phục
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Dedicated Add Contribution Modal */}
      {contribGoal && showAddContribModal && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-sm"
          onClick={() => setShowAddContribModal(false)}
        >
          <div
            className="app-glass-popover w-full max-w-md rounded-3xl p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
                <Coins className="h-4.5 w-4.5 text-indigo-500" />
                Thêm khoản đóng góp
              </h2>
              <button
                type="button"
                onClick={() => setShowAddContribModal(false)}
                className="rounded-xl p-1 text-slate-400 hover:bg-slate-900/5 dark:hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{contribGoal.name}</p>
            <form onSubmit={handleAddContribution} className="mt-4 space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Số tiền đóng góp
                </label>
                <CurrencyInput
                  required
                  placeholder="Nhập số tiền..."
                  value={newContribAmount}
                  onChange={setNewContribAmount}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Ngày đóng góp
                </label>
                <GlassDatePicker
                  value={newContribDate}
                  onChange={setNewContribDate}
                  allowClear={false}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Ghi chú (tùy chọn)
                </label>
                <input
                  type="text"
                  placeholder="Ví dụ: Góp tháng 12..."
                  value={newContribNote}
                  onChange={(e) => setNewContribNote(e.target.value)}
                  className="app-glass-input w-full rounded-xl px-3.5 py-2.5 text-sm dark:text-white"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddContribModal(false)}
                  className="rounded-xl border border-slate-900/10 px-4 py-2 text-sm text-slate-600 dark:border-white/12 dark:text-slate-300"
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={addingContrib}
                  className="cursor-pointer rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                >
                  Ghi nhận
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Dedicated Edit Contribution Modal */}
      {contribGoal && editingContrib && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-sm"
          onClick={() => setEditingContrib(null)}
        >
          <div
            className="app-glass-popover w-full max-w-md rounded-3xl p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Sửa khoản đóng góp
              </h2>
              <button
                type="button"
                onClick={() => setEditingContrib(null)}
                className="rounded-xl p-1 text-slate-400 hover:bg-slate-900/5 dark:hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {editingContrib.fullName} · {contribGoal.name}
            </p>
            <form onSubmit={handleSaveEditContrib} className="mt-4 space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Số tiền đóng góp
                </label>
                <CurrencyInput
                  required
                  value={editContribAmount}
                  onChange={setEditContribAmount}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Ngày đóng góp
                </label>
                <GlassDatePicker
                  value={editContribDate}
                  onChange={setEditContribDate}
                  allowClear={false}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Ghi chú
                </label>
                <input
                  type="text"
                  placeholder="Ghi chú"
                  value={editContribNote}
                  onChange={(e) => setEditContribNote(e.target.value)}
                  className="app-glass-input w-full rounded-xl px-3.5 py-2.5 text-sm dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Lý do chỉnh sửa (ghi nhật ký)
                </label>
                <input
                  type="text"
                  placeholder="Ví dụ: Nhập nhầm số tiền..."
                  value={editContribReason}
                  onChange={(e) => setEditContribReason(e.target.value)}
                  className="app-glass-input w-full rounded-xl px-3.5 py-2.5 text-sm dark:text-white"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingContrib(null)}
                  className="rounded-xl border border-slate-900/10 px-4 py-2 text-sm text-slate-600 dark:border-white/12 dark:text-slate-300"
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="submit"
                  className="cursor-pointer rounded-xl bg-amber-600 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-700"
                >
                  Lưu sửa
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      <ConfirmModal
        open={permDeleteGoal !== null}
        tone="danger"
        loading={permDeleteBusy}
        title={t('trash.permanentDeleteTitle')}
        description={t('trash.permanentDeleteConfirm', {
          item: permDeleteGoal
            ? `${permDeleteGoal.name} (${formatMoney(permDeleteGoal.currentAmount)} / ${formatMoney(permDeleteGoal.targetAmount)})`
            : '',
        })}
        confirmLabel={t('trash.permanentDelete')}
        onConfirm={() => void handlePermanentDeleteGoal()}
        onCancel={() => setPermDeleteGoal(null)}
      />
    </div>
  );
};
