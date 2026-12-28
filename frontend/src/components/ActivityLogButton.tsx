import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AlertTriangle, Archive, Clock, History, RefreshCw, RotateCcw, Trash2, X } from 'lucide-react';
import { useActiveFamily } from '../context/ActiveFamilyContext';
import { familyApi } from '../services/authApi';
import {
  calendarApi,
  financeApi,
  taskApi,
  type FinanceCategory,
} from '../services/familyLifeApi';
import { auditApi, type AuditLogItem } from '../services/heritageApi';
import { localizeApiMessage } from '../utils/localizeApiMessage';
import { ConfirmModal } from './ConfirmModal';
import { GlassSelect } from './GlassSelect';
import { PaginationBar } from './PaginationBar';
import { useToast } from './ToastProvider';

const HISTORY_PAGE_SIZE = 15;

export type TrashScope = 'transactions' | 'tasks' | 'budgets' | 'categories' | 'events';

interface ActivityLogButtonProps {
  /** Action prefixes relevant to the current page, e.g. ['FINANCE_TRANSACTION'] */
  filterPrefixes?: string[];
  /** Optional trash/archive scope to show restorable deleted items (30-day window). Omit for history-only. */
  trashScope?: TrashScope;
  /** Callback invoked after an item is restored or permanently deleted so the parent page refreshes immediately */
  onRestored?: () => void;
}

interface RestorableItem {
  id: number;
  title: string;
  subtitle: string;
  deletedAt: string | null;
  canRestore: boolean;
  canPermanentDelete: boolean;
  confirmSummary: string;
  txType?: 'INCOME' | 'EXPENSE' | string;
  categoryMissing?: boolean;
  categoryArchived?: boolean;
}

const RETENTION_DAYS = 30;

function formatMoney(val: number, lang: string): string {
  try {
    return new Intl.NumberFormat(lang, { maximumFractionDigits: 0 }).format(val) + ' ₫';
  } catch {
    return `${val} ₫`;
  }
}

