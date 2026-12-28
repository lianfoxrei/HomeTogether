import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ArrowDownLeft,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  ImagePlus,
  Pencil,
  Plus,
  Receipt,
  Search,
  Tags,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import { useActiveFamily } from '../../context/ActiveFamilyContext';
import {
  financeApi,
  type FinanceCategory,
  type FinanceSummary,
  type FinanceTransactionItem,
} from '../../services/familyLifeApi';
import { useToast } from '../../components/ToastProvider';
import { ConfirmModal } from '../../components/ConfirmModal';
import { GlassSelect } from '../../components/GlassSelect';
import { GlassDatePicker } from '../../components/GlassDatePicker';
import { CurrencyInput } from '../../components/CurrencyInput';
import { CategoryIcon } from '../../components/CategoryIcon';
import { ActivityLogButton } from '../../components/ActivityLogButton';
import { AnimatedNumber } from '../../components/AnimatedNumber';
import { familyApi, type FamilyMemberItem } from '../../services/authApi';

const PAGE_SIZE = 10;

type DatePreset = 'ALL' | 'THIS_WEEK' | 'LAST_WEEK' | 'THIS_MONTH' | 'LAST_MONTH' | 'LAST_3_MONTHS' | 'CUSTOM';

function fmtIso(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function resolveDateRange(preset: DatePreset, customFrom: string, customTo: string): { from?: string; to?: string } {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (preset === 'ALL') return {};
  if (preset === 'CUSTOM') return { from: customFrom || undefined, to: customTo || undefined };
  if (preset === 'THIS_WEEK') {
    const offset = (today.getDay() + 6) % 7; // Monday = 0
    const mon = new Date(today);
    mon.setDate(today.getDate() - offset);
    return { from: fmtIso(mon), to: fmtIso(today) };
  }
  if (preset === 'LAST_WEEK') {
    const offset = (today.getDay() + 6) % 7;
    const thisMon = new Date(today);
    thisMon.setDate(today.getDate() - offset);
    const lastMon = new Date(thisMon);
    lastMon.setDate(thisMon.getDate() - 7);
    const lastSun = new Date(thisMon);
    lastSun.setDate(thisMon.getDate() - 1);
    return { from: fmtIso(lastMon), to: fmtIso(lastSun) };
  }
  if (preset === 'THIS_MONTH') {
    return {
      from: fmtIso(new Date(today.getFullYear(), today.getMonth(), 1)),
      to: fmtIso(new Date(today.getFullYear(), today.getMonth() + 1, 0)),
    };
  }
  if (preset === 'LAST_MONTH') {
    return {
      from: fmtIso(new Date(today.getFullYear(), today.getMonth() - 1, 1)),
      to: fmtIso(new Date(today.getFullYear(), today.getMonth(), 0)),
    };
  }
  // LAST_3_MONTHS
  return {
    from: fmtIso(new Date(today.getFullYear(), today.getMonth() - 2, 1)),
    to: fmtIso(today),
  };
}

export const FinancePage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const toast = useToast();
  const { activeFamily, activeFamilyId: familyId } = useActiveFamily();

  const [summary, setSummary] = useState<FinanceSummary | null>(null);
  const [categories, setCategories] = useState<FinanceCategory[]>([]);
  const [archivedCategories, setArchivedCategories] = useState<FinanceCategory[]>([]);
  const [members, setMembers] = useState<FamilyMemberItem[]>([]);
  const [transactions, setTransactions] = useState<FinanceTransactionItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters & Pagination
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [memberFilter, setMemberFilter] = useState('');
  const [datePreset, setDatePreset] = useState<DatePreset>('ALL');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);

  // Edit transaction modal
  const [editingTx, setEditingTx] = useState<FinanceTransactionItem | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editAmount, setEditAmount] = useState('');
  const [editDate, setEditDate] = useState('');
  const [editCatId, setEditCatId] = useState('');
  const [updatingTx, setUpdatingTx] = useState(false);

  // Create transaction modal
  const [showTxModal, setShowTxModal] = useState(false);
  const [txType, setTxType] = useState<'EXPENSE' | 'INCOME'>('EXPENSE');
  const [txCatId, setTxCatId] = useState('');
  const [txTitle, setTxTitle] = useState('');
  const [txAmount, setTxAmount] = useState('');
  const [txDate, setTxDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [txReceiptFile, setTxReceiptFile] = useState<File | null>(null);
  const [txReceiptPreview, setTxReceiptPreview] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Receipt lightbox & quick upload on existing row
  const [viewingReceiptUrl, setViewingReceiptUrl] = useState<string | null>(null);
  const [uploadingTxId, setUploadingTxId] = useState<number | null>(null);
  const rowFileInputRef = useRef<HTMLInputElement | null>(null);
  const pendingUploadTxIdRef = useRef<number | null>(null);

  // Delete confirmation
  const [deletingTx, setDeletingTx] = useState<FinanceTransactionItem | null>(null);

  const canWrite = Boolean(activeFamily && activeFamily.myRole !== 'VIEWER');

  // Debounce search input smoothly
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(0);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  // Reset page when switching family or filters
  useEffect(() => {
    setPage(0);
  }, [familyId, typeFilter, categoryFilter, memberFilter, datePreset, customFrom, customTo]);

  const loadMeta = useCallback(async () => {
    if (!familyId) return;
    try {
      const [sum, cats, archivedCats, famDetail] = await Promise.all([
        financeApi.getSummary(familyId),
        financeApi.listCategories(familyId),
        financeApi.listDeletedCategories(familyId).catch(() => [] as FinanceCategory[]),
        familyApi.getDetail(familyId),
      ]);
      setSummary(sum);
      setCategories(cats);
      setArchivedCategories(archivedCats);
      setMembers(famDetail.members);
    } catch (err) {
      toast.push('error', err instanceof Error ? err.message : t('family.actionError'));
    }
  }, [familyId, t, toast]);

  const loadTransactions = useCallback(async () => {
    if (!familyId) return;
    setLoading(true);
    try {
      const range = resolveDateRange(datePreset, customFrom, customTo);
      const txs = await financeApi.listTransactions(familyId, {
        type: typeFilter || undefined,
        categoryId: categoryFilter ? Number(categoryFilter) : undefined,
        createdBy: memberFilter ? Number(memberFilter) : undefined,
        from: range.from,
        to: range.to,
        q: debouncedSearch || undefined,
        page,
        size: PAGE_SIZE,
      });
      setTransactions(txs.items);
      setTotalPages(txs.totalPages);
      setTotalElements(txs.totalElements);
    } catch (err) {
      toast.push('error', err instanceof Error ? err.message : t('family.actionError'));
    } finally {
      setLoading(false);
    }
  }, [familyId, typeFilter, categoryFilter, memberFilter, datePreset, customFrom, customTo, debouncedSearch, page, t, toast]);

  useEffect(() => {
    void loadMeta();
  }, [loadMeta]);

  useEffect(() => {
    void loadTransactions();
  }, [loadTransactions]);

  const filteredCats = categories.filter((c) => c.type === txType);
  useEffect(() => {
    if (filteredCats.length > 0 && !filteredCats.some((c) => String(c.id) === txCatId)) {
      setTxCatId(String(filteredCats[0].id));
    }
  }, [txType, categories, filteredCats, txCatId]);

  const formatMoney = (val: number) => {
    try {
      return new Intl.NumberFormat(i18n.language, { maximumFractionDigits: 0 }).format(val) + ' ₫';
    } catch {
      return `${val} ₫`;
    }
  };

  const handleReceiptSelect = (file: File | null) => {
    if (txReceiptPreview) URL.revokeObjectURL(txReceiptPreview);
    setTxReceiptFile(file);
    setTxReceiptPreview(file ? URL.createObjectURL(file) : null);
  };

  const handleCreateTx = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!familyId || !txCatId) return;
    setSaving(true);
    try {
      const created = await financeApi.createTransaction(familyId, {
        categoryId: Number(txCatId),
        type: txType,
        amount: Number(txAmount),
        title: txTitle.trim(),
        transactionDate: txDate,
      });
      if (txReceiptFile) {
        await financeApi.uploadReceipt(familyId, created.id, txReceiptFile);
      }
      setShowTxModal(false);
      setTxTitle('');
      setTxAmount('');
      handleReceiptSelect(null);
      await Promise.all([loadMeta(), loadTransactions()]);
      toast.push('success', t('finance.txCreated'));
      window.dispatchEvent(new Event('ht:notifications-refresh'));
    } catch (err) {
      toast.push('error', err instanceof Error ? err.message : t('family.actionError'));
    } finally {
      setSaving(false);
    }
  };

  const openEditTxModal = (tx: FinanceTransactionItem) => {
    setEditingTx(tx);
    setEditTitle(tx.title);
    setEditAmount(String(Math.round(tx.amount)));
    setEditDate(tx.transactionDate);
    setEditCatId(String(tx.categoryId));
  };

  const handleUpdateTx = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!familyId || !editingTx) return;
    setUpdatingTx(true);
    try {
      await financeApi.updateTransaction(familyId, editingTx.id, {
        title: editTitle.trim(),
        amount: Number(editAmount),
        transactionDate: editDate,
        categoryId: editCatId ? Number(editCatId) : undefined,
      });
      setEditingTx(null);
      await Promise.all([loadMeta(), loadTransactions()]);
      toast.push('success', t('finance.txUpdated', 'Đã cập nhật giao dịch.'));
      window.dispatchEvent(new Event('ht:notifications-refresh'));
    } catch (err) {
      toast.push('error', err instanceof Error ? err.message : t('family.actionError'));
    } finally {
      setUpdatingTx(false);
    }
  };

  const handleRowReceiptChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const txId = pendingUploadTxIdRef.current;
    e.target.value = '';
    if (!file || !txId || !familyId) return;
    setUploadingTxId(txId);
    try {
      await financeApi.uploadReceipt(familyId, txId, file);
      await loadTransactions();
      toast.push('success', t('finance.receiptUploaded', 'Đã tải ảnh hóa đơn lên thành công.'));
    } catch (err) {
      toast.push('error', err instanceof Error ? err.message : t('family.actionError'));
    } finally {
      setUploadingTxId(null);
      pendingUploadTxIdRef.current = null;
    }
  };

  const categoryFilterOptions = [
    { value: '', label: t('finance.allCategories', 'Tất cả danh mục') },
    ...categories
      .filter((c) => !typeFilter || c.type === typeFilter)
      .map((c) => ({ value: String(c.id), label: c.name })),
    ...archivedCategories
      .filter((c) => !typeFilter || c.type === typeFilter)
      .map((c) => ({
        value: String(c.id),
        label: `${c.name} (${t('trash.categoryArchivedTag')})`,
      })),
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Hidden input for quick receipt upload per row */}
      <input
        ref={rowFileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        className="hidden"
        onChange={handleRowReceiptChange}
      />

      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {t('finance.tabTransactions')}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {t('finance.subtitle')}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/app/finance/categories"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-900/10 bg-white/75 px-3.5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-white dark:border-white/12 dark:bg-white/[0.06] dark:text-slate-200 dark:hover:bg-white/12"
          >
            <Tags className="h-4 w-4" />
            {t('appNav.financeCategories')}
          </Link>
          <ActivityLogButton
            filterPrefixes={['FINANCE_TRANSACTION']}
            trashScope="transactions"
            onRestored={() => void Promise.all([loadMeta(), loadTransactions()])}
          />
          {canWrite && (
            <button
              type="button"
              onClick={() => setShowTxModal(true)}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-indigo-600/20 transition hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400"
            >
              <Plus className="h-4 w-4" />
              {t('finance.addTransaction')}
            </button>
          )}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="app-glass-card rounded-3xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {t('finance.totalIncome')}
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
              <ArrowDownLeft className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-2xl font-bold tabular-nums text-emerald-700 dark:text-emerald-300">
            <AnimatedNumber value={summary?.totalIncome ?? 0} formatter={formatMoney} />
          </p>
        </div>
        <div className="app-glass-card rounded-3xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {t('finance.totalExpense')}
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-rose-500/15 text-rose-600 dark:text-rose-400">
              <ArrowUpRight className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-2xl font-bold tabular-nums text-rose-700 dark:text-rose-300">
            <AnimatedNumber value={summary?.totalExpense ?? 0} formatter={formatMoney} />
          </p>
        </div>
        <div className="app-glass-card rounded-3xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {t('finance.netBalance')}
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-600 dark:text-indigo-400">
              <Wallet className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            <AnimatedNumber value={summary?.netBalance ?? 0} formatter={formatMoney} />
          </p>
        </div>
      </div>

      {/* Transactions Table + Search & Filters */}
      <section className="app-glass-card rounded-3xl p-6">
        <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={t('finance.searchPlaceholder', 'Tìm theo tên giao dịch hoặc danh mục...')}
              className="app-glass-input w-full rounded-xl py-2 pr-9 pl-10 text-xs text-slate-800 placeholder:text-slate-400 dark:text-slate-100"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput('')}
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full p-0.5 text-slate-400 hover:bg-slate-900/10 hover:text-slate-700 dark:hover:bg-white/10"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <GlassSelect
              value={typeFilter}
              onChange={(val) => {
                setTypeFilter(val);
                setCategoryFilter('');
              }}
              size="sm"
              align="right"
              className="w-36"
              options={[
                { value: '', label: t('finance.allTypes') },
                { value: 'INCOME', label: t('finance.income') },
                { value: 'EXPENSE', label: t('finance.expense') },
              ]}
            />
            <GlassSelect
              value={categoryFilter}
              onChange={setCategoryFilter}
              size="sm"
              align="right"
              className="w-44"
              options={categoryFilterOptions}
            />
            <GlassSelect
              value={memberFilter}
              onChange={setMemberFilter}
              size="sm"
              align="right"
              className="w-44"
              options={[
                { value: '', label: t('finance.allMembers', 'Tất cả thành viên') },
                ...members.map((m) => ({
                  value: String(m.userId),
                  label: m.fullName,
                })),
              ]}
            />
            <GlassSelect
              value={datePreset}
              onChange={(v) => setDatePreset(v as DatePreset)}
              size="sm"
              align="right"
              className="w-40"
              options={[
                { value: 'ALL', label: t('finance.periodAll', 'Tất cả thời gian') },
                { value: 'THIS_WEEK', label: t('finance.periodThisWeek', 'Tuần này') },
                { value: 'LAST_WEEK', label: t('finance.periodLastWeek', 'Tuần trước') },
                { value: 'THIS_MONTH', label: t('finance.periodThisMonth', 'Tháng này') },
                { value: 'LAST_MONTH', label: t('finance.periodLastMonth', 'Tháng trước') },
                { value: 'LAST_3_MONTHS', label: t('finance.periodLast3Months', '3 tháng gần đây') },
                { value: 'CUSTOM', label: t('finance.periodCustom', 'Tùy chọn...') },
              ]}
            />
          </div>
        </div>

        {datePreset === 'CUSTOM' && (
          <div className="mb-4 flex flex-wrap items-center gap-2.5 rounded-2xl border border-slate-900/[0.06] bg-white/50 p-3 dark:border-white/[0.08] dark:bg-white/[0.03]">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              {t('finance.fromTo', 'Khoảng thời gian')}:
            </span>
            <GlassDatePicker
              value={customFrom}
              onChange={setCustomFrom}
              placeholder="Từ ngày"
              className="w-44"
            />
            <span className="text-xs text-slate-400">→</span>
            <GlassDatePicker
              value={customTo}
              onChange={setCustomTo}
              placeholder="Đến ngày"
              className="w-44"
            />
          </div>
        )}

        {loading ? (
          <p className="py-10 text-center text-sm text-slate-500">{t('common.loading')}</p>
        ) : transactions.length === 0 ? (
          <p className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
            {t('finance.noTransactions')}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[660px] text-left text-xs">
              <thead>
                <tr className="border-b border-slate-900/[0.08] text-slate-500 dark:border-white/[0.08] dark:text-slate-400">
                  <th className="py-2.5 pr-3 font-medium">{t('finance.colDate')}</th>
                  <th className="py-2.5 pr-3 font-medium">{t('finance.colTitle')}</th>
                  <th className="py-2.5 pr-3 font-medium">{t('finance.colCategory')}</th>
                  <th className="py-2.5 pr-3 font-medium">{t('finance.colReceipt', 'Hóa đơn')}</th>
                  <th className="py-2.5 pr-3 font-medium">{t('finance.colBy')}</th>
                  <th className="py-2.5 pr-3 text-right font-medium">{t('finance.colAmount')}</th>
                  <th className="py-2.5 text-right font-medium" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-900/[0.05] dark:divide-white/[0.06]">
                {transactions.map((tx) => (
                  <tr key={tx.id} className="transition hover:bg-slate-900/[0.02] dark:hover:bg-white/[0.02]">
                    <td className="py-3 pr-3 whitespace-nowrap tabular-nums text-slate-600 dark:text-slate-300">
                      {tx.transactionDate}
                    </td>
                    <td className="py-3 pr-3 font-medium text-slate-900 dark:text-white">
                      {tx.title}
                    </td>
                    <td className="py-3 pr-3">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-900/[0.08] bg-white/60 px-2.5 py-0.5 text-[11px] font-medium text-slate-700 dark:border-white/10 dark:bg-white/[0.06] dark:text-slate-200">
                        <CategoryIcon icon={tx.categoryIcon} className="h-3.5 w-3.5 text-indigo-500 dark:text-indigo-300" />
                        {tx.categoryName}
                      </span>
                    </td>
                    <td className="py-3 pr-3">
                      {tx.receiptUrl ? (
                        <button
                          type="button"
                          onClick={() => setViewingReceiptUrl(tx.receiptUrl!)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-indigo-500/25 bg-indigo-500/10 px-2.5 py-1 text-[11px] font-semibold text-indigo-700 transition hover:bg-indigo-500/20 dark:text-indigo-300"
                        >
                          <Receipt className="h-3.5 w-3.5" />
                          {t('finance.viewReceipt', 'Xem ảnh')}
                        </button>
                      ) : tx.canEdit ? (
                        <button
                          type="button"
                          disabled={uploadingTxId === tx.id}
                          onClick={() => {
                            pendingUploadTxIdRef.current = tx.id;
                            rowFileInputRef.current?.click();
                          }}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-slate-900/10 bg-white/60 px-2.5 py-1 text-[11px] font-medium text-slate-600 transition hover:border-indigo-400/40 hover:text-indigo-600 disabled:opacity-50 dark:border-white/10 dark:bg-white/[0.05] dark:text-slate-300 dark:hover:text-indigo-300"
                        >
                          <ImagePlus className="h-3.5 w-3.5" />
                          {uploadingTxId === tx.id ? '...' : t('finance.attachReceipt', 'Thêm ảnh')}
                        </button>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="py-3 pr-3 text-slate-500 dark:text-slate-400">
                      {tx.createdByName}
                    </td>
                    <td
                      className={`py-3 pr-3 text-right font-semibold whitespace-nowrap tabular-nums ${
                        tx.type === 'INCOME'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {tx.type === 'INCOME' ? '+' : '-'}
                      {formatMoney(tx.amount)}
                    </td>
                    <td className="py-3 text-right whitespace-nowrap">
                      {tx.canEdit && (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditTxModal(tx)}
                            className="cursor-pointer rounded-xl p-1.5 text-slate-400 transition hover:bg-slate-900/5 hover:text-indigo-600 dark:hover:bg-white/10 dark:hover:text-indigo-300"
                            title={t('finance.editTx', 'Sửa giao dịch')}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingTx(tx)}
                            className="cursor-pointer rounded-xl p-1.5 text-slate-400 transition hover:bg-rose-500/10 hover:text-rose-600"
                            title={t('common.delete')}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Bar */}
        {totalElements > 0 && (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-900/[0.08] pt-4 text-xs dark:border-white/[0.08]">
            <p className="text-slate-500 tabular-nums dark:text-slate-400">
              {t('finance.paginationInfo', 'Trang {{page}} / {{totalPages}} · {{total}} giao dịch', {
                page: page + 1,
                totalPages: Math.max(1, totalPages),
                total: totalElements,
              })}
            </p>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={page === 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl border border-slate-900/10 bg-white/70 text-slate-700 transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-40 dark:border-white/12 dark:bg-white/[0.06] dark:text-slate-200"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              {Array.from({ length: Math.min(5, Math.max(1, totalPages)) }, (_, idx) => {
                const start = Math.max(0, Math.min(page - 2, totalPages - 5));
                const pageNum = start + idx;
                if (pageNum >= totalPages && totalPages > 0) return null;
                const active = pageNum === page;
                return (
                  <button
                    key={pageNum}
                    type="button"
                    onClick={() => setPage(pageNum)}
                    className={`flex h-8 min-w-[2rem] cursor-pointer items-center justify-center rounded-xl px-2 text-xs font-semibold tabular-nums transition ${
                      active
                        ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-600/20 dark:bg-indigo-500'
                        : 'border border-slate-900/10 bg-white/70 text-slate-700 hover:bg-white dark:border-white/12 dark:bg-white/[0.06] dark:text-slate-200'
                    }`}
                  >
                    {pageNum + 1}
                  </button>
                );
              })}
              <button
                type="button"
                disabled={page + 1 >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl border border-slate-900/10 bg-white/70 text-slate-700 transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-40 dark:border-white/12 dark:bg-white/[0.06] dark:text-slate-200"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Add Transaction Modal (with Receipt Upload) */}
      {showTxModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-sm"
          onClick={() => setShowTxModal(false)}
        >
          <div
            className="app-glass-popover w-full max-w-md rounded-3xl p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {t('finance.addTransaction')}
              </h2>
              <button
                type="button"
                onClick={() => setShowTxModal(false)}
                className="rounded-xl p-1 text-slate-400 hover:bg-slate-900/5 dark:hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreateTx} className="mt-4 space-y-3.5">
              <div className="grid grid-cols-2 gap-2">
                {(['EXPENSE', 'INCOME'] as const).map((tp) => (
                  <button
                    key={tp}
                    type="button"
                    onClick={() => setTxType(tp)}
                    className={`cursor-pointer rounded-xl py-2 text-xs font-semibold transition ${
                      txType === tp
                        ? tp === 'EXPENSE'
                          ? 'bg-rose-600 text-white shadow-sm'
                          : 'bg-emerald-600 text-white shadow-sm'
                        : 'border border-slate-900/10 text-slate-600 dark:border-white/12 dark:text-slate-300'
                    }`}
                  >
                    {tp === 'EXPENSE' ? t('finance.expense') : t('finance.income')}
                  </button>
                ))}
              </div>
              <input
                type="text"
                required
                placeholder={t('finance.colTitle')}
                value={txTitle}
                onChange={(e) => setTxTitle(e.target.value)}
                className="app-glass-input w-full rounded-xl px-3.5 py-2.5 text-sm dark:text-white"
              />
              <div className="grid grid-cols-2 gap-3">
                <CurrencyInput
                  required
                  placeholder={t('finance.colAmount')}
                  value={txAmount}
                  onChange={setTxAmount}
                />
                <GlassDatePicker value={txDate} onChange={setTxDate} allowClear={false} />
              </div>
              <GlassSelect
                value={txCatId}
                onChange={setTxCatId}
                options={filteredCats.map((c) => ({
                  value: String(c.id),
                  label: c.name,
                }))}
              />

              {/* Optional Receipt Image Upload */}
              <div>
                <label className="flex cursor-pointer items-center justify-between gap-2 rounded-2xl border border-dashed border-slate-900/15 bg-white/50 px-3.5 py-2.5 text-xs text-slate-600 transition hover:border-indigo-500/40 hover:text-indigo-700 dark:border-white/15 dark:bg-white/[0.04] dark:text-slate-300 dark:hover:text-indigo-300">
                  <span className="inline-flex items-center gap-2 truncate">
                    <ImagePlus className="h-4 w-4 shrink-0" />
                    <span className="truncate">
                      {txReceiptFile
                        ? txReceiptFile.name
                        : t('finance.uploadReceiptHint', 'Đính kèm ảnh hóa đơn (tùy chọn)')}
                    </span>
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    className="hidden"
                    onChange={(e) => handleReceiptSelect(e.target.files?.[0] ?? null)}
                  />
                  {txReceiptFile && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        handleReceiptSelect(null);
                      }}
                      className="rounded-full p-0.5 text-slate-400 hover:text-rose-500"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </label>
                {txReceiptPreview && (
                  <img
                    src={txReceiptPreview}
                    alt="Receipt preview"
                    className="mt-2 h-28 w-full rounded-2xl border border-slate-900/10 object-cover dark:border-white/10"
                  />
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowTxModal(false)}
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

      {/* Edit Transaction Modal */}
      {editingTx && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-sm"
          onClick={() => setEditingTx(null)}
        >
          <div
            className="app-glass-popover w-full max-w-md rounded-3xl p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {t('finance.editTx', 'Sửa giao dịch')}
              </h2>
              <button
                type="button"
                onClick={() => setEditingTx(null)}
                className="rounded-xl p-1 text-slate-400 hover:bg-slate-900/5 dark:hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleUpdateTx} className="mt-4 space-y-3.5">
              <input
                type="text"
                required
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                placeholder={t('finance.colTitle')}
                className="app-glass-input w-full rounded-xl px-3.5 py-2.5 text-sm dark:text-white"
              />
              <div className="grid grid-cols-2 gap-3">
                <CurrencyInput
                  required
                  value={editAmount}
                  onChange={setEditAmount}
                  placeholder={t('finance.colAmount')}
                />
                <GlassDatePicker value={editDate} onChange={setEditDate} allowClear={false} />
              </div>
              <GlassSelect
                value={editCatId}
                onChange={setEditCatId}
                options={categories
                  .filter((c) => c.type === editingTx.type)
                  .map((c) => ({ value: String(c.id), label: c.name }))}
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingTx(null)}
                  className="rounded-xl border border-slate-900/10 px-4 py-2 text-sm text-slate-600 dark:border-white/12 dark:text-slate-300"
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={updatingTx}
                  className="cursor-pointer rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                >
                  {t('profile.save')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Receipt Lightbox Modal */}
      {viewingReceiptUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-md"
          onClick={() => setViewingReceiptUrl(null)}
        >
          <div
            className="app-glass-popover relative max-h-[88vh] max-w-2xl overflow-hidden rounded-3xl p-3"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setViewingReceiptUrl(null)}
              className="absolute top-4 right-4 z-10 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-slate-950/60 text-white backdrop-blur-sm hover:bg-slate-950/80"
            >
              <X className="h-4 w-4" />
            </button>
            <img
              src={viewingReceiptUrl}
              alt="Receipt"
              className="max-h-[82vh] w-auto rounded-2xl object-contain"
            />
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deletingTx)}
        title={t('finance.deleteTxTitle')}
        description={t('finance.confirmDeleteTx', { title: deletingTx?.title ?? '' })}
        confirmLabel={t('common.delete')}
        tone="danger"
        onConfirm={async () => {
          if (!familyId || !deletingTx) return;
          try {
            await financeApi.deleteTransaction(familyId, deletingTx.id);
            setDeletingTx(null);
            await Promise.all([loadMeta(), loadTransactions()]);
            toast.push('success', t('finance.txDeleted'));
          } catch (err) {
            toast.push('error', err instanceof Error ? err.message : t('family.actionError'));
          }
        }}
        onCancel={() => setDeletingTx(null)}
      />
    </div>
  );
};
