import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ArrowRight,
  Calendar,
  Check,
  Crown,
  Home,
  Image as ImageIcon,
  Mail,
  Plus,
  Search,
  ShieldCheck,
  Ticket,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import {
  familyApi,
  type DashboardSummary,
  type FamilySummary,
  type InvitationItem,
  type UserProfile,
} from '../../services/authApi';
import { useActiveFamily } from '../../context/ActiveFamilyContext';
import { useToast } from '../../components/ToastProvider';

interface FamiliesPageProps {
  profile: UserProfile | null;
  summary: DashboardSummary | null;
  unreadCount: number;
  onFamiliesChanged?: () => void;
}

const COVER_ACCENTS = [
  'from-emerald-600/20 via-teal-500/12 to-sky-500/15 dark:from-emerald-500/20 dark:via-teal-500/12 dark:to-sky-500/15',
  'from-indigo-600/20 via-sky-500/12 to-teal-500/15 dark:from-indigo-500/20 dark:via-sky-500/12 dark:to-teal-500/15',
  'from-amber-500/20 via-orange-400/12 to-rose-400/15 dark:from-amber-500/20 dark:via-orange-500/12 dark:to-rose-500/15',
  'from-teal-600/20 via-emerald-500/12 to-indigo-500/15 dark:from-teal-500/20 dark:via-emerald-500/12 dark:to-indigo-500/15',
];