function describeAction(action: string, lang: string): { text: string; tone: string } {
  const code = (action || '').toUpperCase();
  const l = lang?.startsWith('en') ? 'en' : lang?.startsWith('ja') ? 'ja' : lang?.startsWith('zh') ? 'zh' : 'vi';

  const map: Record<string, { vi: string; en: string; ja: string; zh: string; tone: string }> = {
    FINANCE_TRANSACTION_CREATED: {
      vi: 'Ghi nhận một khoản thu chi mới',
      en: 'Recorded a new income or expense',
      ja: '新しい収支を記録しました',
      zh: '记录了一笔新收支',
      tone: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
    },
    FINANCE_TRANSACTION_UPDATED: {
      vi: 'Chỉnh sửa thông tin hoặc hóa đơn giao dịch',
      en: 'Updated a transaction or receipt',
      ja: '取引または領収書を更新しました',
      zh: '修改了交易或凭证',
      tone: 'bg-sky-500/15 text-sky-700 dark:text-sky-300',
    },
    FINANCE_TRANSACTION_DELETED: {
      vi: 'Chuyển một giao dịch vào mục đã xóa',
      en: 'Moved a finance transaction to trash',
      ja: '取引をゴミ箱へ移動しました',
      zh: '将一笔交易移入已删除',
      tone: 'bg-rose-500/15 text-rose-700 dark:text-rose-300',
    },
    FINANCE_TRANSACTION_RESTORED: {
      vi: 'Khôi phục một giao dịch thu chi',
      en: 'Restored a deleted transaction',
      ja: '削除された取引を復元しました',
      zh: '恢复了一笔已删除的交易',
      tone: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
    },
    FINANCE_TRANSACTION_PERMANENTLY_DELETED: {
      vi: 'Xóa vĩnh viễn một giao dịch thu chi',
      en: 'Permanently deleted a transaction',
      ja: '取引を完全に削除しました',
      zh: '永久删除了一笔交易',
      tone: 'bg-rose-600/20 text-rose-800 dark:text-rose-300',
    },
    FINANCE_BUDGET_CREATED: {
      vi: 'Thiết lập hạn mức ngân sách mới',
      en: 'Created a new family budget',
      ja: '新しい予算を作成しました',
      zh: '创建了新预算',
      tone: 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300',
    },
    FINANCE_BUDGET_UPDATED: {
      vi: 'Cập nhật hạn mức hoặc thời gian ngân sách',
      en: 'Updated budget limit or period',
      ja: '予算の上限または期間を更新しました',
      zh: '更新了预算限额或周期',
      tone: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
    },
    FINANCE_BUDGET_DELETED: {
      vi: 'Chuyển một ngân sách vào mục lưu trữ',
      en: 'Archived a budget',
      ja: '予算をアーカイブしました',
      zh: '归档了一项预算',
      tone: 'bg-rose-500/15 text-rose-700 dark:text-rose-300',
    },
    FINANCE_BUDGET_RESTORED: {
      vi: 'Khôi phục một ngân sách từ mục lưu trữ',
      en: 'Restored an archived budget',
      ja: 'アーカイブから予算を復元しました',
      zh: '从归档中恢复了一项预算',
      tone: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
    },
    FINANCE_BUDGET_PERMANENTLY_DELETED: {
      vi: 'Xóa vĩnh viễn một ngân sách',
      en: 'Permanently deleted a budget',
      ja: '予算を完全に削除しました',
      zh: '永久删除了一项预算',
      tone: 'bg-rose-600/20 text-rose-800 dark:text-rose-300',
    },
    FINANCE_CATEGORY_CREATED: {
      vi: 'Thêm danh mục chi tiêu mới',
      en: 'Added a new spending category',
      ja: '新しいカテゴリーを追加しました',
      zh: '新增了消费分类',
      tone: 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300',
    },
    FINANCE_CATEGORY_UPDATED: {
      vi: 'Cập nhật danh mục chi tiêu',
      en: 'Updated a spending category',
      ja: 'カテゴリーを更新しました',
      zh: '更新了消费分类',
      tone: 'bg-sky-500/15 text-sky-700 dark:text-sky-300',
    },
    FINANCE_CATEGORY_DELETED: {
      vi: 'Xóa một danh mục chi tiêu',
      en: 'Removed a spending category',
      ja: 'カテゴリーを削除しました',
      zh: '删除了消费分类',
      tone: 'bg-rose-500/15 text-rose-700 dark:text-rose-300',
    },
    FINANCE_CATEGORY_SOFT_DELETED: {
      vi: 'Lưu trữ một danh mục đã có giao dịch',
      en: 'Archived a category with transactions',
      ja: '取引のあるカテゴリーをアーカイブしました',
      zh: '归档了已有交易的分类',
      tone: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
    },
    FINANCE_CATEGORY_HARD_DELETED: {
      vi: 'Xóa vĩnh viễn danh mục chưa có giao dịch',
      en: 'Permanently deleted an unused category',
      ja: '未使用のカテゴリーを完全に削除しました',
      zh: '永久删除了未使用的分类',
      tone: 'bg-rose-600/20 text-rose-800 dark:text-rose-300',
    },
    FINANCE_CATEGORY_PERMANENTLY_DELETED: {
      vi: 'Xóa vĩnh viễn một danh mục chi tiêu',
      en: 'Permanently deleted a category',
      ja: 'カテゴリーを完全に削除しました',
      zh: '永久删除了一个消费分类',
      tone: 'bg-rose-600/20 text-rose-800 dark:text-rose-300',
    },
    FINANCE_CATEGORY_RESTORED: {
      vi: 'Khôi phục một danh mục từ mục lưu trữ',
      en: 'Restored an archived category',
      ja: 'アーカイブからカテゴリーを復元しました',
      zh: '从归档中恢复了消费分类',
      tone: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
    },
    SAVINGS_GOAL_CREATED: {
      vi: 'Tạo mục tiêu tiết kiệm mới',
      en: 'Created a new savings goal',
      ja: '新しい貯蓄目標を作成しました',
      zh: '创建了新的储蓄目标',
      tone: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
    },
    SAVINGS_GOAL_UPDATED: {
      vi: 'Cập nhật mục tiêu tiết kiệm',
      en: 'Updated a savings goal',
      ja: '貯蓄目標を更新しました',
      zh: '更新了储蓄目标',
      tone: 'bg-sky-500/15 text-sky-700 dark:text-sky-300',
    },
    SAVINGS_GOAL_DELETED: {
      vi: 'Chuyển mục tiêu tiết kiệm vào mục lưu trữ',
      en: 'Archived a savings goal',
      ja: '貯蓄目標をアーカイブしました',
      zh: '归档了储蓄目标',
      tone: 'bg-rose-500/15 text-rose-700 dark:text-rose-300',
    },
    SAVINGS_GOAL_PERMANENTLY_DELETED: {
      vi: 'Xóa vĩnh viễn một mục tiêu tiết kiệm',
      en: 'Permanently deleted a savings goal',
      ja: '貯蓄目標を完全に削除しました',
      zh: '永久删除了储蓄目标',
      tone: 'bg-rose-600/20 text-rose-800 dark:text-rose-300',
    },
    SAVINGS_GOAL_RESTORED: {
      vi: 'Khôi phục mục tiêu tiết kiệm từ mục lưu trữ',
      en: 'Restored an archived savings goal',
      ja: 'アーカイブから貯蓄目標を復元しました',
      zh: '从归档中恢复了储蓄目标',
      tone: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
    },
    SAVINGS_CONTRIBUTION_CREATED: {
      vi: 'Thêm khoản đóng góp vào mục tiêu tiết kiệm',
      en: 'Added a savings contribution',
      ja: '貯蓄目標に積立を追加しました',
      zh: '新增了一笔储蓄贡献',
      tone: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
    },
    SAVINGS_CONTRIBUTION_UPDATED: {
      vi: 'Chỉnh sửa khoản đóng góp tiết kiệm',
      en: 'Edited a savings contribution',
      ja: '積立記録を編集しました',
      zh: '修改了储蓄贡献记录',
      tone: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
    },
    SAVINGS_CONTRIBUTION_DELETED: {
      vi: 'Xóa một khoản đóng góp tiết kiệm',
      en: 'Removed a savings contribution',
      ja: '積立記録を削除しました',
      zh: '删除了一笔储蓄贡献',
      tone: 'bg-rose-500/15 text-rose-700 dark:text-rose-300',
    },
    FAMILY_EVENT_CREATED: {
      vi: 'Thêm sự kiện mới vào lịch gia đình',
      en: 'Added a new family calendar event',
      ja: '家族カレンダーにイベントを追加しました',
      zh: '新增了家庭日程',
      tone: 'bg-sky-500/15 text-sky-700 dark:text-sky-300',
    },
    FAMILY_EVENT_UPDATED: {
      vi: 'Cập nhật sự kiện gia đình',
      en: 'Updated a family event',
      ja: '家族イベントを更新しました',
      zh: '更新了家庭日程',
      tone: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
    },
    FAMILY_EVENT_DELETED: {
      vi: 'Xóa sự kiện khỏi lịch gia đình',
      en: 'Removed a family event',
      ja: '家族イベントを削除しました',
      zh: '删除了家庭日程',
      tone: 'bg-rose-500/15 text-rose-700 dark:text-rose-300',
    },
    FAMILY_EVENT_RESTORED: {
      vi: 'Khôi phục sự kiện vào lịch gia đình',
      en: 'Restored a family calendar event',
      ja: '家族イベントを復元しました',
      zh: '恢复了家庭日程',
      tone: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
    },
    FAMILY_EVENT_PERMANENTLY_DELETED: {
      vi: 'Xóa vĩnh viễn một sự kiện gia đình',
      en: 'Permanently deleted a family event',
      ja: '家族イベントを完全に削除しました',
      zh: '永久删除了家庭日程',
      tone: 'bg-rose-600/20 text-rose-800 dark:text-rose-300',
    },
    FAMILY_TASK_CREATED: {
      vi: 'Tạo công việc mới cho gia đình',
      en: 'Created a new family task',
      ja: '新しい家族タスクを作成しました',
      zh: '新建了家庭任务',
      tone: 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300',
    },
    FAMILY_TASK_UPDATED: {
      vi: 'Cập nhật công việc gia đình',
      en: 'Updated a family task',
      ja: '家族タスクを更新しました',
      zh: '更新了家庭任务',
      tone: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
    },
    FAMILY_TASK_DELETED: {
      vi: 'Xóa một công việc gia đình',
      en: 'Deleted a family task',
      ja: '家族タスクを削除しました',
      zh: '删除了家庭任务',
      tone: 'bg-rose-500/15 text-rose-700 dark:text-rose-300',
    },
    FAMILY_TASK_RESTORED: {
      vi: 'Khôi phục một công việc gia đình',
      en: 'Restored a family task',
      ja: '家族タスクを復元しました',
      zh: '恢复了一项家庭任务',
      tone: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
    },
    FAMILY_TASK_PERMANENTLY_DELETED: {
      vi: 'Xóa vĩnh viễn một công việc gia đình',
      en: 'Permanently deleted a family task',
      ja: '家族タスクを完全に削除しました',
      zh: '永久删除了一项家庭任务',
      tone: 'bg-rose-600/20 text-rose-800 dark:text-rose-300',
    },
    MEMORY_CREATED: {
      vi: 'Đăng một kỷ niệm mới',
      en: 'Shared a new memory',
      ja: '新しい思い出を投稿しました',
      zh: '发布了一条新回忆',
      tone: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
    },
    MEMORY_UPDATED: {
      vi: 'Cập nhật nội dung kỷ niệm',
      en: 'Updated a memory',
      ja: '思い出を更新しました',
      zh: '更新了回忆内容',
      tone: 'bg-sky-500/15 text-sky-700 dark:text-sky-300',
    },
    MEMORY_DELETED: {
      vi: 'Xóa một kỷ niệm',
      en: 'Deleted a memory',
      ja: '思い出を削除しました',
      zh: '删除了一条回忆',
      tone: 'bg-rose-500/15 text-rose-700 dark:text-rose-300',
    },
    MEMORY_PRIVATE_CREATED: {
      vi: 'Tạo kỷ niệm riêng tư (Chỉ mình tôi)',
      en: 'Created a private memory (Only me)',
      ja: '非公開の思い出を作成しました（自分のみ）',
      zh: '创建了一条私密回忆（仅自己可见）',
      tone: 'bg-slate-500/15 text-slate-700 dark:text-slate-300',
    },
    MEMORY_PRIVATE_UPDATED: {
      vi: 'Cập nhật kỷ niệm riêng tư (Chỉ mình tôi)',
      en: 'Updated a private memory (Only me)',
      ja: '非公開の思い出を更新しました（自分のみ）',
      zh: '更新了一条私密回忆（仅自己可见）',
      tone: 'bg-slate-500/15 text-slate-700 dark:text-slate-300',
    },
    MEMORY_PRIVATE_DELETED: {
      vi: 'Xóa kỷ niệm riêng tư (Chỉ mình tôi)',
      en: 'Deleted a private memory (Only me)',
      ja: '非公開の思い出を削除しました（自分のみ）',
      zh: '删除了一条私密回忆（仅自己可见）',
      tone: 'bg-rose-500/15 text-rose-700 dark:text-rose-300',
    },
  };

  const found = map[code];
  if (found) return { text: found[l], tone: found.tone };
  const fallback = {
    vi: 'Cập nhật hoạt động trong gia đình',
    en: 'Updated family activity',
    ja: '家族のアクティビティを更新しました',
    zh: '更新了家庭动态',
  };
  return { text: fallback[l], tone: 'bg-slate-500/15 text-slate-600 dark:text-slate-300' };
}

