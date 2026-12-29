import React, { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AlertTriangle,
  ArrowUpDown,
  CalendarClock,
  CheckCircle2,
  Circle,
  Flag,
  Infinity as InfinityIcon,
  Pencil,
  Plus,
  Search,
  Star,
  Trash2,
  User as UserIcon,
  X,
} from 'lucide-react';
import { familyApi, type FamilyMemberItem } from '../../services/authApi';
import { useActiveFamily } from '../../context/ActiveFamilyContext';
import { useAuth } from '../../context/AuthContext';
import { taskApi, type FamilyTaskItem } from '../../services/familyLifeApi';
import { useToast } from '../../components/ToastProvider';
import { ConfirmModal } from '../../components/ConfirmModal';
import { GlassSelect } from '../../components/GlassSelect';
import { GlassDatePicker } from '../../components/GlassDatePicker';
import { ActivityLogButton } from '../../components/ActivityLogButton';
import { PaginationBar } from '../../components/PaginationBar';

const TASK_PAGE_SIZE = 10;

type VisualStatus = 'TODO' | 'IN_PROGRESS' | 'OVERDUE' | 'COMPLETED' | 'CANCELLED';
type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';

function getVisualStatus(task: FamilyTaskItem): VisualStatus {
  if (task.status === 'COMPLETED') return 'COMPLETED';
  if (task.status === 'CANCELLED') return 'CANCELLED';
  const isOverdue =
    Boolean(task.overdue) || (Boolean(task.dueAt) && new Date(task.dueAt!).getTime() < Date.now());
  if (isOverdue) return 'OVERDUE';
  if (task.status === 'IN_PROGRESS') return 'IN_PROGRESS';
  return 'TODO';
}

const STATUS_BADGE_STYLES: Record<VisualStatus, { pill: string; dot: string; rowBg: string }> = {
  TODO: {
    pill: 'bg-sky-500/12 text-sky-700 border-sky-500/25 dark:bg-sky-400/15 dark:text-sky-300 dark:border-sky-400/30',
    dot: 'bg-sky-500',
    rowBg: 'hover:bg-white/60 dark:hover:bg-white/[0.04]',
  },
  IN_PROGRESS: {
    pill: 'bg-amber-500/12 text-amber-700 border-amber-500/25 dark:bg-amber-400/15 dark:text-amber-300 dark:border-amber-400/30',
    dot: 'bg-amber-500',
    rowBg: 'hover:bg-white/60 dark:hover:bg-white/[0.04]',
  },
  OVERDUE: {
    pill: 'bg-rose-500/15 text-rose-700 border-rose-500/30 dark:bg-rose-500/20 dark:text-rose-300 dark:border-rose-400/40',
    dot: 'bg-rose-500',
    rowBg: 'bg-rose-500/[0.04] hover:bg-rose-500/[0.07] dark:bg-rose-500/[0.07] dark:hover:bg-rose-500/[0.1]',
  },
  COMPLETED: {
    pill: 'bg-emerald-500/12 text-emerald-700 border-emerald-500/25 dark:bg-emerald-400/15 dark:text-emerald-300 dark:border-emerald-400/30',
    dot: 'bg-emerald-500',
    rowBg: 'hover:bg-white/60 dark:hover:bg-white/[0.04]',
  },
  CANCELLED: {
    pill: 'bg-slate-500/12 text-slate-600 border-slate-500/25 dark:bg-slate-400/15 dark:text-slate-400 dark:border-slate-400/30',
    dot: 'bg-slate-400',
    rowBg: 'opacity-70 hover:bg-white/50 dark:hover:bg-white/[0.03]',
  },
};

const PRIORITY_STYLES: Record<TaskPriority, string> = {
  URGENT: 'bg-rose-600/15 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300',
  HIGH: 'bg-orange-500/15 text-orange-700 dark:bg-orange-500/20 dark:text-orange-300',
  MEDIUM: 'bg-indigo-500/12 text-indigo-700 dark:bg-indigo-400/15 dark:text-indigo-300',
  LOW: 'bg-slate-500/12 text-slate-600 dark:bg-white/10 dark:text-slate-300',
};

function toEndOfDayIso(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 23, 59, 59, 999).toISOString();
}

