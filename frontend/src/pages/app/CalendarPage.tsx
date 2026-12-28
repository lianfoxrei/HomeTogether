import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ArrowUpDown,
  Cake,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  MapPin,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useActiveFamily } from '../../context/ActiveFamilyContext';
import { useAuth } from '../../context/AuthContext';
import { calendarApi, type FamilyEventItem } from '../../services/familyLifeApi';
import { useToast } from '../../components/ToastProvider';
import { ConfirmModal } from '../../components/ConfirmModal';
import { GlassDatePicker } from '../../components/GlassDatePicker';
import { ActivityLogButton } from '../../components/ActivityLogButton';
import { GlassSelect } from '../../components/GlassSelect';
import { PaginationBar } from '../../components/PaginationBar';

const EVENT_PAGE_SIZE = 10;

function dateKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export const CalendarPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const toast = useToast();
  const { user } = useAuth();
  const { activeFamily, activeFamilyId: familyId } = useActiveFamily();
  const [events, setEvents] = useState<FamilyEventItem[]>([]);
  const [loading, setLoading] = useState(true);

  const today = useMemo(() => new Date(), []);
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [selectedDayKey, setSelectedDayKey] = useState<string | null>(null);
  const [eventSearch, setEventSearch] = useState('');
  const [eventSort, setEventSort] = useState<'ASC' | 'DESC'>('ASC');
  const [eventPage, setEventPage] = useState(0);

  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState('');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [startAt, setStartAt] = useState(() => new Date().toISOString().slice(0, 16));
  const [endAt, setEndAt] = useState('');
  const [allDay, setAllDay] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deletingEvent, setDeletingEvent] = useState<FamilyEventItem | null>(null);
  const [editingEvent, setEditingEvent] = useState<FamilyEventItem | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editLocation, setEditLocation] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editStartAt, setEditStartAt] = useState('');
  const [editEndAt, setEditEndAt] = useState('');
  const [editAllDay, setEditAllDay] = useState(false);

  const canWrite = Boolean(activeFamily && activeFamily.myRole !== 'VIEWER');
  const isOwnerOrAdmin = Boolean(
    activeFamily && (activeFamily.myRole === 'OWNER' || activeFamily.myRole === 'ADMIN')
  );
  const canEditEvent = (ev: FamilyEventItem) =>
    ev.eventType !== 'BIRTHDAY' &&
    !ev.readOnly &&
    Boolean(isOwnerOrAdmin || (canWrite && ev.createdBy === user?.id));

  const openEditEvent = (ev: FamilyEventItem) => {
    setEditingEvent(ev);
    setEditTitle(ev.title);
    setEditLocation(ev.location ?? '');
    setEditDescription(ev.description ?? '');
    setEditStartAt(ev.startAt ? new Date(ev.startAt).toISOString().slice(0, 16) : '');
    setEditEndAt(ev.endAt ? new Date(ev.endAt).toISOString().slice(0, 16) : '');
    setEditAllDay(ev.allDay);
  };

  const handleUpdateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!familyId || !editingEvent) return;
    setSaving(true);
    try {
      await calendarApi.updateEvent(familyId, editingEvent.id, {
        title: editTitle.trim(),
        location: editLocation.trim() || null,
        description: editDescription.trim() || null,
        startAt: new Date(editStartAt).toISOString(),
        endAt: editEndAt ? new Date(editEndAt).toISOString() : null,
        allDay: editAllDay,
      });
      setEditingEvent(null);
      await load();
      toast.push('success', t('calendar.updatedOk', 'Đã cập nhật sự kiện.'));
    } catch (err) {
      toast.push('error', err instanceof Error ? err.message : t('family.actionError'));
    } finally {
      setSaving(false);
    }
  };

  const load = useCallback(async () => {
    if (!familyId) return;
    setLoading(true);
    try {
      const list = await calendarApi.listEvents(familyId, undefined, undefined, viewYear, viewMonth + 1);
      setEvents(list);
    } catch (err) {
      toast.push('error', err instanceof Error ? err.message : t('family.actionError'));
    } finally {
      setLoading(false);
    }
  }, [familyId, t, toast, viewMonth, viewYear]);

  useEffect(() => {
    void load();
  }, [load]);

  const eventsByDay = useMemo(() => {
    const map = new Map<string, FamilyEventItem[]>();
    events.forEach((ev) => {
      const k = dateKey(new Date(ev.startAt));
      const arr = map.get(k) ?? [];
      arr.push(ev);
      map.set(k, arr);
    });
    return map;
  }, [events]);

  const monthLabel = useMemo(() => {
    try {
      return new Intl.DateTimeFormat(i18n.language, { month: 'long', year: 'numeric' }).format(
        new Date(viewYear, viewMonth, 1)
      );
    } catch {
      return `${viewMonth + 1}/${viewYear}`;
    }
  }, [i18n.language, viewMonth, viewYear]);

  const weekdays = useMemo(
    () =>
      Array.from({ length: 7 }, (_, i) => {
        try {
          return new Intl.DateTimeFormat(i18n.language, { weekday: 'short' }).format(
            new Date(2024, 0, 1 + i)
          );
        } catch {
          return ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'][i];
        }
      }),
    [i18n.language]
  );

  const calendarCells = useMemo(() => {
    const first = new Date(viewYear, viewMonth, 1);
    const startOffset = (first.getDay() + 6) % 7;
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: Array<{ day: number | null; key: string }> = [];
    for (let i = 0; i < startOffset; i++) cells.push({ day: null, key: `empty-${i}` });
    for (let d = 1; d <= daysInMonth; d++) {
      const k = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({ day: d, key: k });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const visibleEvents = useMemo(() => {
    const base = selectedDayKey ? (eventsByDay.get(selectedDayKey) ?? []) : events;
    const q = eventSearch.trim().toLowerCase();
    const filtered = q
      ? base.filter(
          (ev) =>
            ev.title.toLowerCase().includes(q) ||
            (ev.location && ev.location.toLowerCase().includes(q)) ||
            (ev.description && ev.description.toLowerCase().includes(q))
        )
      : base;
    return [...filtered].sort((a, b) => {
      const ta = new Date(a.startAt).getTime();
      const tb = new Date(b.startAt).getTime();
      return eventSort === 'ASC' ? ta - tb : tb - ta;
    });
  }, [events, eventsByDay, selectedDayKey, eventSearch, eventSort]);

  const totalEventPages = Math.max(1, Math.ceil(visibleEvents.length / EVENT_PAGE_SIZE));
  const safeEventPage = Math.min(eventPage, totalEventPages - 1);
  const pagedEvents = visibleEvents.slice(
    safeEventPage * EVENT_PAGE_SIZE,
    (safeEventPage + 1) * EVENT_PAGE_SIZE
  );

  const formatDateTime = (iso: string) => {
    try {
      return new Intl.DateTimeFormat(i18n.language, {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(new Date(iso));
    } catch {
      return iso;
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!familyId || !startAt) return;
    setSaving(true);
    try {
      await calendarApi.createEvent(familyId, {
        title: title.trim(),
        location: location.trim() || null,
        description: description.trim() || null,
        startAt: new Date(startAt).toISOString(),
        endAt: endAt ? new Date(endAt).toISOString() : null,
        allDay,
      });
      setShowCreate(false);
      setTitle('');
      setLocation('');
      setDescription('');
      setEndAt('');
      await load();
      toast.push('success', t('calendar.createdOk'));
    } catch (err) {
      toast.push('error', err instanceof Error ? err.message : t('family.actionError'));
    } finally {
      setSaving(false);
    }
  };

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const todayKey = dateKey(today);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {t('calendar.title')}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {t('calendar.subtitle')}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <ActivityLogButton
            filterPrefixes={['FAMILY_EVENT', 'EVENT']}
            trashScope="events"
            onRestored={() => void load()}
          />
          {canWrite && (
            <button
              type="button"
              onClick={() => setShowCreate(true)}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-indigo-600/20 transition hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400"
            >
              <Plus className="h-4 w-4" />
              {t('calendar.addEvent')}
            </button>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Liquid Glass Monthly Calendar Grid */}
        <section className="app-glass-card rounded-3xl p-5 sm:p-6 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="text-base font-bold capitalize text-slate-900 dark:text-white">
              {monthLabel}
            </h2>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setViewYear(today.getFullYear());
                  setViewMonth(today.getMonth());
                  setSelectedDayKey(null);
                }}
                className="rounded-xl border border-slate-900/10 bg-white/70 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-white dark:border-white/12 dark:bg-white/[0.06] dark:text-slate-200 dark:hover:bg-white/12"
              >
                {t('common.today', 'Hôm nay')}
              </button>
              <button
                type="button"
                onClick={goPrevMonth}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl border border-slate-900/10 bg-white/70 text-slate-700 transition hover:bg-white dark:border-white/12 dark:bg-white/[0.06] dark:text-slate-200 dark:hover:bg-white/12"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={goNextMonth}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl border border-slate-900/10 bg-white/70 text-slate-700 transition hover:bg-white dark:border-white/12 dark:bg-white/[0.06] dark:text-slate-200 dark:hover:bg-white/12"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="mb-2 grid grid-cols-7 gap-1.5 text-center text-[11px] font-semibold text-slate-400">
            {weekdays.map((w, idx) => (
              <span key={idx} className="py-1">
                {w}
              </span>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {calendarCells.map((cell) => {
              if (!cell.day) return <div key={cell.key} className="h-12" />;
              const dayEvents = eventsByDay.get(cell.key) ?? [];
              const isSelected = selectedDayKey === cell.key;
              const isToday = todayKey === cell.key;
              return (
                <button
                  key={cell.key}
                  type="button"
                  onClick={() => setSelectedDayKey((prev) => (prev === cell.key ? null : cell.key))}
                  className={`flex h-12 cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border text-xs font-semibold tabular-nums transition ${
                    isSelected
                      ? 'border-indigo-500 bg-indigo-600 text-white shadow-sm shadow-indigo-600/25 dark:border-indigo-400 dark:bg-indigo-500'
                      : isToday
                        ? 'border-indigo-500/35 bg-indigo-500/[0.1] text-indigo-700 dark:border-indigo-400/40 dark:bg-indigo-400/15 dark:text-indigo-200'
                        : 'border-slate-900/[0.06] bg-white/55 text-slate-700 hover:bg-white/90 dark:border-white/[0.07] dark:bg-white/[0.04] dark:text-slate-200 dark:hover:bg-white/[0.09]'
                  }`}
                >
                  <span>{cell.day}</span>
                  {dayEvents.length > 0 && (
                    <span className="flex items-center gap-0.5">
                      {dayEvents.slice(0, 3).map((ev) => (
                        <span
                          key={ev.id}
                          className={`h-1.5 w-1.5 rounded-full ${
                            isSelected
                              ? 'bg-white'
                              : ev.eventType === 'BIRTHDAY'
                                ? 'bg-rose-500 dark:bg-rose-400'
                                : 'bg-indigo-500 dark:bg-indigo-400'
                          }`}
                        />
                      ))}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </section>

        {/* Events List Card */}
        <section className="app-glass-card rounded-3xl p-5 sm:p-6 lg:col-span-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              {selectedDayKey ? selectedDayKey : t('calendar.title')}
            </h2>
            {selectedDayKey && (
              <button
                type="button"
                onClick={() => setSelectedDayKey(null)}
                className="rounded-xl px-2.5 py-1 text-xs font-semibold text-indigo-600 hover:bg-indigo-500/10 dark:text-indigo-300"
              >
                {t('finance.allTypes', 'Tất cả')}
              </button>
            )}
          </div>

          {/* Search & Sort Controls */}
          <div className="mb-3 flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={eventSearch}
                onChange={(e) => {
                  setEventSearch(e.target.value);
                  setEventPage(0);
                }}
                placeholder={t('calendar.searchPlaceholder')}
                className="app-glass-input w-full rounded-xl py-1.5 pr-3 pl-8 text-xs dark:text-white"
              />
            </div>
            <div className="flex items-center gap-1.5">
              <ArrowUpDown className="h-3.5 w-3.5 shrink-0 text-slate-400" />
              <GlassSelect
                value={eventSort}
                onChange={(v) => {
                  setEventSort(v as 'ASC' | 'DESC');
                  setEventPage(0);
                }}
                size="sm"
                align="right"
                className="w-40"
                options={[
                  { value: 'ASC', label: t('calendar.sortEarliest') },
                  { value: 'DESC', label: t('calendar.sortLatest') },
                ]}
              />
            </div>
          </div>

          {loading ? (
            <p className="py-6 text-center text-sm text-slate-500">{t('common.loading')}</p>
          ) : visibleEvents.length === 0 ? (
            <div className="py-12 text-center">
              <CalendarIcon className="mx-auto h-10 w-10 text-slate-400" />
              <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
                {t('calendar.empty')}
              </p>
            </div>
          ) : (
            <>
            <div className="space-y-2.5">
              {pagedEvents.map((ev) => {
                const isBirthday = ev.eventType === 'BIRTHDAY' || ev.readOnly;
                const isMyBirthday = isBirthday && ev.relatedUserId === user?.id;
                return (
                <div
                  key={ev.id}
                  className={`flex items-start justify-between gap-3 rounded-2xl border p-3.5 transition ${
                    isBirthday
                      ? 'border-rose-300/60 bg-rose-50/75 hover:bg-rose-50 dark:border-rose-500/30 dark:bg-rose-500/[0.08] dark:hover:bg-rose-500/[0.12]'
                      : 'border-slate-900/[0.06] bg-white/60 hover:bg-white/85 dark:border-white/[0.08] dark:bg-white/[0.04] dark:hover:bg-white/[0.07]'
                  }`}
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {isBirthday && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 px-2 py-0.5 text-[10px] font-bold text-rose-700 dark:text-rose-300">
                          <Cake className="h-3 w-3" />
                          {t('calendar.birthdayBadge', 'BIRTHDAY')}
                        </span>
                      )}
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                        {isBirthday ? `🎂 ${ev.title}` : ev.title}
                      </h3>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" />
                        {ev.allDay
                          ? new Intl.DateTimeFormat(i18n.language, { dateStyle: 'medium' }).format(new Date(ev.startAt))
                          : `${formatDateTime(ev.startAt)}${ev.endAt ? ` → ${formatDateTime(ev.endAt)}` : ''}`}
                      </span>
                      {ev.location && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5" />
                          {ev.location}
                        </span>
                      )}
                    </div>
                    {ev.description && (
                      <p className="text-xs text-slate-600 dark:text-slate-400">{ev.description}</p>
                    )}
                    {isBirthday && (
                      <button
                        type="button"
                        onClick={() =>
                          navigate(isMyBirthday ? '/app/profile' : `/app/families/${familyId}`)
                        }
                        className="mt-1 inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold text-rose-700 hover:underline dark:text-rose-300"
                      >
                        <ExternalLink className="h-3 w-3" />
                        {isMyBirthday
                          ? t('calendar.editMyBirthdayInProfile', 'Đổi ngày sinh trong Hồ sơ')
                          : t('calendar.viewMemberProfile', 'Xem hồ sơ thành viên')}
                      </button>
                    )}
                  </div>
                  {canEditEvent(ev) && (
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditEvent(ev)}
                        title={t('common.edit', 'Sửa')}
                        className="rounded-xl p-1.5 text-slate-400 transition hover:bg-indigo-500/10 hover:text-indigo-600 dark:hover:text-indigo-300"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingEvent(ev)}
                        title={t('common.delete', 'Xóa')}
                        className="rounded-xl p-1.5 text-slate-400 transition hover:bg-rose-500/10 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>
                );
              })}
            </div>
            <PaginationBar
              page={safeEventPage}
              totalPages={totalEventPages}
              totalItems={visibleEvents.length}
              onPageChange={setEventPage}
            />
            </>
          )}
        </section>
      </div>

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
                {t('calendar.addEvent')}
              </h2>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="rounded-xl p-1 text-slate-400 hover:bg-slate-900/5 dark:hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="mt-4 space-y-3.5">
              <input
                type="text"
                required
                placeholder={t('calendar.eventTitle')}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="app-glass-input w-full rounded-xl px-3.5 py-2.5 text-sm dark:text-white"
              />
              <input
                type="text"
                placeholder={t('calendar.location')}
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="app-glass-input w-full rounded-xl px-3.5 py-2.5 text-sm dark:text-white"
              />
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <GlassDatePicker
                  mode="datetime"
                  value={startAt}
                  onChange={setStartAt}
                  allowClear={false}
                />
                <GlassDatePicker
                  mode="datetime"
                  value={endAt}
                  onChange={setEndAt}
                  placeholder={t('calendar.endTime', 'Kết thúc (tùy chọn)')}
                />
              </div>
              <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={allDay}
                  onChange={(e) => setAllDay(e.target.checked)}
                />
                {t('calendar.allDay')}
              </label>
              <textarea
                rows={2}
                placeholder={t('calendar.notes')}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="app-glass-input w-full rounded-xl px-3.5 py-2 text-sm dark:text-white"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="rounded-xl border border-slate-900/10 px-4 py-2 text-sm text-slate-600 hover:bg-slate-900/[0.04] dark:border-white/12 dark:text-slate-300 dark:hover:bg-white/[0.06]"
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
      {editingEvent && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-sm"
          onClick={() => setEditingEvent(null)}
        >
          <div
            className="app-glass-popover w-full max-w-md rounded-3xl p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {t('calendar.editEvent', 'Sửa sự kiện gia đình')}
              </h2>
              <button
                type="button"
                onClick={() => setEditingEvent(null)}
                className="p-1 text-slate-400"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleUpdateEvent} className="mt-4 space-y-3.5">
              <input
                type="text"
                required
                placeholder={t('calendar.eventTitle')}
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                className="w-full rounded-xl border border-slate-900/12 bg-white/80 px-3.5 py-2.5 text-sm dark:border-white/15 dark:bg-white/[0.06] dark:text-white"
              />
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                    {t('calendar.startAt')}
                  </label>
                  <GlassDatePicker
                    mode="datetime"
                    value={editStartAt}
                    onChange={setEditStartAt}
                    required
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                    {t('calendar.endAt')}
                  </label>
                  <GlassDatePicker
                    mode="datetime"
                    value={editEndAt}
                    onChange={setEditEndAt}
                  />
                </div>
              </div>
              <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={editAllDay}
                  onChange={(e) => setEditAllDay(e.target.checked)}
                  className="h-4 w-4 rounded accent-indigo-600"
                />
                {t('calendar.allDay')}
              </label>
              <input
                type="text"
                placeholder={t('calendar.location')}
                value={editLocation}
                onChange={(e) => setEditLocation(e.target.value)}
                className="w-full rounded-xl border border-slate-900/12 bg-white/80 px-3.5 py-2.5 text-sm dark:border-white/15 dark:bg-white/[0.06] dark:text-white"
              />
              <textarea
                rows={2}
                placeholder={t('calendar.notes')}
                value={editDescription}
                onChange={(e) => setEditDescription(e.target.value)}
                className="w-full rounded-xl border border-slate-900/12 bg-white/80 px-3.5 py-2 text-sm dark:border-white/15 dark:bg-white/[0.06] dark:text-white"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingEvent(null)}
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
        open={Boolean(deletingEvent)}
        title={t('calendar.deleteTitle')}
        description={t('calendar.confirmDelete', { title: deletingEvent?.title ?? '' })}
        confirmLabel={t('common.delete')}
        tone="danger"
        onConfirm={async () => {
          if (!familyId || !deletingEvent) return;
          try {
            await calendarApi.deleteEvent(familyId, deletingEvent.id);
            setDeletingEvent(null);
            await load();
            toast.push('success', t('calendar.deletedOk'));
          } catch (err) {
            toast.push('error', err instanceof Error ? err.message : t('family.actionError'));
          }
        }}
        onCancel={() => setDeletingEvent(null)}
      />
    </div>
  );
};