function formatAuditReason(reason: string, t: (k: string) => string): string {
  return reason
    .replace(/\(\s*TODO\s*\)/gi, `(${t('tasks.todo')})`)
    .replace(/\(\s*IN_PROGRESS\s*\)/gi, `(${t('tasks.inProgress')})`)
    .replace(/\(\s*COMPLETED\s*\)/gi, `(${t('tasks.completed')})`)
    .replace(/\(\s*CANCELLED\s*\)/gi, `(${t('tasks.cancelled')})`);
}

function isWithinRetention(iso: string | null): boolean {
  if (!iso) return true;
  const ageMs = Date.now() - new Date(iso).getTime();
  return ageMs <= RETENTION_DAYS * 24 * 60 * 60 * 1000;
}

export const ActivityLogButton: React.FC<ActivityLogButtonProps> = ({
  filterPrefixes,
  trashScope,
  onRestored,
}) => {
  const { t, i18n } = useTranslation();
  const toast = useToast();
  const { activeFamily, activeFamilyId } = useActiveFamily();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<'all' | 'deleted'>('all');
  const [logPage, setLogPage] = useState(0);
  const [deletedPage, setDeletedPage] = useState(0);
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  const [deletedItems, setDeletedItems] = useState<RestorableItem[]>([]);
  const [memberNames, setMemberNames] = useState<Record<number, string>>({});
  const [activeCategories, setActiveCategories] = useState<FinanceCategory[]>([]);
  const [permDeleteTarget, setPermDeleteTarget] = useState<RestorableItem | null>(null);
  const [replaceTxTarget, setReplaceTxTarget] = useState<RestorableItem | null>(null);
  const [replacementCatId, setReplacementCatId] = useState<string>('');

  const canManage = Boolean(
    activeFamily && (activeFamily.myRole === 'OWNER' || activeFamily.myIsAdmin)
  );
  const isArchiveTab = trashScope === 'categories' || trashScope === 'budgets';

  const loadData = useCallback(async () => {
    if (!activeFamilyId) return;
    setLoading(true);
    try {
      const [res, detail] = await Promise.all([
        auditApi.listFamilyLogs(activeFamilyId, 0, 150),
        familyApi.getDetail(activeFamilyId).catch(() => null),
      ]);
      setLogs(res.items);
      if (detail?.members) {
        const map: Record<number, string> = {};
        detail.members.forEach((m) => {
          map[m.userId] = m.fullName;
        });
        setMemberNames(map);
      }

      if (trashScope === 'transactions') {
        const [trashed, cats] = await Promise.all([
          financeApi.listTrashedTransactions(activeFamilyId).catch(() => []),
          financeApi.listCategories(activeFamilyId).catch(() => []),
        ]);
        setActiveCategories(cats);
        setDeletedItems(
          trashed.map((tx) => {
            const amt = formatMoney(tx.amount, i18n.language);
            const catLabel = tx.categoryMissing
              ? t('trash.categoryDeletedLabel')
              : tx.categoryArchived
                ? `${tx.categoryName ?? ''} (${t('trash.categoryArchivedTag')})`
                : (tx.categoryName ?? '');
            return {
              id: tx.id,
              title: tx.title,
              subtitle: `${amt} · ${tx.transactionDate}${catLabel ? ` · ${catLabel}` : ''}`,
              deletedAt: tx.deletedAt,
              canRestore: tx.canRestore && isWithinRetention(tx.deletedAt),
              canPermanentDelete: tx.canPermanentDelete,
              confirmSummary: `${tx.title} — ${amt} (${tx.transactionDate})`,
              txType: tx.type,
              categoryMissing: tx.categoryMissing,
              categoryArchived: tx.categoryArchived,
            };
          })
        );
      } else if (trashScope === 'tasks') {
        const trashed = await taskApi.listTrashedTasks(activeFamilyId).catch(() => []);
        setDeletedItems(
          trashed.map((tt) => ({
            id: tt.id,
            title: tt.title,
            subtitle: tt.assignedToName ? tt.assignedToName : t('tasks.unassigned'),
            deletedAt: tt.deletedAt ?? null,
            canRestore: Boolean(tt.canEdit) && isWithinRetention(tt.deletedAt ?? null),
            canPermanentDelete: Boolean(tt.canEdit),
            confirmSummary: tt.title,
          }))
        );
      } else if (trashScope === 'budgets') {
        const trashed = canManage
          ? await financeApi.listTrashedBudgets(activeFamilyId).catch(() => [])
          : [];
        setDeletedItems(
          trashed.map((b) => ({
            id: b.id,
            title: b.name,
            subtitle: `${formatMoney(b.limitAmount, i18n.language)} · ${b.startDate} → ${b.endDate}`,
            deletedAt: null,
            canRestore: canManage,
            canPermanentDelete: canManage,
            confirmSummary: `${b.name} (${formatMoney(b.limitAmount, i18n.language)}, ${b.startDate} → ${b.endDate})`,
          }))
        );
      } else if (trashScope === 'categories') {
        const trashed = canManage
          ? await financeApi.listDeletedCategories(activeFamilyId).catch(() => [])
          : [];
        setDeletedItems(
          trashed.map((c) => ({
            id: c.id,
            title: c.name,
            subtitle: c.type === 'INCOME' ? t('finance.income') : t('finance.expense'),
            deletedAt: null,
            canRestore: canManage,
            canPermanentDelete: canManage,
            confirmSummary: `${c.name} (${c.type === 'INCOME' ? t('finance.income') : t('finance.expense')})`,
          }))
        );
      } else if (trashScope === 'events') {
        const trashed = await calendarApi.listTrashedEvents(activeFamilyId).catch(() => []);
        setDeletedItems(
          trashed.map((ev) => {
            const datePart = ev.startAt ? ev.startAt.slice(0, 10) : '';
            return {
              id: ev.id,
              title: ev.title,
              subtitle: datePart + (ev.location ? ` · ${ev.location}` : ''),
              deletedAt: null,
              canRestore: true,
              canPermanentDelete: true,
              confirmSummary: `${ev.title}${datePart ? ` (${datePart})` : ''}`,
            };
          })
        );
      } else {
        setDeletedItems([]);
      }
    } catch {
      setLogs([]);
    } finally {
      setLoading(false);
    }
  }, [activeFamilyId, canManage, i18n.language, t, trashScope]);

  useEffect(() => {
    if (open) {
      if (!trashScope) setTab('all');
      setLogPage(0);
      setDeletedPage(0);
      void loadData();
    }
  }, [open, loadData, trashScope]);

  const scopedLogs = useMemo(() => {
    if (!filterPrefixes || filterPrefixes.length === 0) return logs;
    return logs.filter((item) => {
      const act = (item.action || '').toUpperCase();
      return filterPrefixes.some((p) => act.startsWith(p));
    });
  }, [logs, filterPrefixes]);

  const handleRestore = async (item: RestorableItem, chosenCategoryId?: number) => {
    if (!activeFamilyId || !trashScope) return;
    if (trashScope === 'transactions' && item.categoryMissing && !chosenCategoryId) {
      const candidates = activeCategories.filter((c) => c.type === item.txType);
      setReplaceTxTarget(item);
      setReplacementCatId(candidates[0] ? String(candidates[0].id) : '');
      return;
    }
    setBusyId(item.id);
    try {
      if (trashScope === 'transactions') {
        await financeApi.restoreTransaction(activeFamilyId, item.id, chosenCategoryId);
      } else if (trashScope === 'tasks') {
        await taskApi.restoreTask(activeFamilyId, item.id);
      } else if (trashScope === 'budgets') {
        await financeApi.restoreBudget(activeFamilyId, item.id);
      } else if (trashScope === 'categories') {
        await financeApi.restoreCategory(activeFamilyId, item.id);
      } else if (trashScope === 'events') {
        await calendarApi.restoreEvent(activeFamilyId, item.id);
      }
      setReplaceTxTarget(null);
      toast.push('success', t('trash.restoredOk'));
      await loadData();
      onRestored?.();
    } catch (err) {
      const raw = err instanceof Error ? err.message : '';
      if (
        trashScope === 'transactions' &&
        !chosenCategoryId &&
        (raw.includes('no longer exists') || raw.includes('replacement category'))
      ) {
        const candidates = activeCategories.filter((c) => c.type === item.txType);
        setReplaceTxTarget(item);
        setReplacementCatId(candidates[0] ? String(candidates[0].id) : '');
      } else {
        toast.push('error', localizeApiMessage(raw) || t('family.actionError'));
      }
    } finally {
      setBusyId(null);
    }
  };

  const handlePermanentDelete = async () => {
    if (!activeFamilyId || !trashScope || !permDeleteTarget) return;
    setBusyId(permDeleteTarget.id);
    try {
      if (trashScope === 'transactions') {
        await financeApi.permanentDeleteTransaction(activeFamilyId, permDeleteTarget.id);
      } else if (trashScope === 'tasks') {
        await taskApi.permanentDeleteTask(activeFamilyId, permDeleteTarget.id);
      } else if (trashScope === 'budgets') {
        await financeApi.permanentDeleteBudget(activeFamilyId, permDeleteTarget.id);
      } else if (trashScope === 'categories') {
        await financeApi.permanentDeleteCategory(activeFamilyId, permDeleteTarget.id);
      } else if (trashScope === 'events') {
        await calendarApi.permanentDeleteEvent(activeFamilyId, permDeleteTarget.id);
      }
      toast.push('success', t('trash.permanentDeletedOk'));
      setPermDeleteTarget(null);
      await loadData();
      onRestored?.();
    } catch (err) {
      toast.push(
        'error',
        localizeApiMessage(err instanceof Error ? err.message : '') || t('family.actionError')
      );
    } finally {
      setBusyId(null);
    }
  };

  const formatTime = (iso: string) => {
    try {
      return new Intl.DateTimeFormat(i18n.language, {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(new Date(iso));
    } catch {
      return iso;
    }
  };

  if (!activeFamilyId) return null;

  const deletedCount = deletedItems.length;
  const totalLogPages = Math.max(1, Math.ceil(scopedLogs.length / HISTORY_PAGE_SIZE));
  const safeLogPage = Math.min(logPage, totalLogPages - 1);
  const pagedLogs = scopedLogs.slice(
    safeLogPage * HISTORY_PAGE_SIZE,
    (safeLogPage + 1) * HISTORY_PAGE_SIZE
  );
  const totalDeletedPages = Math.max(1, Math.ceil(deletedItems.length / HISTORY_PAGE_SIZE));
  const safeDeletedPage = Math.min(deletedPage, totalDeletedPages - 1);
  const pagedDeletedItems = deletedItems.slice(
    safeDeletedPage * HISTORY_PAGE_SIZE,
    (safeDeletedPage + 1) * HISTORY_PAGE_SIZE
  );
  const replacementCandidates = replaceTxTarget
    ? activeCategories.filter((c) => c.type === replaceTxTarget.txType)
    : [];

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-900/10 bg-white/75 px-3.5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-white dark:border-white/12 dark:bg-white/[0.06] dark:text-slate-200 dark:hover:bg-white/12"
      >
        <Clock className="h-4 w-4 text-slate-500 dark:text-slate-300" />
        <span>{t('audit.changeHistory')}</span>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-sm"
          onClick={() => setOpen(false)}
        >
          <div
            className="app-glass-popover flex max-h-[82vh] w-full max-w-lg flex-col rounded-3xl p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-700 dark:text-emerald-300">
                  <History className="h-4.5 w-4.5" />
                </span>
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    {t('audit.changeHistory')}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {t('audit.modalSubtitle')}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => void loadData()}
                  disabled={loading}
                  className="cursor-pointer rounded-xl p-1.5 text-slate-400 transition hover:bg-slate-900/5 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-white"
                  title={t('audit.refresh')}
                >
                  <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="cursor-pointer rounded-xl p-1.5 text-slate-400 transition hover:bg-slate-900/5 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Tabs: show Archive/Deleted tab only when trashScope is enabled */}
            {trashScope && (
              <div className="mt-4 grid grid-cols-2 gap-1.5 rounded-xl bg-slate-900/[0.05] p-1 dark:bg-white/[0.06]">
                <button
                  type="button"
                  onClick={() => setTab('all')}
                  className={`cursor-pointer rounded-lg py-1.5 text-xs font-semibold transition ${
                    tab === 'all'
                      ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {t('audit.tabAllActivity')}
                </button>
                <button
                  type="button"
                  onClick={() => setTab('deleted')}
                  className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold transition ${
                    tab === 'deleted'
                      ? isArchiveTab
                        ? 'bg-white text-amber-700 shadow-sm dark:bg-slate-800 dark:text-amber-300'
                        : 'bg-white text-rose-700 shadow-sm dark:bg-slate-800 dark:text-rose-300'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {isArchiveTab ? (
                    <Archive className="h-3.5 w-3.5" />
                  ) : (
                    <Trash2 className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {isArchiveTab ? t('audit.tabArchived') : t('audit.tabDeleted')}
                    {deletedCount > 0 ? ` (${deletedCount})` : ''}
                  </span>
                </button>
              </div>
            )}

            {tab === 'deleted' && trashScope && (
              <p className="mt-2.5 rounded-xl border border-amber-400/30 bg-amber-500/[0.07] px-3 py-2 text-[11px] text-amber-800 dark:text-amber-200">
                {t('trash.retention30DaysHint')}
              </p>
            )}

            <div className="mt-3.5 flex-1 overflow-y-auto pr-1">
              {loading ? (
                <p className="py-10 text-center text-sm text-slate-500">{t('common.loading')}</p>
              ) : tab === 'deleted' && trashScope ? (
                deletedItems.length === 0 ? (
                  <p className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
                    {isArchiveTab ? t('trash.archiveEmpty') : t('trash.empty')}
                  </p>
                ) : (
                  <>
                  <div className="space-y-2.5">
                    {pagedDeletedItems.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-3 rounded-2xl border border-slate-900/[0.06] bg-white/60 px-3.5 py-3 dark:border-white/[0.08] dark:bg-white/[0.04]"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                            {item.title}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                            {item.subtitle}
                            {item.deletedAt ? ` · ${formatTime(item.deletedAt)}` : ''}
                          </p>
                          {item.categoryMissing && (
                            <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-amber-700 dark:text-amber-300">
                              <AlertTriangle className="h-3 w-3 shrink-0" />
                              {t('trash.categoryMissingHint')}
                            </p>
                          )}
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                          {item.canRestore && (
                            <button
                              type="button"
                              disabled={busyId === item.id}
                              onClick={() => void handleRestore(item)}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                              {t('trash.restore')}
                            </button>
                          )}
                          {item.canPermanentDelete && (
                            <button
                              type="button"
                              disabled={busyId === item.id}
                              onClick={() => setPermDeleteTarget(item)}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-rose-500/25 bg-rose-500/10 px-2.5 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-500/20 disabled:opacity-50 dark:text-rose-300"
                              title={t('trash.permanentDelete')}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              <span className="hidden sm:inline">{t('trash.permanentDelete')}</span>
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                  <PaginationBar
                    page={safeDeletedPage}
                    totalPages={totalDeletedPages}
                    totalItems={deletedItems.length}
                    onPageChange={setDeletedPage}
                  />
                  </>
                )
              ) : scopedLogs.length === 0 ? (
                <p className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
                  {t('audit.empty')}
                </p>
              ) : (
                <>
                <div className="space-y-2.5">
                  {pagedLogs.map((log) => {
                    const desc = describeAction(log.action, i18n.language);
                    return (
                      <div
                        key={log.id}
                        className="rounded-2xl border border-slate-900/[0.06] bg-white/60 px-3.5 py-3 dark:border-white/[0.08] dark:bg-white/[0.04]"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span
                            className={`inline-flex rounded-lg px-2 py-0.5 text-xs font-semibold ${desc.tone}`}
                          >
                            {desc.text}
                          </span>
                          <span className="shrink-0 text-[11px] text-slate-400">
                            {formatTime(log.createdAt)}
                          </span>
                        </div>
                        <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400">
                          <span className="font-medium text-slate-800 dark:text-slate-200">
                            {(log.actorUserId != null && memberNames[log.actorUserId]) ||
                              t('audit.systemActor')}
                          </span>
                          {log.reason &&
                            !/^(INCOME|EXPENSE|POSTED|ACTIVE|SUCCESS|RECEIPT|EMAIL|USERNAME)$/i.test(
                              log.reason
                            ) && (
                              <span className="max-w-full truncate text-[11px] text-slate-600 dark:text-slate-300">
                                {formatAuditReason(log.reason, t)}
                              </span>
                            )}
                        </div>
                      </div>
                    );
                  })}
                </div>
                <PaginationBar
                  page={safeLogPage}
                  totalPages={totalLogPages}
                  totalItems={scopedLogs.length}
                  onPageChange={setLogPage}
                />
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Replacement category modal when restoring a transaction whose original category was permanently deleted */}
      {replaceTxTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
          onClick={() => busyId == null && setReplaceTxTarget(null)}
        >
          <div
            className="app-glass-popover w-full max-w-md rounded-3xl p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-300">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <button
                type="button"
                onClick={() => setReplaceTxTarget(null)}
                className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-slate-900/5 dark:hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <h3 className="mt-3 text-base font-bold text-slate-900 dark:text-white">
              {t('trash.selectReplacementCategoryTitle')}
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              {t('trash.selectReplacementCategoryDesc', { title: replaceTxTarget.title })}
            </p>
            <div className="mt-4">
              <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                {t('finance.category')}
              </label>
              <GlassSelect
                value={replacementCatId}
                onChange={setReplacementCatId}
                options={replacementCandidates.map((c) => ({
                  value: String(c.id),
                  label: c.name,
                }))}
              />
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReplaceTxTarget(null)}
                className="cursor-pointer rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-900/5 dark:text-slate-300 dark:hover:bg-white/10"
              >
                {t('common.cancel')}
              </button>
              <button
                type="button"
                disabled={!replacementCatId || busyId === replaceTxTarget.id}
                onClick={() =>
                  void handleRestore(replaceTxTarget, Number(replacementCatId))
                }
                className="cursor-pointer rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
              >
                {t('trash.restore')}
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={permDeleteTarget !== null}
        tone="danger"
        loading={permDeleteTarget !== null && busyId === permDeleteTarget.id}
        title={t('trash.permanentDeleteTitle')}
        description={t('trash.permanentDeleteConfirm', {
          item: permDeleteTarget?.confirmSummary ?? '',
        })}
        confirmLabel={t('trash.permanentDelete')}
        onConfirm={() => void handlePermanentDelete()}
        onCancel={() => setPermDeleteTarget(null)}
      />
    </>
  );
};