export const TasksPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const toast = useToast();
  const { user } = useAuth();
  const { activeFamily, activeFamilyId: familyId } = useActiveFamily();
  const [members, setMembers] = useState<FamilyMemberItem[]>([]);
  const [tasks, setTasks] = useState<FamilyTaskItem[]>([]);

  const [statusFilter, setStatusFilter] = useState('');
  const [assignedToMe, setAssignedToMe] = useState(false);
  const [priorityFilter, setPriorityFilter] = useState('');
  const [sortBy, setSortBy] = useState('PRIORITY_DESC');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [loading, setLoading] = useState(true);

  // Create modal
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [assignedToIds, setAssignedToIds] = useState<number[]>([]);
  const [priority, setPriority] = useState<TaskPriority>('MEDIUM');
  const [important, setImportant] = useState(false);
  const [noDeadline, setNoDeadline] = useState(true);
  const [dueAt, setDueAt] = useState('');
  const [saving, setSaving] = useState(false);

  // Edit modal (OWNER, ADMIN, or creator)
  const [editingTask, setEditingTask] = useState<FamilyTaskItem | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editAssignedToIds, setEditAssignedToIds] = useState<number[]>([]);
  const [editPriority, setEditPriority] = useState<TaskPriority>('MEDIUM');
  const [editImportant, setEditImportant] = useState(false);
  const [editNoDeadline, setEditNoDeadline] = useState(true);
  const [editDueAt, setEditDueAt] = useState('');
  const [editStatus, setEditStatus] = useState('TODO');

  const [deletingTask, setDeletingTask] = useState<FamilyTaskItem | null>(null);

  const canWrite = Boolean(activeFamily && activeFamily.myRole !== 'VIEWER');
  const isOwnerOrAdmin = Boolean(
    activeFamily && (activeFamily.myRole === 'OWNER' || activeFamily.myRole === 'ADMIN')
  );
  const canEditTask = (task: FamilyTaskItem) =>
    typeof task.canEdit === 'boolean'
      ? task.canEdit
      : Boolean(isOwnerOrAdmin || (canWrite && task.createdBy === user?.id));

  useEffect(() => {
    setPage(0);
  }, [familyId, statusFilter, assignedToMe, priorityFilter, sortBy, search]);

  const load = useCallback(async () => {
    if (!familyId) return;
    setLoading(true);
    try {
      const [res, detail] = await Promise.all([
        taskApi.listTasks(familyId, {
          status: statusFilter || undefined,
          assignedToMe: assignedToMe || undefined,
          priority: priorityFilter || undefined,
          sortBy,
          q: search || undefined,
          page,
          size: TASK_PAGE_SIZE,
        }),
        familyApi.getDetail(familyId),
      ]);
      setTasks(res.items);
      setTotalPages(res.totalPages);
      setTotalElements(res.totalElements);
      setMembers(detail.members);
    } catch (err) {
      toast.push('error', err instanceof Error ? err.message : t('family.actionError'));
    } finally {
      setLoading(false);
    }
  }, [familyId, statusFilter, assignedToMe, priorityFilter, sortBy, search, page, t, toast]);

  useEffect(() => {
    void load();
  }, [load]);

  const toggleId = (list: number[], id: number) =>
    list.includes(id) ? list.filter((x) => x !== id) : [...list, id];

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!familyId) return;
    setSaving(true);
    try {
      await taskApi.createTask(familyId, {
        title: title.trim(),
        description: description.trim() || null,
        assignedTo: assignedToIds[0] ?? null,
        assignedToIds,
        dueAt: !noDeadline && dueAt ? toEndOfDayIso(dueAt) : null,
        priority,
        important,
      });
      setShowCreate(false);
      setTitle('');
      setDescription('');
      setAssignedToIds([]);
      setPriority('MEDIUM');
      setImportant(false);
      setNoDeadline(true);
      setDueAt('');
      await load();
      toast.push('success', t('tasks.createdOk'));
    } catch (err) {
      toast.push('error', err instanceof Error ? err.message : t('family.actionError'));
    } finally {
      setSaving(false);
    }
  };

  const openEditTask = (task: FamilyTaskItem) => {
    setEditingTask(task);
    setEditTitle(task.title);
    setEditDescription(task.description ?? '');
    setEditAssignedToIds(
      task.assignedToIds && task.assignedToIds.length > 0
        ? task.assignedToIds
        : task.assignedTo
          ? [task.assignedTo]
          : []
    );
    setEditPriority((task.priority as TaskPriority) || 'MEDIUM');
    setEditImportant(Boolean(task.important));
    setEditNoDeadline(!task.dueAt);
    setEditDueAt(task.dueAt ? new Date(task.dueAt).toISOString().slice(0, 10) : '');
    setEditStatus(task.status);
  };

  const handleUpdateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!familyId || !editingTask) return;
    setSaving(true);
    try {
      await taskApi.updateTask(familyId, editingTask.id, {
        title: editTitle.trim(),
        description: editDescription.trim(),
        assignedTo: editAssignedToIds[0] ?? null,
        assignedToIds: editAssignedToIds,
        clearAssignee: editAssignedToIds.length === 0,
        dueAt: !editNoDeadline && editDueAt ? toEndOfDayIso(editDueAt) : null,
        clearDueAt: editNoDeadline || !editDueAt,
        status: editStatus,
        priority: editPriority,
        important: editImportant,
      });
      setEditingTask(null);
      await load();
      toast.push('success', t('tasks.updatedOk'));
    } catch (err) {
      toast.push('error', err instanceof Error ? err.message : t('family.actionError'));
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (task: FamilyTaskItem, nextStatus: string) => {
    if (!familyId) return;
    try {
      await taskApi.updateTask(familyId, task.id, { status: nextStatus });
      await load();
    } catch (err) {
      toast.push('error', err instanceof Error ? err.message : t('family.actionError'));
    }
  };

  const formatDue = (iso: string | null) => {
    if (!iso) return null;
    try {
      return new Intl.DateTimeFormat(i18n.language, { dateStyle: 'medium' }).format(new Date(iso));
    } catch {
      return iso;
    }
  };

  const statusLabel = (vs: VisualStatus) => {
    if (vs === 'OVERDUE') return t('tasks.overdue');
    if (vs === 'TODO') return t('tasks.todo');
    if (vs === 'IN_PROGRESS') return t('tasks.inProgress');
    if (vs === 'COMPLETED') return t('tasks.completed');
    return t('tasks.cancelled');
  };

  const priorityLabel = (p?: string) => {
    if (p === 'URGENT') return t('tasks.priorityUrgent');
    if (p === 'HIGH') return t('tasks.priorityHigh');
    if (p === 'LOW') return t('tasks.priorityLow');
    return t('tasks.priorityMedium');
  };

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      {/* Clean Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {t('tasks.title')}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{t('tasks.subtitle')}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <ActivityLogButton
            filterPrefixes={['FAMILY_TASK', 'TASK']}
            trashScope="tasks"
            onRestored={() => void load()}
          />
          {canWrite && (
            <button
              type="button"
              onClick={() => setShowCreate(true)}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-indigo-600/20 transition hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" />
              {t('tasks.addTask')}
            </button>
          )}
        </div>
      </div>

      {/* Structured 2-Tier Liquid Glass Filter Toolbar */}
      <div className="app-glass-card space-y-3 rounded-3xl p-4 sm:p-5">
        {/* Tier 1: Status Pills + Search */}
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: '', label: t('tasks.all') },
              { id: 'TODO', label: t('tasks.todo') },
              { id: 'IN_PROGRESS', label: t('tasks.inProgress') },
              { id: 'OVERDUE', label: t('tasks.overdue') },
              { id: 'COMPLETED', label: t('tasks.completed') },
              { id: 'CANCELLED', label: t('tasks.cancelled') },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setStatusFilter(f.id)}
                className={`cursor-pointer rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  statusFilter === f.id
                    ? f.id === 'OVERDUE'
                      ? 'bg-rose-600 text-white shadow-sm'
                      : 'bg-indigo-600 text-white shadow-sm'
                    : 'border border-slate-900/[0.08] bg-white/65 text-slate-600 hover:bg-white dark:border-white/10 dark:bg-white/[0.05] dark:text-slate-300 dark:hover:bg-white/10'
                }`}
              >
                {f.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setAssignedToMe((v) => !v)}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                assignedToMe
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'border border-emerald-500/30 bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/20 dark:border-emerald-400/30 dark:text-emerald-300'
              }`}
            >
              <UserIcon className="h-3.5 w-3.5" />
              {t('tasks.assignedToMe')}
            </button>
          </div>

          <div className="flex items-center gap-2 rounded-xl border border-slate-900/10 bg-white/80 px-3 py-2 md:w-64 dark:border-white/12 dark:bg-white/[0.06]">
            <Search className="h-4 w-4 shrink-0 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('tasks.searchPlaceholder')}
              className="w-full bg-transparent text-xs text-slate-900 outline-none placeholder:text-slate-400 dark:text-white"
            />
          </div>
        </div>

        {/* Tier 2: Priority Filter + Sort */}
        <div className="flex flex-wrap items-center gap-3 border-t border-slate-900/[0.06] pt-3 dark:border-white/[0.08]">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 dark:text-slate-400">
              <Flag className="h-3.5 w-3.5" />
              {t('tasks.priorityLabel')}:
            </span>
            <GlassSelect
              value={priorityFilter}
              onChange={setPriorityFilter}
              size="sm"
              className="w-40"
              options={[
                { value: '', label: t('tasks.allPriorities') },
                { value: 'URGENT', label: t('tasks.priorityUrgent') },
                { value: 'HIGH', label: t('tasks.priorityHigh') },
                { value: 'MEDIUM', label: t('tasks.priorityMedium') },
                { value: 'LOW', label: t('tasks.priorityLow') },
              ]}
            />
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 dark:text-slate-400">
              <ArrowUpDown className="h-3.5 w-3.5" />
              {t('tasks.sortLabel')}:
            </span>
            <GlassSelect
              value={sortBy}
              onChange={setSortBy}
              size="sm"
              className="w-44"
              options={[
                { value: 'PRIORITY_DESC', label: t('tasks.sortPriority') },
                { value: 'DUE_ASC', label: t('tasks.sortDueDate') },
                { value: 'CREATED_DESC', label: t('tasks.sortNewest') },
              ]}
            />
          </div>
        </div>
      </div>

      {/* Task List */}
      <section className="app-glass-card relative z-20 rounded-3xl p-4 sm:p-6">
        {loading ? (
          <p className="py-10 text-center text-sm text-slate-500">{t('common.loading')}</p>
        ) : tasks.length === 0 ? (
          <p className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
            {t('tasks.empty')}
          </p>
        ) : (
          <div className="space-y-2">
            {tasks.map((task) => {
              const done = task.status === 'COMPLETED';
              const vs = getVisualStatus(task);
              const style = STATUS_BADGE_STYLES[vs];
              const p = (task.priority as TaskPriority) || 'MEDIUM';
              const editable = canEditTask(task);
              return (
                <div
                  key={task.id}
                  className={`flex flex-col gap-3 rounded-2xl border border-slate-900/[0.06] bg-white/45 p-3.5 transition sm:flex-row sm:items-center sm:justify-between dark:border-white/[0.07] dark:bg-white/[0.03] ${style.rowBg}`}
                >
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    <button
                      type="button"
                      disabled={!canWrite}
                      onClick={() => handleStatusChange(task, done ? 'TODO' : 'COMPLETED')}
                      className={`mt-0.5 shrink-0 cursor-pointer disabled:opacity-40 ${
                        vs === 'OVERDUE'
                          ? 'text-rose-600 dark:text-rose-400'
                          : done
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-indigo-600 dark:text-indigo-400'
                      }`}
                    >
                      {done ? <CheckCircle2 className="h-5 w-5" /> : <Circle className="h-5 w-5" />}
                    </button>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        {task.important && (
                          <Star className="h-4 w-4 shrink-0 fill-amber-400 text-amber-500" />
                        )}
                        <p
                          className={`text-sm font-semibold ${
                            done
                              ? 'text-slate-400 line-through'
                              : vs === 'CANCELLED'
                                ? 'text-slate-500 line-through dark:text-slate-400'
                                : 'text-slate-900 dark:text-white'
                          }`}
                        >
                          {task.title}
                        </p>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${style.pill}`}
                        >
                          {vs === 'OVERDUE' ? (
                            <AlertTriangle className="h-3 w-3" />
                          ) : (
                            <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
                          )}
                          {statusLabel(vs)}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${PRIORITY_STYLES[p]}`}
                        >
                          <Flag className="h-2.5 w-2.5" />
                          {priorityLabel(p)}
                        </span>
                      </div>
                      {task.description && (
                        <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                          {task.description}
                        </p>
                      )}
                      <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                        {task.assignedToName && (
                          <span className="inline-flex items-center gap-1">
                            <UserIcon className="h-3.5 w-3.5" />
                            {task.assignedToName}
                          </span>
                        )}
                        {task.dueAt ? (
                          <span
                            className={`inline-flex items-center gap-1 font-medium ${
                              vs === 'OVERDUE'
                                ? 'text-rose-600 dark:text-rose-400'
                                : 'text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            <CalendarClock className="h-3.5 w-3.5" />
                            {formatDue(task.dueAt)}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-md bg-slate-900/[0.05] px-1.5 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-white/[0.07] dark:text-slate-300">
                            <InfinityIcon className="h-3 w-3" />
                            {t('tasks.noDeadline')}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center justify-end gap-2 pl-8 sm:pl-0">
                    {canWrite && (
                      <GlassSelect
                        value={task.status}
                        onChange={(val) => handleStatusChange(task, val)}
                        size="sm"
                        align="right"
                        className="w-36"
                        options={[
                          { value: 'TODO', label: t('tasks.todo') },
                          { value: 'IN_PROGRESS', label: t('tasks.inProgress') },
                          { value: 'COMPLETED', label: t('tasks.completed') },
                          { value: 'CANCELLED', label: t('tasks.cancelled') },
                        ]}
                      />
                    )}
                    {editable && (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditTask(task)}
                          title={t('common.edit')}
                          className="cursor-pointer rounded-lg p-1.5 text-slate-400 transition hover:bg-indigo-500/10 hover:text-indigo-600 dark:hover:text-indigo-300"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingTask(task)}
                          title={t('common.delete')}
                          className="cursor-pointer rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-500/10 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
        <PaginationBar
          page={page}
          totalPages={totalPages}
          totalItems={totalElements}
          onPageChange={setPage}
        />
      </section>

      {/* Status Color Legend */}
      <section className="app-glass-card relative z-0 rounded-2xl px-5 py-4">
        <p className="mb-2.5 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
          {t('tasks.statusLegendTitle')}
        </p>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-600 dark:text-slate-300">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-sky-500" />
            <strong>{t('tasks.todo')}</strong>: {t('tasks.legendTodo')}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
            <strong>{t('tasks.inProgress')}</strong>: {t('tasks.legendInProgress')}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
            <strong>{t('tasks.overdue')}</strong>: {t('tasks.legendOverdue')}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
            <strong>{t('tasks.completed')}</strong>: {t('tasks.legendCompleted')}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-slate-400" />
            <strong>{t('tasks.cancelled')}</strong>: {t('tasks.legendCancelled')}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <InfinityIcon className="h-3.5 w-3.5 text-slate-500" />
            <strong>{t('tasks.noDeadline')}</strong>: {t('tasks.legendNoDeadline')}
          </span>
        </div>
      </section>

      {/* Create Task Modal */}
      {showCreate && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-sm"
          onClick={() => setShowCreate(false)}
        >
          <div
            className="app-glass-popover w-full max-w-md rounded-3xl p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {t('tasks.addTask')}
              </h2>
              <button type="button" onClick={() => setShowCreate(false)} className="p-1 text-slate-400">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="mt-4 space-y-3.5">
              <input
                type="text"
                required
                placeholder={t('tasks.taskTitle')}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-xl border border-slate-900/12 bg-white/80 px-3.5 py-2.5 text-sm dark:border-white/15 dark:bg-white/[0.06] dark:text-white"
              />
              <div className="space-y-2 rounded-2xl border border-slate-900/[0.06] bg-white/50 p-3 dark:border-white/[0.08] dark:bg-white/[0.03]">
                <div className="flex items-center justify-between text-xs font-medium text-slate-600 dark:text-slate-300">
                  <span>{t('tasks.selectAssignees')}</span>
                  {assignedToIds.length > 0 && (
                    <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-300">
                      {t('tasks.selectedCount', { count: assignedToIds.length })}
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {members.map((m) => {
                    const active = assignedToIds.includes(m.userId);
                    return (
                      <button
                        key={m.userId}
                        type="button"
                        onClick={() => setAssignedToIds((prev) => toggleId(prev, m.userId))}
                        className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium transition ${
                          active
                            ? 'bg-emerald-600 text-white shadow-xs'
                            : 'border border-slate-900/10 bg-white/80 text-slate-700 hover:bg-white dark:border-white/15 dark:bg-white/[0.06] dark:text-slate-200'
                        }`}
                      >
                        <span>{m.fullName}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
              <GlassSelect
                value={priority}
                onChange={(v) => setPriority(v as TaskPriority)}
                size="sm"
                options={[
                  { value: 'URGENT', label: t('tasks.priorityUrgent') },
                  { value: 'HIGH', label: t('tasks.priorityHigh') },
                  { value: 'MEDIUM', label: t('tasks.priorityMedium') },
                  { value: 'LOW', label: t('tasks.priorityLow') },
                ]}
              />
              <label className="flex cursor-pointer items-center justify-between gap-2 rounded-2xl border border-amber-400/30 bg-amber-500/[0.06] px-3.5 py-2.5 text-xs font-medium text-amber-800 dark:text-amber-200">
                <span className="inline-flex items-center gap-1.5">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                  {t('tasks.markImportant')}
                </span>
                <input
                  type="checkbox"
                  checked={important}
                  onChange={(e) => setImportant(e.target.checked)}
                  className="h-4 w-4 rounded accent-amber-500"
                />
              </label>
              <div className="space-y-2 rounded-2xl border border-slate-900/[0.06] bg-white/50 p-3 dark:border-white/[0.08] dark:bg-white/[0.03]">
                <label className="flex cursor-pointer items-center justify-between gap-2 text-xs font-medium text-slate-700 dark:text-slate-200">
                  <span className="inline-flex items-center gap-1.5">
                    <InfinityIcon className="h-3.5 w-3.5 text-indigo-500" />
                    {t('tasks.noDeadlineOption')}
                  </span>
                  <input
                    type="checkbox"
                    checked={noDeadline}
                    onChange={(e) => {
                      setNoDeadline(e.target.checked);
                      if (e.target.checked) setDueAt('');
                    }}
                    className="h-4 w-4 rounded accent-indigo-600"
                  />
                </label>
                {!noDeadline && (
                  <GlassDatePicker
                    value={dueAt}
                    onChange={setDueAt}
                    placeholder={t('tasks.selectDueDate')}
                  />
                )}
              </div>
              <textarea
                rows={2}
                placeholder={t('tasks.notesPlaceholder')}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-xl border border-slate-900/12 bg-white/80 px-3.5 py-2 text-sm dark:border-white/15 dark:bg-white/[0.06] dark:text-white"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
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

      {/* Edit Task Modal */}
      {editingTask && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-sm"
          onClick={() => setEditingTask(null)}
        >
          <div
            className="app-glass-popover w-full max-w-md rounded-3xl p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {t('tasks.editTask')}
              </h2>
              <button
                type="button"
                onClick={() => setEditingTask(null)}
                className="p-1 text-slate-400"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleUpdateTask} className="mt-4 space-y-3.5">
              <input
                type="text"
                required
                placeholder={t('tasks.taskTitle')}
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                className="w-full rounded-xl border border-slate-900/12 bg-white/80 px-3.5 py-2.5 text-sm dark:border-white/15 dark:bg-white/[0.06] dark:text-white"
              />
              <div className="space-y-2 rounded-2xl border border-slate-900/[0.06] bg-white/50 p-3 dark:border-white/[0.08] dark:bg-white/[0.03]">
                <div className="flex items-center justify-between text-xs font-medium text-slate-600 dark:text-slate-300">
                  <span>{t('tasks.selectAssignees')}</span>
                  {editAssignedToIds.length > 0 && (
                    <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-300">
                      {t('tasks.selectedCount', { count: editAssignedToIds.length })}
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {members.map((m) => {
                    const active = editAssignedToIds.includes(m.userId);
                    return (
                      <button
                        key={m.userId}
                        type="button"
                        onClick={() => setEditAssignedToIds((prev) => toggleId(prev, m.userId))}
                        className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium transition ${
                          active
                            ? 'bg-emerald-600 text-white shadow-xs'
                            : 'border border-slate-900/10 bg-white/80 text-slate-700 hover:bg-white dark:border-white/15 dark:bg-white/[0.06] dark:text-slate-200'
                        }`}
                      >
                        <span>{m.fullName}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <GlassSelect
                  value={editPriority}
                  onChange={(v) => setEditPriority(v as TaskPriority)}
                  size="sm"
                  options={[
                    { value: 'URGENT', label: t('tasks.priorityUrgent') },
                    { value: 'HIGH', label: t('tasks.priorityHigh') },
                    { value: 'MEDIUM', label: t('tasks.priorityMedium') },
                    { value: 'LOW', label: t('tasks.priorityLow') },
                  ]}
                />
                <GlassSelect
                  value={editStatus}
                  onChange={setEditStatus}
                  size="sm"
                  options={[
                    { value: 'TODO', label: t('tasks.todo') },
                    { value: 'IN_PROGRESS', label: t('tasks.inProgress') },
                    { value: 'COMPLETED', label: t('tasks.completed') },
                    { value: 'CANCELLED', label: t('tasks.cancelled') },
                  ]}
                />
              </div>
              <label className="flex cursor-pointer items-center justify-between gap-2 rounded-2xl border border-amber-400/30 bg-amber-500/[0.06] px-3.5 py-2.5 text-xs font-medium text-amber-800 dark:text-amber-200">
                <span className="inline-flex items-center gap-1.5">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                  {t('tasks.markImportant')}
                </span>
                <input
                  type="checkbox"
                  checked={editImportant}
                  onChange={(e) => setEditImportant(e.target.checked)}
                  className="h-4 w-4 rounded accent-amber-500"
                />
              </label>
              <div className="space-y-2 rounded-2xl border border-slate-900/[0.06] bg-white/50 p-3 dark:border-white/[0.08] dark:bg-white/[0.03]">
                <label className="flex cursor-pointer items-center justify-between gap-2 text-xs font-medium text-slate-700 dark:text-slate-200">
                  <span className="inline-flex items-center gap-1.5">
                    <InfinityIcon className="h-3.5 w-3.5 text-indigo-500" />
                    {t('tasks.noDeadlineOption')}
                  </span>
                  <input
                    type="checkbox"
                    checked={editNoDeadline}
                    onChange={(e) => {
                      setEditNoDeadline(e.target.checked);
                      if (e.target.checked) setEditDueAt('');
                    }}
                    className="h-4 w-4 rounded accent-indigo-600"
                  />
                </label>
                {!editNoDeadline && (
                  <GlassDatePicker
                    value={editDueAt}
                    onChange={setEditDueAt}
                    placeholder={t('tasks.selectDueDate')}
                  />
                )}
              </div>
              <textarea
                rows={2}
                placeholder={t('tasks.notesPlaceholder')}
                value={editDescription}
                onChange={(e) => setEditDescription(e.target.value)}
                className="w-full rounded-xl border border-slate-900/12 bg-white/80 px-3.5 py-2 text-sm dark:border-white/15 dark:bg-white/[0.06] dark:text-white"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingTask(null)}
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

      <ConfirmModal
        open={Boolean(deletingTask)}
        title={t('tasks.deleteTitle')}
        description={t('tasks.confirmDelete', { title: deletingTask?.title ?? '' })}
        confirmLabel={t('common.delete')}
        tone="danger"
        onConfirm={async () => {
          if (!familyId || !deletingTask) return;
          try {
            await taskApi.deleteTask(familyId, deletingTask.id);
            setDeletingTask(null);
            await load();
            toast.push('success', t('tasks.deletedOk'));
          } catch (err) {
            toast.push('error', err instanceof Error ? err.message : t('family.actionError'));
          }
        }}
        onCancel={() => setDeletingTask(null)}
      />
    </div>
  );
};
