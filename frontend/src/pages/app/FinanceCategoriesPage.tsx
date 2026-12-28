import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ArrowDownLeft,
  ArrowLeft,
  ArrowUpRight,
  Lock,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { useActiveFamily } from '../../context/ActiveFamilyContext';
import { financeApi, type FinanceCategory } from '../../services/familyLifeApi';
import { localizeApiMessage } from '../../utils/localizeApiMessage';
import { useToast } from '../../components/ToastProvider';
import { ConfirmModal } from '../../components/ConfirmModal';
import { CATEGORY_ICON_OPTIONS, CategoryIcon } from '../../components/CategoryIcon';
import { ActivityLogButton } from '../../components/ActivityLogButton';
import { PaginationBar } from '../../components/PaginationBar';

const CAT_PAGE_SIZE = 15;

export const FinanceCategoriesPage: React.FC = () => {
  const { t } = useTranslation();
  const toast = useToast();
  const { activeFamily, activeFamilyId } = useActiveFamily();

  const [categories, setCategories] = useState<FinanceCategory[]>([]);
  const [expensePage, setExpensePage] = useState(0);
  const [incomePage, setIncomePage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [deletingCat, setDeletingCat] = useState<FinanceCategory | null>(null);
  const [deletingBusy, setDeletingBusy] = useState(false);

  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<FinanceCategory | null>(null);
  const [name, setName] = useState('');
  const [icon, setIcon] = useState('utensils');
  const [type, setType] = useState<'EXPENSE' | 'INCOME'>('EXPENSE');
  const [saving, setSaving] = useState(false);

  const canManage = Boolean(
    activeFamily && (activeFamily.myRole === 'OWNER' || activeFamily.myIsAdmin)
  );

  const load = useCallback(async () => {
    if (!activeFamilyId) return;
    setLoading(true);
    try {
      const list = await financeApi.listCategories(activeFamilyId);
      setCategories(list);
    } catch (err) {
      toast.push(
        'error',
        localizeApiMessage(err instanceof Error ? err.message : '') || t('family.actionError')
      );
    } finally {
      setLoading(false);
    }
  }, [activeFamilyId, t, toast]);

  useEffect(() => {
    setExpensePage(0);
    setIncomePage(0);
    void load();
  }, [load]);

  const openCreate = (defaultType: 'EXPENSE' | 'INCOME') => {
    setEditing(null);
    setName('');
    setIcon(defaultType === 'INCOME' ? 'briefcase' : 'utensils');
    setType(defaultType);
    setShowModal(true);
  };

  const openEdit = (cat: FinanceCategory) => {
    setEditing(cat);
    setName(cat.name);
    setIcon(cat.icon || 'tags');
    setType(cat.type === 'INCOME' ? 'INCOME' : 'EXPENSE');
    setShowModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeFamilyId || !name.trim()) return;
    setSaving(true);
    try {
      if (editing) {
        await financeApi.updateCategory(activeFamilyId, editing.id, { name: name.trim(), icon });
        toast.push('success', t('finance.catUpdated'));
      } else {
        await financeApi.createCategory(activeFamilyId, { name: name.trim(), type, icon });
        toast.push('success', t('finance.catCreated'));
      }
      setShowModal(false);
      await load();
    } catch (err) {
      toast.push(
        'error',
        localizeApiMessage(err instanceof Error ? err.message : '') || t('family.actionError')
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (cat: FinanceCategory) => {
    setDeletingCat(cat);
  };

  const confirmDeleteCategory = async () => {
    if (!activeFamilyId || !deletingCat) return;
    setDeletingBusy(true);
    try {
      const res = await financeApi.deleteCategory(activeFamilyId, deletingCat.id);
      setDeletingCat(null);
      await load();
      if (res.message === 'HARD_DELETED') {
        toast.push('success', t('finance.catHardDeleted'));
      } else {
        toast.push('info', t('finance.catSoftDeleted'));
      }
    } catch (err) {
      toast.push(
        'error',
        localizeApiMessage(err instanceof Error ? err.message : '') || t('family.actionError')
      );
    } finally {
      setDeletingBusy(false);
    }
  };

  const expenseCats = categories.filter((c) => c.type === 'EXPENSE');
  const incomeCats = categories.filter((c) => c.type === 'INCOME');

  const renderGroup = (
    title: string,
    items: FinanceCategory[],
    groupType: 'EXPENSE' | 'INCOME',
    page: number,
    setPage: (p: number) => void
  ) => {
    const totalPages = Math.max(1, Math.ceil(items.length / CAT_PAGE_SIZE));
    const safePage = Math.min(page, totalPages - 1);
    const pagedItems = items.slice(safePage * CAT_PAGE_SIZE, (safePage + 1) * CAT_PAGE_SIZE);
    return (
    <section className="app-glass-card rounded-3xl p-6">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span
            className={`flex h-9 w-9 items-center justify-center rounded-xl ${
              groupType === 'INCOME'
                ? 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
                : 'bg-rose-500/12 text-rose-600 dark:text-rose-400'
            }`}
          >
            {groupType === 'INCOME' ? (
              <ArrowDownLeft className="h-4.5 w-4.5" />
            ) : (
              <ArrowUpRight className="h-4.5 w-4.5" />
            )}
          </span>
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">{title}</h2>
            <p className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
              {t('finance.catCount', { count: items.length })}
            </p>
          </div>
        </div>
        {canManage && (
          <button
            type="button"
            onClick={() => openCreate(groupType)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700"
          >
            <Plus className="h-3.5 w-3.5" />
            {t('finance.addCategory')}
          </button>
        )}
      </div>

      <div className="mt-4 divide-y divide-slate-900/[0.06] dark:divide-white/[0.08]">
        {loading ? (
          <p className="py-6 text-center text-xs text-slate-500">{t('common.loading')}</p>
        ) : items.length === 0 ? (
          <p className="py-6 text-center text-xs text-slate-500">{t('finance.noCategories')}</p>
        ) : (
          pagedItems.map((cat) => {
            const isSystem = cat.source === 'SYSTEM';
            return (
              <div
                key={cat.id}
                className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-0"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-600 dark:bg-indigo-400/15 dark:text-indigo-300">
                    <CategoryIcon icon={cat.icon} className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-sm font-medium text-slate-900 dark:text-white">{cat.name}</p>
                    <span
                      className={`inline-flex items-center gap-1 text-[11px] font-medium ${
                        isSystem
                          ? 'text-slate-400 dark:text-slate-500'
                          : 'text-indigo-600 dark:text-indigo-400'
                      }`}
                    >
                      {isSystem && <Lock className="h-2.5 w-2.5" />}
                      {isSystem ? t('finance.sourceSystem') : t('finance.sourceCustom')}
                    </span>
                  </div>
                </div>

                {canManage && !isSystem && (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEdit(cat)}
                      className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-900/5 hover:text-indigo-600 dark:hover:bg-white/10 dark:hover:text-indigo-300"
                      title={t('finance.editCategory')}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(cat)}
                      className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-500/10 hover:text-rose-600"
                      title={t('finance.deleteCategory')}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
      <PaginationBar
        page={safePage}
        totalPages={totalPages}
        totalItems={items.length}
        onPageChange={setPage}
      />
    </section>
    );
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <Link
        to="/app/finance"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-400"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        {t('finance.backToFinance')}
      </Link>

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {t('finance.categoriesTitle')}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {t('finance.categoriesSubtitle')}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <ActivityLogButton
            filterPrefixes={['FINANCE_CATEGORY']}
            trashScope="categories"
            onRestored={() => void load()}
          />
          {canManage && (
            <button
              type="button"
              onClick={() => openCreate('EXPENSE')}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" />
              {t('finance.addCategory')}
            </button>
          )}
        </div>
      </div>

      {!canManage && (
        <div className="app-glass-card rounded-2xl px-4 py-3 text-xs text-slate-600 dark:text-slate-400">
          {t('finance.catReadOnlyHint')}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {renderGroup(t('finance.expenseCategories'), expenseCats, 'EXPENSE', expensePage, setExpensePage)}
        {renderGroup(t('finance.incomeCategories'), incomeCats, 'INCOME', incomePage, setIncomePage)}
      </div>

      <ConfirmModal
        open={Boolean(deletingCat)}
        title={t('finance.deleteCatTitle')}
        description={t('finance.confirmDeleteCat', { name: deletingCat?.name ?? '' })}
        confirmLabel={t('common.delete')}
        loading={deletingBusy}
        onConfirm={confirmDeleteCategory}
        onCancel={() => setDeletingCat(null)}
      />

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
                {editing ? t('finance.editCategory') : t('finance.addCategory')}
              </h2>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-900/5"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-4 space-y-4">
              {!editing && (
                <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-900/[0.05] p-1 text-xs dark:bg-white/[0.06]">
                  {(['EXPENSE', 'INCOME'] as const).map((tp) => (
                    <button
                      key={tp}
                      type="button"
                      onClick={() => setType(tp)}
                      className={`rounded-lg py-2 font-semibold ${
                        type === tp
                          ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                          : 'text-slate-500'
                      }`}
                    >
                      {tp === 'EXPENSE' ? t('finance.expense') : t('finance.income')}
                    </button>
                  ))}
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  {t('finance.catNameLabel')}
                </label>
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t('finance.catNamePlaceholder')}
                  className="app-glass-input w-full rounded-xl px-3.5 py-2.5 text-sm dark:text-white"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  {t('finance.catIconLabel', 'Biểu tượng')}
                </label>
                <div className="grid grid-cols-6 gap-2">
                  {CATEGORY_ICON_OPTIONS.map(({ id, Icon }) => {
                    const selected = icon === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setIcon(id)}
                        className={`flex h-10 cursor-pointer items-center justify-center rounded-xl border transition ${
                          selected
                            ? 'border-indigo-500 bg-indigo-500/15 text-indigo-700 shadow-xs dark:border-indigo-400 dark:text-indigo-200'
                            : 'border-slate-900/10 bg-white/60 text-slate-600 hover:bg-white dark:border-white/12 dark:bg-white/[0.05] dark:text-slate-300'
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                      </button>
                    );
                  })}
                </div>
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
                  {saving ? t('profile.saving') : t('profile.save')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