export const FamiliesPage: React.FC<FamiliesPageProps> = ({ onFamiliesChanged }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const toast = useToast();
  const { activeFamilyId, setActiveFamilyId } = useActiveFamily();

  const [families, setFamilies] = useState<FamilySummary[]>([]);
  const [brokenAvatars, setBrokenAvatars] = useState<Record<number, boolean>>({});
  const [pendingInvites, setPendingInvites] = useState<InvitationItem[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [creating, setCreating] = useState(false);

  const [showJoin, setShowJoin] = useState(false);
  const [joinType, setJoinType] = useState<'invite' | 'link'>('invite');
  const [inviteCode, setInviteCode] = useState('');
  const [joining, setJoining] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [list, invites] = await Promise.all([
        familyApi.list(),
        familyApi.listMyPendingInvitations(),
      ]);
      setFamilies(list);
      setPendingInvites(invites);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('family.loadError'));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    void load();
  }, [load]);

  const filteredFamilies = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return families;
    return families.filter(
      (f) => f.name.toLowerCase().includes(q) || (f.description ?? '').toLowerCase().includes(q)
    );
  }, [families, search]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setCreating(true);
    try {
      await familyApi.create({ name: name.trim(), description: description.trim() || null });
      setName('');
      setDescription('');
      setShowCreate(false);
      await load();
      onFamiliesChanged?.();
      toast.push('success', t('family.createdOk'));
    } catch (err) {
      toast.push('error', err instanceof Error ? err.message : t('family.createError'));
    } finally {
      setCreating(false);
    }
  };

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    const raw = inviteCode.trim();
    if (!raw) return;
    setJoining(true);
    try {
      if (joinType === 'link') {
        await familyApi.requestJoinViaLink(raw);
        toast.push('success', t('family.joinRequestSent'));
      } else {
        await familyApi.acceptInvitation(raw);
        toast.push('success', t('family.joinedOk'));
      }
      setInviteCode('');
      setShowJoin(false);
      await load();
      onFamiliesChanged?.();
    } catch (err) {
      toast.push('error', err instanceof Error ? err.message : t('family.joinError'));
    } finally {
      setJoining(false);
    }
  };

  const handleAcceptInvite = async (inv: InvitationItem) => {
    try {
      await familyApi.acceptInvitationById(inv.id);
      toast.push('success', t('family.joinedOk'));
      await load();
      onFamiliesChanged?.();
    } catch (err) {
      toast.push('error', err instanceof Error ? err.message : t('family.joinError'));
    }
  };

  const handleRejectInvite = async (inv: InvitationItem) => {
    try {
      await familyApi.rejectInvitationById(inv.id);
      toast.push('info', t('family.inviteDeclined'));
      await load();
    } catch (err) {
      toast.push('error', err instanceof Error ? err.message : t('family.actionError'));
    }
  };

  const openFamilyRoute = (famId: number, path: string) => {
    setActiveFamilyId(famId);
    navigate(path);
  };

  const roleLabel = (role: string) => {
    switch (role) {
      case 'OWNER':
        return t('family.roleOwner');
      case 'ADMIN':
        return t('family.roleAdmin');
      case 'VIEWER':
        return t('family.roleViewer');
      default:
        return t('family.roleMember');
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Clean Editorial Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
            <Home className="h-3.5 w-3.5" />
            <span>
              {families.length} {t('dashboard.families')}
            </span>
          </div>
          <h1 className="mt-2.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
            {t('appNav.families')}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {t('family.subtitle')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {families.length > 1 && (
            <div className="flex items-center gap-2 rounded-xl border border-slate-900/10 bg-white/75 px-3 py-2 backdrop-blur-md dark:border-white/12 dark:bg-white/[0.06]">
              <Search className="h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t('common.search', 'Tìm gia đình...')}
                className="w-36 bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-400 sm:w-44 dark:text-white"
              />
            </div>
          )}
          <button
            type="button"
            onClick={() => setShowJoin(true)}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-900/10 bg-white/80 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-white dark:border-white/12 dark:bg-white/[0.07] dark:text-slate-200 dark:hover:bg-white/12"
          >
            <Ticket className="h-4 w-4" />
            {t('family.joinWithCode')}
          </button>
          <button
            type="button"
            onClick={() => setShowCreate(true)}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-emerald-700/20 transition hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500"
          >
            <Plus className="h-4 w-4" />
            {t('family.createNew')}
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50/90 px-4 py-3 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-200">
          {error}
        </div>
      )}

      {/* Pending incoming invitations */}
      {pendingInvites.length > 0 && (
        <section className="app-glass-card overflow-hidden rounded-3xl border border-emerald-500/25 p-5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
              <Mail className="h-4 w-4" />
            </span>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              {t('family.pendingInvitesBanner', { count: pendingInvites.length })}
            </h2>
          </div>
          <div className="mt-3 divide-y divide-slate-900/[0.06] dark:divide-white/[0.08]">
            {pendingInvites.map((inv) => (
              <div
                key={inv.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-1 last:pb-0"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    {inv.familyName}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {inv.inviteMethod === 'USERNAME'
                      ? t('family.invitedViaUsername')
                      : t('family.invitedViaEmail')}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleRejectInvite(inv)}
                    className="cursor-pointer rounded-xl border border-slate-900/10 bg-white/70 px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-white dark:border-white/12 dark:bg-white/5 dark:text-slate-300"
                  >
                    {t('family.decline')}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAcceptInvite(inv)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-emerald-700 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-800"
                  >
                    <Check className="h-3.5 w-3.5" />
                    {t('family.accept')}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Family Workspace Cards */}
      {loading ? (
        <div className="grid gap-5 md:grid-cols-2">
          {[1, 2].map((n) => (
            <div key={n} className="app-glass-card h-60 animate-pulse rounded-3xl" />
          ))}
        </div>
      ) : filteredFamilies.length === 0 ? (
        <div className="app-glass-card rounded-3xl px-6 py-16 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/12 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300">
            <Users className="h-7 w-7" />
          </div>
          <h2 className="mt-4 text-lg font-semibold text-slate-900 dark:text-white">
            {t('family.emptyTitle')}
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-600 dark:text-slate-400">
            {t('family.emptyDesc')}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => setShowCreate(true)}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-800"
            >
              <Plus className="h-4 w-4" />
              {t('family.createNew')}
            </button>
            <button
              type="button"
              onClick={() => setShowJoin(true)}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-900/10 bg-white/75 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-white dark:border-white/12 dark:bg-white/[0.06] dark:text-slate-200"
            >
              <Ticket className="h-4 w-4" />
              {t('family.joinWithCode')}
            </button>
          </div>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {filteredFamilies.map((fam, idx) => {
            const isActive = Number(fam.id) === Number(activeFamilyId);
            const accent = COVER_ACCENTS[idx % COVER_ACCENTS.length];
            return (
              <article
                key={fam.id}
                className={`app-glass-card group overflow-hidden rounded-3xl transition duration-200 hover:-translate-y-0.5 ${
                  isActive
                    ? 'ring-2 ring-emerald-500 shadow-lg shadow-emerald-500/10 dark:ring-emerald-400'
                    : ''
                }`}
              >
                {/* Soft Glass Cover Strip */}
                <div className={`relative h-20 bg-gradient-to-r ${accent} px-5 pt-3.5`}>
                  <div className="flex items-start justify-end gap-1.5">
                    {isActive && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-0.5 text-[11px] font-semibold text-white shadow-sm">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-200" />
                        {t('family.activeBadge', 'Đang chọn')}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 rounded-full border border-white/40 bg-white/75 px-2.5 py-0.5 text-[11px] font-semibold text-slate-800 backdrop-blur-md dark:border-white/15 dark:bg-slate-900/65 dark:text-slate-100">
                      {fam.myRole === 'OWNER' && <Crown className="h-3 w-3 text-amber-500" />}
                      {roleLabel(fam.myRole)}
                    </span>
                    {fam.myIsAdmin && fam.myRole === 'OWNER' && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/25 bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-800 backdrop-blur-md dark:text-emerald-200">
                        <ShieldCheck className="h-3 w-3" />
                        {t('family.roleAdmin')}
                      </span>
                    )}
                  </div>
                </div>

                {/* Card Body */}
                <div className="relative z-10 px-5 pb-5">
                  <div className="-mt-8 flex items-end justify-between gap-3">
                    {fam.avatarUrl && !brokenAvatars[fam.id] ? (
                      <img
                        src={fam.avatarUrl}
                        alt={fam.name}
                        onError={() =>
                          setBrokenAvatars((prev) => ({ ...prev, [fam.id]: true }))
                        }
                        className="relative z-10 h-16 w-16 rounded-2xl border-2 border-white bg-white object-cover shadow-md dark:border-slate-900 dark:bg-slate-900"
                      />
                    ) : (
                      <div className="relative z-10 flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-white bg-gradient-to-br from-emerald-700 to-teal-600 text-xl font-bold text-white shadow-md dark:border-slate-900">
                        {fam.name.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-900/[0.07] bg-white/70 px-3 py-1 text-xs font-medium tabular-nums text-slate-600 dark:border-white/10 dark:bg-white/[0.06] dark:text-slate-300">
                      <Users className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                      {t('family.memberCount', { count: fam.memberCount })}
                    </span>
                  </div>

                  <div className="mt-3.5">
                    <h3 className="truncate text-lg font-bold text-slate-900 dark:text-white">
                      {fam.name}
                    </h3>
                    <p className="mt-1 line-clamp-2 min-h-[2.25rem] text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                      {fam.description || t('family.noDescription')}
                    </p>
                  </div>

                  {/* Quick Workspace Shortcuts */}
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-900/[0.06] pt-3.5 dark:border-white/[0.08]">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openFamilyRoute(fam.id, '/app/finance')}
                        title={t('appNav.finance')}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-slate-900/[0.07] bg-white/65 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-white dark:border-white/10 dark:bg-white/[0.05] dark:text-slate-300 dark:hover:bg-white/10"
                      >
                        <Wallet className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                        <span className="hidden sm:inline">{t('appNav.finance')}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openFamilyRoute(fam.id, '/app/calendar')}
                        title={t('appNav.calendar')}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-slate-900/[0.07] bg-white/65 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-white dark:border-white/10 dark:bg-white/[0.05] dark:text-slate-300 dark:hover:bg-white/10"
                      >
                        <Calendar className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
                        <span className="hidden sm:inline">{t('appNav.calendar')}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openFamilyRoute(fam.id, '/app/memories')}
                        title={t('appNav.memories')}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-slate-900/[0.07] bg-white/65 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-white dark:border-white/10 dark:bg-white/[0.05] dark:text-slate-300 dark:hover:bg-white/10"
                      >
                        <ImageIcon className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                        <span className="hidden sm:inline">{t('appNav.memories')}</span>
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {isActive ? (
                        <span className="inline-flex items-center gap-1 rounded-xl border border-emerald-600/30 bg-emerald-600/12 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:border-emerald-400/30 dark:text-emerald-300">
                          <Check className="h-3.5 w-3.5" />
                          {t('family.activeBadge', 'Đang chọn')}
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setActiveFamilyId(fam.id);
                            toast.push('info', t('overview.switchedFamily', { name: fam.name }));
                          }}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-emerald-600/25 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-500/20 dark:border-emerald-400/30 dark:text-emerald-300"
                        >
                          <Check className="h-3.5 w-3.5" />
                          {t('family.switchHere')}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => openFamilyRoute(fam.id, `/app/families/${fam.id}`)}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700 dark:bg-white/12 dark:hover:bg-emerald-600"
                      >
                        {t('family.manage', 'Quản lý')}
                        <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Create Family Modal */}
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
                {t('family.createNew')}
              </h2>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-900/5 dark:hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="mt-4 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  {t('family.nameLabel')}
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={150}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t('family.namePlaceholder')}
                  className="w-full rounded-xl border border-slate-900/12 bg-white/80 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 dark:border-white/15 dark:bg-white/[0.06] dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  {t('family.descLabel')}
                </label>
                <textarea
                  rows={3}
                  maxLength={1000}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={t('family.descPlaceholder')}
                  className="w-full rounded-xl border border-slate-900/12 bg-white/80 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 dark:border-white/15 dark:bg-white/[0.06] dark:text-white"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="rounded-xl border border-slate-900/10 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-900/5 dark:border-white/12 dark:text-slate-300"
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
                >
                  {creating ? t('family.creating') : t('family.createSubmit')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Join with Invite Code / Link Modal */}
      {showJoin && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-sm"
          onClick={() => setShowJoin(false)}
        >
          <div
            className="app-glass-popover w-full max-w-md rounded-3xl p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {t('family.joinWithCode')}
              </h2>
              <button
                type="button"
                onClick={() => setShowJoin(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-900/5 dark:hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-1.5 rounded-xl bg-slate-900/[0.05] p-1 dark:bg-white/[0.06]">
              <button
                type="button"
                onClick={() => setJoinType('invite')}
                className={`rounded-lg py-1.5 text-xs font-semibold transition ${
                  joinType === 'invite'
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {t('family.joinTabEmailCode')}
              </button>
              <button
                type="button"
                onClick={() => setJoinType('link')}
                className={`rounded-lg py-1.5 text-xs font-semibold transition ${
                  joinType === 'link'
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {t('family.joinTabLink')}
              </button>
            </div>
            <form onSubmit={handleJoin} className="mt-4 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  {joinType === 'link' ? t('family.linkCodeLabel') : t('family.emailCodeLabel')}
                </label>
                <input
                  type="text"
                  required
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value)}
                  placeholder={t('family.codePlaceholder')}
                  className="w-full rounded-xl border border-slate-900/12 bg-white/80 px-3.5 py-2.5 font-mono text-sm text-slate-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 dark:border-white/15 dark:bg-white/[0.06] dark:text-white"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowJoin(false)}
                  className="rounded-xl border border-slate-900/10 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-900/5 dark:border-white/12 dark:text-slate-300"
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={joining}
                  className="rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
                >
                  {joining ? t('family.joining') : t('family.joinSubmit')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
