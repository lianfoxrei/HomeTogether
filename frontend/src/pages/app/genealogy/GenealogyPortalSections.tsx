import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ArrowLeft,
  CalendarDays,
  Check,
  Copy,
  Crown,
  Eye,
  Film,
  FolderKanban,
  FolderPlus,
  Image as ImageIcon,
  KeyRound,
  Link as LinkIcon,
  MapPin,
  Newspaper,
  Pencil,
  Pin,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  Upload,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  genealogyApi,
  type GenealogyAccountMemberItem,
  type GenealogyCategoryItem,
  type GenealogyEventItem,
  type GenealogyInviteLinkItem,
  type GenealogyLibraryAlbumItem,
  type GenealogyLibraryItem,
  type GenealogyLinkRequestItem,
  type GenealogyPostItem,
  type PersonItem,
  type RelationshipItem,
  type TreeResponse,
} from '../../../services/heritageApi';
import { useToast } from '../../../components/ToastProvider';
import { ConfirmModal } from '../../../components/ConfirmModal';
import { GlassSelect } from '../../../components/GlassSelect';
import { GlassDatePicker } from '../../../components/GlassDatePicker';
import { PaginationBar } from '../../../components/PaginationBar';

export type PortalSection =
  | 'TREE'
  | 'PERSONS'
  | 'CATEGORIES'
  | 'POSTS'
  | 'EVENTS'
  | 'LIBRARY'
  | 'MEMBERS'
  | 'VOTES'
  | 'AUDIT'
  | 'TRASH';

interface Props {
  section: Exclude<PortalSection, 'TREE' | 'VOTES' | 'AUDIT' | 'TRASH'>;
  genealogyId: number;
  tree: TreeResponse;
  canEdit: boolean;
  isAdminOrOwner: boolean;
  categories: GenealogyCategoryItem[];
  posts: GenealogyPostItem[];
  events: GenealogyEventItem[];
  libraryAlbums: GenealogyLibraryAlbumItem[];
  library: GenealogyLibraryItem[];
  members: GenealogyAccountMemberItem[];
  linkRequests: GenealogyLinkRequestItem[];
  inviteCodes: GenealogyInviteLinkItem[];
  onReloadPortal: () => Promise<void>;
  onSelectPerson: (p: PersonItem) => void;
  onOpenAddPerson: () => void;
  onRequestDeletePerson: (p: PersonItem) => void;
}

const computeGenerations = (persons: PersonItem[], relationships: RelationshipItem[]): Map<number, number> => {
  const parentsOf = new Map<number, number[]>();
  for (const r of relationships) {
    if (r.relationshipType === 'PARENT') {
      const arr = parentsOf.get(r.relatedPersonId) ?? [];
      arr.push(r.personId);
      parentsOf.set(r.relatedPersonId, arr);
    }
  }
  const memo = new Map<number, number>();
  const visiting = new Set<number>();
  const getGen = (id: number): number => {
    if (memo.has(id)) return memo.get(id)!;
    if (visiting.has(id)) return 1;
    visiting.add(id);
    const parents = parentsOf.get(id) ?? [];
    const gen = parents.length === 0 ? 1 : Math.max(...parents.map(getGen)) + 1;
    visiting.delete(id);
    memo.set(id, gen);
    return gen;
  };
  for (const p of persons) getGen(p.id);
  return memo;
};

export const GenealogyPortalSections: React.FC<Props> = ({
  section,
  genealogyId,
  tree,
  canEdit,
  isAdminOrOwner,
  categories,
  posts,
  events,
  libraryAlbums,
  library,
  members,
  linkRequests,
  inviteCodes,
  onReloadPortal,
  onSelectPerson,
  onOpenAddPerson,
  onRequestDeletePerson,
}) => {
  const { t, i18n } = useTranslation();
  const { push } = useToast();

  // Persons table state
  const [personQuery, setPersonQuery] = useState('');
  const [personGender, setPersonGender] = useState('');
  const [personPage, setPersonPage] = useState(0);

  // Category modal state
  const [catModal, setCatModal] = useState<{ mode: 'create' | 'edit'; item?: GenealogyCategoryItem } | null>(null);
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catOrder, setCatOrder] = useState('0');
  const [deleteCat, setDeleteCat] = useState<GenealogyCategoryItem | null>(null);

  // Post state
  const [postQuery, setPostQuery] = useState('');
  const [postCatFilter, setPostCatFilter] = useState('');
  const [postPage, setPostPage] = useState(0);
  const [readingPost, setReadingPost] = useState<GenealogyPostItem | null>(null);
  const [postModal, setPostModal] = useState<{ mode: 'create' | 'edit'; item?: GenealogyPostItem } | null>(null);
  const [postTitle, setPostTitle] = useState('');
  const [postSummary, setPostSummary] = useState('');
  const [postContent, setPostContent] = useState('');
  const [postCategoryId, setPostCategoryId] = useState('');
  const [postStatus, setPostStatus] = useState<'PUBLISHED' | 'DRAFT'>('PUBLISHED');
  const [postPinned, setPostPinned] = useState(false);
  const [postCoverFile, setPostCoverFile] = useState<File | null>(null);
  const [deletePost, setDeletePost] = useState<GenealogyPostItem | null>(null);

  // Event state
  const [eventQuery, setEventQuery] = useState('');
  const [eventPage, setEventPage] = useState(0);
  const [eventModal, setEventModal] = useState<{ mode: 'create' | 'edit'; item?: GenealogyEventItem } | null>(null);
  const [evTitle, setEvTitle] = useState('');
  const [evDate, setEvDate] = useState('');
  const [evType, setEvType] = useState('ANNIVERSARY');
  const [evLocation, setEvLocation] = useState('');
  const [evDesc, setEvDesc] = useState('');
  const [deleteEvent, setDeleteEvent] = useState<GenealogyEventItem | null>(null);

  // Library Album + Media state
  const [selectedAlbumId, setSelectedAlbumId] = useState<number | null>(null);
  const [albumModal, setAlbumModal] = useState<{ mode: 'create' | 'edit'; item?: GenealogyLibraryAlbumItem } | null>(null);
  const [albumTitle, setAlbumTitle] = useState('');
  const [albumDesc, setAlbumDesc] = useState('');
  const [albumCoverUrl, setAlbumCoverUrl] = useState('');
  const [albumCoverFile, setAlbumCoverFile] = useState<File | null>(null);
  const [showAlbumCoverUrl, setShowAlbumCoverUrl] = useState(false);
  const [deleteAlbum, setDeleteAlbum] = useState<GenealogyLibraryAlbumItem | null>(null);
  const [transferOwnerId, setTransferOwnerId] = useState('');
  const [confirmTransferOwner, setConfirmTransferOwner] = useState(false);
  const [inviteTargetInput, setInviteTargetInput] = useState('');
  const [inviteRelationInput, setInviteRelationInput] = useState('');

  const [libFilter, setLibFilter] = useState<'ALL' | 'IMAGE' | 'VIDEO'>('ALL');
  const [libPage, setLibPage] = useState(0);
  const [libUploadOpen, setLibUploadOpen] = useState(false);
  const [libUploadMode, setLibUploadMode] = useState<'FILE' | 'URL'>('FILE');
  const [showLibUrlExpand, setShowLibUrlExpand] = useState(false);
  const [libFile, setLibFile] = useState<File | null>(null);
  const [libExternalUrl, setLibExternalUrl] = useState('');
  const [libExternalType, setLibExternalType] = useState<'IMAGE' | 'VIDEO'>('IMAGE');
  const [libTitle, setLibTitle] = useState('');
  const [libCaption, setLibCaption] = useState('');
  const [libDate, setLibDate] = useState('');
  const [libEdit, setLibEdit] = useState<GenealogyLibraryItem | null>(null);
  const [lightbox, setLightbox] = useState<GenealogyLibraryItem | null>(null);
  const [deleteLib, setDeleteLib] = useState<GenealogyLibraryItem | null>(null);

  // Members / Family link & Invite Code state
  const [memberQuery, setMemberQuery] = useState('');
  const [memberPage, setMemberPage] = useState(0);
  const [inviteDays, setInviteDays] = useState('7');
  const [inviteMaxUses, setInviteMaxUses] = useState('10');
  const [unlinkTarget, setUnlinkTarget] = useState<{ familyId: number; name: string } | null>(null);

  const [busy, setBusy] = useState(false);

  const genMap = useMemo(() => computeGenerations(tree.persons, tree.relationships), [tree.persons, tree.relationships]);

  const fmtDate = (d: string | null) => {
    if (!d) return '—';
    try {
      return new Intl.DateTimeFormat(i18n.language, { dateStyle: 'medium' }).format(new Date(d));
    } catch {
      return d;
    }
  };

  // ==================== 1. PERSONS DIRECTORY ====================
  if (section === 'PERSONS') {
    const filtered = tree.persons.filter((p) => {
      if (personGender && p.gender !== personGender) return false;
      if (personQuery.trim()) {
        const q = personQuery.toLowerCase();
        const hay = `${p.fullName} ${p.alternateName ?? ''} ${p.birthPlace ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    const pageSize = 10;
    const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
    const safePage = Math.min(personPage, totalPages - 1);
    const slice = filtered.slice(safePage * pageSize, (safePage + 1) * pageSize);

    return (
      <div className="space-y-4">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
            <div className="relative w-full sm:w-56">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={personQuery}
                onChange={(e) => {
                  setPersonQuery(e.target.value);
                  setPersonPage(0);
                }}
                placeholder={t('genealogy.portalSearchPerson')}
                className="app-glass-input w-full rounded-xl py-2 pr-3 pl-9 text-xs"
              />
            </div>
            <GlassSelect
              value={personGender}
              onChange={(v) => {
                setPersonGender(v);
                setPersonPage(0);
              }}
              size="sm"
              className="w-full sm:w-36"
              options={[
                { value: '', label: t('genealogy.portalAllGenders') },
                { value: 'MALE', label: t('genealogy.genderMale') },
                { value: 'FEMALE', label: t('genealogy.genderFemale') },
                { value: 'UNKNOWN', label: t('genealogy.genderUnknown') },
              ]}
            />
          </div>
          {canEdit && (
            <button
              type="button"
              onClick={onOpenAddPerson}
              className="inline-flex min-h-[38px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-700 sm:min-h-0 sm:w-auto"
            >
              <UserPlus className="h-3.5 w-3.5" />
              {t('genealogy.addPerson')}
            </button>
          )}
        </div>

        {/* Mobile Card List (no horizontal scroll) */}
        <div className="space-y-2.5 md:hidden">
          {slice.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300/70 p-8 text-center text-xs text-slate-500 dark:border-white/15">
              {t('genealogy.portalEmptyPersons')}
            </div>
          ) : (
            slice.map((p) => (
              <div
                key={p.id}
                onClick={() => onSelectPerson(p)}
                className="app-glass-card flex cursor-pointer items-center justify-between gap-3 rounded-2xl p-3.5 active:scale-[0.99]"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-md bg-emerald-500/12 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                      {t('genealogy.portalGenLabel', { gen: genMap.get(p.id) ?? 1 })}
                    </span>
                    <p className="truncate text-sm font-bold text-slate-900 dark:text-white">{p.fullName}</p>
                  </div>
                  {p.alternateName && <p className="truncate text-[11px] italic text-amber-800/80 dark:text-amber-300/80">{p.alternateName}</p>}
                  <p className="mt-1 text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                    {p.birthDate || '?'} {p.living ? '' : `– ${p.deathDate || '?'}`}
                    {p.birthPlace ? ` · ${p.birthPlace}` : ''}
                  </p>
                </div>
                {isAdminOrOwner && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onRequestDeletePerson(p);
                    }}
                    className="cursor-pointer rounded-xl p-2 text-rose-600 hover:bg-rose-500/10"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            ))
          )}
        </div>

        {/* Desktop Table */}
        <div className="hidden overflow-x-auto rounded-2xl border border-slate-200/70 bg-white/60 md:block dark:border-white/10 dark:bg-white/[0.03]">
          <table className="w-full min-w-[640px] text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200/80 text-slate-500 dark:border-white/10 dark:text-slate-400">
                <th className="px-4 py-3 font-semibold">{t('genealogy.portalGenCol')}</th>
                <th className="px-4 py-3 font-semibold">{t('genealogy.personName')}</th>
                <th className="px-4 py-3 font-semibold">{t('genealogy.portalGenderCol')}</th>
                <th className="px-4 py-3 font-semibold">{t('genealogy.portalBirthDeathCol')}</th>
                <th className="px-4 py-3 font-semibold">{t('genealogy.birthPlace')}</th>
                <th className="px-4 py-3 text-right font-semibold">{t('genealogy.portalActionsCol')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/50 dark:divide-white/5">
              {slice.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                    {t('genealogy.portalEmptyPersons')}
                  </td>
                </tr>
              ) : (
                slice.map((p) => (
                  <tr
                    key={p.id}
                    className="transition hover:bg-emerald-500/[0.05] dark:hover:bg-white/[0.03]"
                  >
                    <td className="px-4 py-3">
                      <span className="rounded-lg bg-emerald-500/12 px-2 py-0.5 font-semibold text-emerald-700 dark:text-emerald-300">
                        {t('genealogy.portalGenLabel', { gen: genMap.get(p.id) ?? 1 })}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => onSelectPerson(p)}
                        className="cursor-pointer text-left font-semibold text-slate-900 hover:text-emerald-700 dark:text-white dark:hover:text-emerald-300"
                      >
                        {p.fullName}
                      </button>
                      {p.alternateName && (
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">{p.alternateName}</p>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                      {p.gender === 'MALE'
                        ? t('genealogy.genderMale')
                        : p.gender === 'FEMALE'
                          ? t('genealogy.genderFemale')
                          : t('genealogy.genderUnknown')}
                    </td>
                    <td className="px-4 py-3 text-slate-600 tabular-nums dark:text-slate-300">
                      {p.birthDate || '?'} {p.living ? '' : `– ${p.deathDate || '?'}`}
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{p.birthPlace || '—'}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onSelectPerson(p)}
                          title={t('genealogy.portalInspect')}
                          className="cursor-pointer rounded-lg p-1.5 text-slate-500 hover:bg-slate-900/5 hover:text-emerald-700 dark:hover:bg-white/10 dark:hover:text-emerald-300"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>
                        {isAdminOrOwner && (
                          <button
                            type="button"
                            onClick={() => onRequestDeletePerson(p)}
                            title={t('common.delete')}
                            className="cursor-pointer rounded-lg p-1.5 text-slate-500 hover:bg-rose-500/10 hover:text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <PaginationBar page={safePage} totalPages={totalPages} totalItems={filtered.length} onPageChange={setPersonPage} />
      </div>
    );
  }

  // ==================== 2. CATEGORIES ====================
  if (section === 'CATEGORIES') {
    const saveCategory = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!catName.trim() || !catModal) return;
      setBusy(true);
      try {
        const payload = { name: catName.trim(), description: catDesc.trim() || undefined, sortOrder: Number(catOrder) || 0 };
        if (catModal.mode === 'create') {
          await genealogyApi.createCategory(genealogyId, payload);
          push('success', t('genealogy.portalCategoryCreated'));
        } else if (catModal.item) {
          await genealogyApi.updateCategory(genealogyId, catModal.item.id, payload);
          push('success', t('genealogy.portalCategoryUpdated'));
        }
        setCatModal(null);
        await onReloadPortal();
      } catch (err) {
        push('error', err instanceof Error ? err.message : t('common.errorGeneric'));
      } finally {
        setBusy(false);
      }
    };

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-slate-500 dark:text-slate-400">{t('genealogy.portalCategoriesHint')}</p>
          {isAdminOrOwner && (
            <button
              type="button"
              onClick={() => {
                setCatName('');
                setCatDesc('');
                setCatOrder(String(categories.length + 1));
                setCatModal({ mode: 'create' });
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700"
            >
              <Plus className="h-3.5 w-3.5" />
              {t('genealogy.portalAddCategory')}
            </button>
          )}
        </div>

        {categories.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300/70 p-10 text-center text-sm text-slate-500 dark:border-white/15">
            {t('genealogy.portalEmptyCategories')}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((c) => (
              <div
                key={c.id}
                className="app-glass-card flex flex-col justify-between gap-3 rounded-2xl p-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-700 dark:text-emerald-300">
                        <FolderKanban className="h-4 w-4" />
                      </span>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">{c.name}</h3>
                    </div>
                    <span className="rounded-full bg-slate-900/5 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-white/10 dark:text-slate-300">
                      {t('genealogy.portalPostCount', { count: c.postCount })}
                    </span>
                  </div>
                  {c.description && (
                    <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">{c.description}</p>
                  )}
                </div>
                {isAdminOrOwner && (
                  <div className="flex items-center justify-end gap-1.5 border-t border-slate-200/60 pt-2.5 dark:border-white/10">
                    <button
                      type="button"
                      onClick={() => {
                        setCatName(c.name);
                        setCatDesc(c.description || '');
                        setCatOrder(String(c.sortOrder));
                        setCatModal({ mode: 'edit', item: c });
                      }}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-900/5 dark:text-slate-300 dark:hover:bg-white/10"
                    >
                      <Pencil className="h-3 w-3" />
                      {t('common.edit')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteCat(c)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-rose-600 hover:bg-rose-500/10 dark:text-rose-400"
                    >
                      <Trash2 className="h-3 w-3" />
                      {t('common.delete')}
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {catModal && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs" onClick={() => setCatModal(null)}>
            <form onSubmit={saveCategory} onClick={(e) => e.stopPropagation()} className="app-glass-popover w-full max-w-md space-y-4 rounded-3xl p-6">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {catModal.mode === 'create' ? t('genealogy.portalAddCategory') : t('genealogy.portalEditCategory')}
                </h3>
                <button type="button" onClick={() => setCatModal(null)} className="cursor-pointer rounded-lg p-1 text-slate-400 hover:bg-slate-900/5">
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="space-y-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">{t('genealogy.portalCategoryName')}</label>
                  <input required value={catName} onChange={(e) => setCatName(e.target.value)} className="app-glass-input w-full rounded-xl px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">{t('genealogy.portalDescription')}</label>
                  <textarea rows={3} value={catDesc} onChange={(e) => setCatDesc(e.target.value)} className="app-glass-input w-full rounded-xl px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">{t('genealogy.portalSortOrder')}</label>
                  <input type="number" value={catOrder} onChange={(e) => setCatOrder(e.target.value)} className="app-glass-input w-28 rounded-xl px-3 py-2 text-sm" />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setCatModal(null)} className="cursor-pointer rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
                  {t('common.cancel')}
                </button>
                <button type="submit" disabled={busy} className="cursor-pointer rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50">
                  {t('common.save')}
                </button>
              </div>
            </form>
          </div>
        )}

        <ConfirmModal
          open={deleteCat !== null}
          title={t('genealogy.portalDeleteCategoryTitle')}
          description={t('genealogy.portalDeleteCategoryDesc', { name: deleteCat?.name ?? '' })}
          tone="danger"
          loading={busy}
          onCancel={() => setDeleteCat(null)}
          onConfirm={async () => {
            if (!deleteCat) return;
            setBusy(true);
            try {
              await genealogyApi.deleteCategory(genealogyId, deleteCat.id);
              push('success', t('genealogy.portalCategoryDeleted'));
              setDeleteCat(null);
              await onReloadPortal();
            } catch (err) {
              push('error', err instanceof Error ? err.message : t('common.errorGeneric'));
            } finally {
              setBusy(false);
            }
          }}
        />
      </div>
    );
  }

  // ==================== 3. POSTS ====================
  if (section === 'POSTS') {
    const filtered = posts.filter((p) => {
      if (postCatFilter && String(p.categoryId ?? '') !== postCatFilter) return false;
      if (postQuery.trim()) {
        const q = postQuery.toLowerCase();
        if (!`${p.title} ${p.summary ?? ''} ${p.content}`.toLowerCase().includes(q)) return false;
      }
      return true;
    });
    const pageSize = 9;
    const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
    const safePage = Math.min(postPage, totalPages - 1);
    const slice = filtered.slice(safePage * pageSize, (safePage + 1) * pageSize);

    const openCreatePost = () => {
      setPostTitle('');
      setPostSummary('');
      setPostContent('');
      setPostCategoryId(categories[0] ? String(categories[0].id) : '');
      setPostStatus('PUBLISHED');
      setPostPinned(false);
      setPostCoverFile(null);
      setPostModal({ mode: 'create' });
    };

    const openEditPost = (p: GenealogyPostItem) => {
      setReadingPost(null);
      setPostTitle(p.title);
      setPostSummary(p.summary || '');
      setPostContent(p.content);
      setPostCategoryId(p.categoryId ? String(p.categoryId) : '');
      setPostStatus(p.status);
      setPostPinned(p.pinned);
      setPostCoverFile(null);
      setPostModal({ mode: 'edit', item: p });
    };

    const savePost = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!postTitle.trim() || !postContent.trim() || !postModal) return;
      setBusy(true);
      try {
        const payload = {
          categoryId: postCategoryId ? Number(postCategoryId) : null,
          title: postTitle.trim(),
          summary: postSummary.trim() || undefined,
          content: postContent.trim(),
          status: postStatus,
          pinned: postPinned,
        };
        let saved: GenealogyPostItem;
        if (postModal.mode === 'create') {
          saved = await genealogyApi.createPost(genealogyId, payload);
          push('success', t('genealogy.portalPostCreated'));
        } else {
          saved = await genealogyApi.updatePost(genealogyId, postModal.item!.id, payload);
          push('success', t('genealogy.portalPostUpdated'));
        }
        if (postCoverFile) {
          await genealogyApi.uploadPostCover(genealogyId, saved.id, postCoverFile);
        }
        setPostModal(null);
        await onReloadPortal();
      } catch (err) {
        push('error', err instanceof Error ? err.message : t('common.errorGeneric'));
      } finally {
        setBusy(false);
      }
    };

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={postQuery}
                onChange={(e) => {
                  setPostQuery(e.target.value);
                  setPostPage(0);
                }}
                placeholder={t('genealogy.portalSearchPost')}
                className="app-glass-input w-56 rounded-xl py-2 pr-3 pl-9 text-xs"
              />
            </div>
            <GlassSelect
              value={postCatFilter}
              onChange={(v) => {
                setPostCatFilter(v);
                setPostPage(0);
              }}
              size="sm"
              className="w-44"
              options={[
                { value: '', label: t('genealogy.portalAllCategories') },
                ...categories.map((c) => ({ value: String(c.id), label: c.name })),
              ]}
            />
          </div>
          {canEdit && (
            <button
              type="button"
              onClick={openCreatePost}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700"
            >
              <Plus className="h-3.5 w-3.5" />
              {t('genealogy.portalAddPost')}
            </button>
          )}
        </div>

        {slice.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300/70 p-10 text-center text-sm text-slate-500 dark:border-white/15">
            {t('genealogy.portalEmptyPosts')}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {slice.map((p) => (
              <article
                key={p.id}
                onClick={() => setReadingPost(p)}
                className="app-glass-card group flex cursor-pointer flex-col overflow-hidden rounded-2xl transition hover:-translate-y-0.5 hover:shadow-lg"
              >
                <div className="relative h-40 w-full overflow-hidden bg-gradient-to-br from-emerald-600/20 via-teal-500/15 to-amber-400/20">
                  {p.coverUrl ? (
                    <img src={p.coverUrl} alt={p.title} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                  ) : (
                    <div className="flex h-full items-center justify-center text-emerald-700/40 dark:text-emerald-300/30">
                      <Newspaper className="h-10 w-10" />
                    </div>
                  )}
                  <div className="absolute top-2.5 left-2.5 flex flex-wrap gap-1.5">
                    {p.pinned && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/90 px-2 py-0.5 text-[10px] font-bold text-white shadow-xs">
                        <Pin className="h-2.5 w-2.5" />
                        {t('genealogy.portalPinned')}
                      </span>
                    )}
                    {p.status === 'DRAFT' && (
                      <span className="rounded-full bg-slate-900/75 px-2 py-0.5 text-[10px] font-semibold text-white">
                        {t('genealogy.portalDraft')}
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    {p.categoryName && (
                      <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">{p.categoryName}</span>
                    )}
                    <h3 className="mt-1 line-clamp-2 text-sm font-bold text-slate-900 dark:text-white">{p.title}</h3>
                    {p.summary && (
                      <p className="mt-1.5 line-clamp-2 text-xs text-slate-600 dark:text-slate-300">{p.summary}</p>
                    )}
                  </div>
                  <div className="mt-3 flex items-center justify-between border-t border-slate-200/60 pt-2.5 text-[11px] text-slate-500 dark:border-white/10 dark:text-slate-400">
                    <span>{p.authorName}</span>
                    <span>{fmtDate(p.createdAt)}</span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
        <PaginationBar page={safePage} totalPages={totalPages} totalItems={filtered.length} onPageChange={setPostPage} />

        {/* Reader Modal */}
        {readingPost && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-xs" onClick={() => setReadingPost(null)}>
            <div onClick={(e) => e.stopPropagation()} className="app-glass-popover max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-3xl p-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  {readingPost.categoryName && (
                    <span className="rounded-full bg-emerald-500/12 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                      {readingPost.categoryName}
                    </span>
                  )}
                  <h2 className="mt-2 text-xl font-bold text-slate-900 dark:text-white">{readingPost.title}</h2>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {readingPost.authorName} · {fmtDate(readingPost.createdAt)}
                  </p>
                </div>
                <button type="button" onClick={() => setReadingPost(null)} className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-slate-900/5">
                  <X className="h-4 w-4" />
                </button>
              </div>
              {readingPost.coverUrl && (
                <img src={readingPost.coverUrl} alt={readingPost.title} className="mt-4 max-h-72 w-full rounded-2xl object-cover" />
              )}
              <div className="mt-4 whitespace-pre-line text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                {readingPost.content}
              </div>
              {(canEdit || isAdminOrOwner) && (
                <div className="mt-6 flex justify-end gap-2 border-t border-slate-200/70 pt-4 dark:border-white/10">
                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => openEditPost(readingPost)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-900/5 dark:border-white/15 dark:text-slate-200"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      {t('common.edit')}
                    </button>
                  )}
                  {isAdminOrOwner && (
                    <button
                      type="button"
                      onClick={() => {
                        setDeletePost(readingPost);
                        setReadingPost(null);
                      }}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      {t('common.delete')}
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Create/Edit Post Modal */}
        {postModal && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-xs" onClick={() => setPostModal(null)}>
            <form onSubmit={savePost} onClick={(e) => e.stopPropagation()} className="app-glass-popover max-h-[88vh] w-full max-w-xl space-y-4 overflow-y-auto rounded-3xl p-6">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {postModal.mode === 'create' ? t('genealogy.portalAddPost') : t('genealogy.portalEditPost')}
                </h3>
                <button type="button" onClick={() => setPostModal(null)} className="cursor-pointer rounded-lg p-1 text-slate-400">
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="space-y-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">{t('genealogy.portalPostTitle')}</label>
                  <input required value={postTitle} onChange={(e) => setPostTitle(e.target.value)} className="app-glass-input w-full rounded-xl px-3 py-2 text-sm" />
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">{t('genealogy.tabCategories')}</label>
                    <GlassSelect
                      value={postCategoryId}
                      onChange={setPostCategoryId}
                      size="sm"
                      options={[
                        { value: '', label: '—' },
                        ...categories.map((c) => ({ value: String(c.id), label: c.name })),
                      ]}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">{t('genealogy.portalPostStatus')}</label>
                    <GlassSelect
                      value={postStatus}
                      onChange={(v) => setPostStatus(v as 'PUBLISHED' | 'DRAFT')}
                      size="sm"
                      options={[
                        { value: 'PUBLISHED', label: t('genealogy.portalPublished') },
                        { value: 'DRAFT', label: t('genealogy.portalDraft') },
                      ]}
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">{t('genealogy.portalPostSummary')}</label>
                  <input value={postSummary} onChange={(e) => setPostSummary(e.target.value)} className="app-glass-input w-full rounded-xl px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">{t('genealogy.portalPostContent')}</label>
                  <textarea required rows={6} value={postContent} onChange={(e) => setPostContent(e.target.value)} className="app-glass-input w-full rounded-xl px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">{t('genealogy.portalCoverImage')}</label>
                  <input type="file" accept="image/*" onChange={(e) => setPostCoverFile(e.target.files?.[0] ?? null)} className="block w-full text-xs text-slate-500" />
                </div>
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300">
                  <input type="checkbox" checked={postPinned} onChange={(e) => setPostPinned(e.target.checked)} className="h-4 w-4 rounded accent-emerald-600" />
                  {t('genealogy.portalPinPost')}
                </label>
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setPostModal(null)} className="cursor-pointer rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
                  {t('common.cancel')}
                </button>
                <button type="submit" disabled={busy} className="cursor-pointer rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50">
                  {t('common.save')}
                </button>
              </div>
            </form>
          </div>
        )}

        <ConfirmModal
          open={deletePost !== null}
          title={t('genealogy.portalDeletePostTitle')}
          description={t('genealogy.portalDeletePostDesc', { title: deletePost?.title ?? '' })}
          tone="danger"
          loading={busy}
          onCancel={() => setDeletePost(null)}
          onConfirm={async () => {
            if (!deletePost) return;
            setBusy(true);
            try {
              await genealogyApi.deletePost(genealogyId, deletePost.id);
              push('success', t('genealogy.portalPostDeleted'));
              setDeletePost(null);
              await onReloadPortal();
            } catch (err) {
              push('error', err instanceof Error ? err.message : t('common.errorGeneric'));
            } finally {
              setBusy(false);
            }
          }}
        />
      </div>
    );
  }

  // ==================== 4. EVENTS ====================
  if (section === 'EVENTS') {
    const filtered = events.filter((ev) => {
      if (!eventQuery.trim()) return true;
      return `${ev.title} ${ev.location ?? ''} ${ev.description ?? ''}`.toLowerCase().includes(eventQuery.toLowerCase());
    });
    const pageSize = 10;
    const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
    const safePage = Math.min(eventPage, totalPages - 1);
    const slice = filtered.slice(safePage * pageSize, (safePage + 1) * pageSize);

    const saveEvent = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!evTitle.trim() || !eventModal) return;
      setBusy(true);
      try {
        const payload = {
          title: evTitle.trim(),
          eventDate: evDate || undefined,
          eventType: evType,
          location: evLocation.trim() || undefined,
          description: evDesc.trim() || undefined,
        };
        if (eventModal.mode === 'create') {
          await genealogyApi.createEvent(genealogyId, payload);
          push('success', t('genealogy.eventCreated'));
        } else {
          await genealogyApi.updateEvent(genealogyId, eventModal.item!.id, payload);
          push('success', t('genealogy.portalEventUpdated'));
        }
        setEventModal(null);
        await onReloadPortal();
      } catch (err) {
        push('error', err instanceof Error ? err.message : t('common.errorGeneric'));
      } finally {
        setBusy(false);
      }
    };

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={eventQuery}
              onChange={(e) => {
                setEventQuery(e.target.value);
                setEventPage(0);
              }}
              placeholder={t('genealogy.portalSearchEvent')}
              className="app-glass-input w-56 rounded-xl py-2 pr-3 pl-9 text-xs"
            />
          </div>
          {canEdit && (
            <button
              type="button"
              onClick={() => {
                setEvTitle('');
                setEvDate('');
                setEvType('ANNIVERSARY');
                setEvLocation('');
                setEvDesc('');
                setEventModal({ mode: 'create' });
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700"
            >
              <Plus className="h-3.5 w-3.5" />
              {t('genealogy.addEvent')}
            </button>
          )}
        </div>

        {slice.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300/70 p-10 text-center text-sm text-slate-500 dark:border-white/15">
            {t('genealogy.noEvents')}
          </div>
        ) : (
          <div className="space-y-3">
            {slice.map((ev) => (
              <div key={ev.id} className="app-glass-card flex flex-wrap items-start justify-between gap-3 rounded-2xl p-4">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-700 dark:text-amber-300">
                    <CalendarDays className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">{ev.title}</h3>
                    <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                      <span>{fmtDate(ev.eventDate)}</span>
                      {ev.location && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3 w-3" />
                          {ev.location}
                        </span>
                      )}
                    </div>
                    {ev.description && <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300">{ev.description}</p>}
                  </div>
                </div>
                {(canEdit || isAdminOrOwner) && (
                  <div className="flex items-center gap-1">
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => {
                          setEvTitle(ev.title);
                          setEvDate(ev.eventDate || '');
                          setEvType(ev.eventType || 'ANNIVERSARY');
                          setEvLocation(ev.location || '');
                          setEvDesc(ev.description || '');
                          setEventModal({ mode: 'edit', item: ev });
                        }}
                        className="cursor-pointer rounded-lg p-1.5 text-slate-500 hover:bg-slate-900/5 hover:text-emerald-700"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                    )}
                    {isAdminOrOwner && (
                      <button
                        type="button"
                        onClick={() => setDeleteEvent(ev)}
                        className="cursor-pointer rounded-lg p-1.5 text-slate-500 hover:bg-rose-500/10 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
        <PaginationBar page={safePage} totalPages={totalPages} totalItems={filtered.length} onPageChange={setEventPage} />

        {eventModal && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-xs" onClick={() => setEventModal(null)}>
            <form onSubmit={saveEvent} onClick={(e) => e.stopPropagation()} className="app-glass-popover w-full max-w-md space-y-4 rounded-3xl p-6">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {eventModal.mode === 'create' ? t('genealogy.addEvent') : t('genealogy.portalEditEvent')}
                </h3>
                <button type="button" onClick={() => setEventModal(null)} className="cursor-pointer rounded-lg p-1 text-slate-400">
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="space-y-3">
                <input required value={evTitle} onChange={(e) => setEvTitle(e.target.value)} placeholder={t('genealogy.eventTitlePlaceholder')} className="app-glass-input w-full rounded-xl px-3 py-2 text-sm" />
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <GlassDatePicker value={evDate} onChange={setEvDate} />
                  <input value={evLocation} onChange={(e) => setEvLocation(e.target.value)} placeholder={t('genealogy.eventLocationPlaceholder')} className="app-glass-input w-full rounded-xl px-3 py-2 text-sm" />
                </div>
                <textarea rows={3} value={evDesc} onChange={(e) => setEvDesc(e.target.value)} placeholder={t('genealogy.portalDescription')} className="app-glass-input w-full rounded-xl px-3 py-2 text-sm" />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setEventModal(null)} className="cursor-pointer rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
                  {t('common.cancel')}
                </button>
                <button type="submit" disabled={busy} className="cursor-pointer rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50">
                  {t('common.save')}
                </button>
              </div>
            </form>
          </div>
        )}

        <ConfirmModal
          open={deleteEvent !== null}
          title={t('genealogy.portalDeleteEventTitle')}
          description={t('genealogy.portalDeleteEventDesc', { title: deleteEvent?.title ?? '' })}
          tone="danger"
          loading={busy}
          onCancel={() => setDeleteEvent(null)}
          onConfirm={async () => {
            if (!deleteEvent) return;
            setBusy(true);
            try {
              await genealogyApi.deleteEvent(genealogyId, deleteEvent.id);
              push('success', t('genealogy.portalEventDeleted'));
              setDeleteEvent(null);
              await onReloadPortal();
            } catch (err) {
              push('error', err instanceof Error ? err.message : t('common.errorGeneric'));
            } finally {
              setBusy(false);
            }
          }}
        />
      </div>
    );
  }

  // ==================== 5. LIBRARY (ALBUMS -> PHOTOS & VIDEOS + URL PASTE) ====================
  if (section === 'LIBRARY') {
    const activeAlbum = selectedAlbumId !== null ? libraryAlbums.find((a) => a.id === selectedAlbumId) ?? null : null;
    const albumItems = activeAlbum ? library.filter((i) => i.albumId === activeAlbum.id) : library;
    const filtered = albumItems.filter((i) => libFilter === 'ALL' || i.mediaType === libFilter);
    const pageSize = 12;
    const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
    const safePage = Math.min(libPage, totalPages - 1);
    const slice = filtered.slice(safePage * pageSize, (safePage + 1) * pageSize);

    const handleSaveAlbum = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!albumTitle.trim() || !albumModal) return;
      setBusy(true);
      try {
        let saved: GenealogyLibraryAlbumItem;
        if (albumModal.mode === 'create') {
          saved = await genealogyApi.createLibraryAlbum(genealogyId, {
            title: albumTitle.trim(),
            description: albumDesc.trim() || undefined,
            coverUrl: albumCoverUrl.trim() || undefined,
          });
          push('success', t('genealogy.albumCreated'));
        } else {
          saved = await genealogyApi.updateLibraryAlbum(genealogyId, albumModal.item!.id, {
            title: albumTitle.trim(),
            description: albumDesc.trim() || undefined,
            coverUrl: albumCoverUrl.trim(),
          });
          push('success', t('genealogy.albumUpdated'));
        }
        if (albumCoverFile) {
          await genealogyApi.uploadLibraryAlbumCover(genealogyId, saved.id, albumCoverFile);
        }
        setAlbumModal(null);
        setAlbumCoverFile(null);
        await onReloadPortal();
      } catch (err) {
        push('error', err instanceof Error ? err.message : t('common.errorGeneric'));
      } finally {
        setBusy(false);
      }
    };

    const handleUpload = async (e: React.FormEvent) => {
      e.preventDefault();
      setBusy(true);
      try {
        if (libUploadMode === 'FILE') {
          if (!libFile) return;
          await genealogyApi.uploadLibraryItem(genealogyId, libFile, {
            albumId: activeAlbum?.id,
            title: libTitle.trim() || undefined,
            caption: libCaption.trim() || undefined,
            takenDate: libDate || undefined,
          });
        } else {
          if (!libExternalUrl.trim() || !libTitle.trim()) return;
          await genealogyApi.addLibraryItemByUrl(genealogyId, {
            albumId: activeAlbum?.id,
            title: libTitle.trim(),
            caption: libCaption.trim() || undefined,
            mediaUrl: libExternalUrl.trim(),
            mediaType: libExternalType,
            takenDate: libDate || undefined,
          });
        }
        push('success', t('genealogy.portalLibraryUploaded'));
        setLibUploadOpen(false);
        setLibFile(null);
        setLibExternalUrl('');
        setLibTitle('');
        setLibCaption('');
        setLibDate('');
        await onReloadPortal();
      } catch (err) {
        push('error', err instanceof Error ? err.message : t('common.errorGeneric'));
      } finally {
        setBusy(false);
      }
    };

    const handleUpdateLib = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!libEdit) return;
      setBusy(true);
      try {
        await genealogyApi.updateLibraryItem(genealogyId, libEdit.id, {
          title: libTitle.trim() || undefined,
          caption: libCaption.trim() || undefined,
          takenDate: libDate || undefined,
        });
        push('success', t('genealogy.portalLibraryUpdated'));
        setLibEdit(null);
        await onReloadPortal();
      } catch (err) {
        push('error', err instanceof Error ? err.message : t('common.errorGeneric'));
      } finally {
        setBusy(false);
      }
    };

    return (
      <div className="space-y-4">
        {!activeAlbum ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-slate-500 dark:text-slate-400">{t('genealogy.albumListHint')}</p>
              {canEdit && (
                <button
                  type="button"
                  onClick={() => {
                    setAlbumTitle('');
                    setAlbumDesc('');
                    setAlbumCoverUrl('');
                    setAlbumCoverFile(null);
                    setShowAlbumCoverUrl(false);
                    setAlbumModal({ mode: 'create' });
                  }}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700"
                >
                  <FolderPlus className="h-3.5 w-3.5" />
                  {t('genealogy.createAlbum')}
                </button>
              )}
            </div>

            {libraryAlbums.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300/70 p-10 text-center text-sm text-slate-500 dark:border-white/15">
                {t('genealogy.emptyAlbums')}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {libraryAlbums.map((alb) => (
                  <div
                    key={alb.id}
                    onClick={() => {
                      setSelectedAlbumId(alb.id);
                      setLibPage(0);
                    }}
                    className="app-glass-card group flex cursor-pointer flex-col overflow-hidden rounded-2xl transition hover:-translate-y-0.5 hover:shadow-lg"
                  >
                    <div className="relative aspect-[16/10] w-full overflow-hidden bg-gradient-to-br from-emerald-600/20 via-teal-500/15 to-amber-400/20">
                      {alb.coverUrl ? (
                        <img src={alb.coverUrl} alt={alb.title} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                      ) : (
                        <div className="flex h-full items-center justify-center text-emerald-700/40 dark:text-emerald-300/30">
                          <ImageIcon className="h-10 w-10" />
                        </div>
                      )}
                      <span className="absolute right-2.5 bottom-2.5 rounded-full bg-slate-950/70 px-2.5 py-0.5 text-[11px] font-semibold text-white backdrop-blur-xs">
                        {alb.itemCount} {t('genealogy.albumMediaCount')}
                      </span>
                    </div>
                    <div className="flex flex-1 flex-col justify-between p-4">
                      <div>
                        <h3 className="truncate text-sm font-bold text-slate-900 dark:text-white">{alb.title}</h3>
                        {alb.description && (
                          <p className="mt-1 line-clamp-2 text-xs text-slate-600 dark:text-slate-300">{alb.description}</p>
                        )}
                      </div>
                      {(canEdit || isAdminOrOwner) && (
                        <div className="mt-3 flex items-center justify-end gap-1 border-t border-slate-200/60 pt-2.5 dark:border-white/10">
                          {canEdit && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setAlbumTitle(alb.title);
                                setAlbumDesc(alb.description || '');
                                setAlbumCoverUrl(alb.coverUrl?.startsWith('http') ? alb.coverUrl : '');
                                setAlbumCoverFile(null);
                                setShowAlbumCoverUrl(false);
                                setAlbumModal({ mode: 'edit', item: alb });
                              }}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-900/5 dark:text-slate-300 dark:hover:bg-white/10"
                            >
                              <Pencil className="h-3 w-3" />
                              {t('common.edit')}
                            </button>
                          )}
                          {isAdminOrOwner && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setDeleteAlbum(alb);
                              }}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-rose-600 hover:bg-rose-500/10 dark:text-rose-400"
                            >
                              <Trash2 className="h-3 w-3" />
                              {t('common.delete')}
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        ) : (
          <>
            <div className="app-glass-card flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedAlbumId(null)}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-slate-200/80 bg-white/75 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-white dark:border-white/10 dark:bg-white/5 dark:text-slate-200"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  {t('genealogy.backToAlbums')}
                </button>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">{activeAlbum.title}</h3>
                  {activeAlbum.description && (
                    <p className="text-xs text-slate-500 dark:text-slate-400">{activeAlbum.description}</p>
                  )}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex rounded-xl bg-slate-900/5 p-1 dark:bg-white/[0.06]">
                  {(['ALL', 'IMAGE', 'VIDEO'] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => {
                        setLibFilter(f);
                        setLibPage(0);
                      }}
                      className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                        libFilter === f
                          ? 'bg-white text-emerald-700 shadow-xs dark:bg-emerald-500/20 dark:text-emerald-200'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {f === 'ALL'
                        ? t('genealogy.portalLibAll')
                        : f === 'IMAGE'
                          ? t('genealogy.portalLibPhotos')
                          : t('genealogy.portalLibVideos')}
                    </button>
                  ))}
                </div>
                {canEdit && (
                  <button
                    type="button"
                    onClick={() => {
                      setLibUploadMode('FILE');
                      setShowLibUrlExpand(false);
                      setLibFile(null);
                      setLibExternalUrl('');
                      setLibTitle('');
                      setLibCaption('');
                      setLibDate('');
                      setLibUploadOpen(true);
                    }}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    {t('genealogy.portalUploadMedia')}
                  </button>
                )}
              </div>
            </div>

            {slice.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300/70 p-10 text-center text-sm text-slate-500 dark:border-white/15">
                {t('genealogy.portalEmptyLibrary')}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
                {slice.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => setLightbox(item)}
                    className="app-glass-card group cursor-pointer overflow-hidden rounded-2xl transition hover:-translate-y-0.5 hover:shadow-lg"
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-900/10">
                      {item.mediaType === 'VIDEO' && item.mediaUrl ? (
                        <video src={item.mediaUrl} className="h-full w-full object-cover" muted />
                      ) : item.mediaUrl ? (
                        <img src={item.mediaUrl} alt={item.title} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                      ) : (
                        <div className="flex h-full items-center justify-center text-slate-400">
                          <ImageIcon className="h-8 w-8" />
                        </div>
                      )}
                      <span className="absolute top-2 right-2 inline-flex items-center gap-1 rounded-full bg-slate-950/65 px-2 py-0.5 text-[10px] font-semibold text-white backdrop-blur-xs">
                        {item.mediaType === 'VIDEO' ? <Film className="h-3 w-3" /> : <ImageIcon className="h-3 w-3" />}
                        {item.mediaType === 'VIDEO' ? 'Video' : 'Ảnh'}
                      </span>
                    </div>
                    <div className="p-3">
                      <p className="truncate text-xs font-bold text-slate-900 dark:text-white">{item.title}</p>
                      <p className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
                        {item.uploaderName} · {fmtDate(item.takenDate || item.createdAt)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <PaginationBar page={safePage} totalPages={totalPages} totalItems={filtered.length} onPageChange={setLibPage} />
          </>
        )}

        {/* Create/Edit Album Modal (with Paste Image URL OR Upload Cover) */}
        {albumModal && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-xs" onClick={() => setAlbumModal(null)}>
            <form onSubmit={handleSaveAlbum} onClick={(e) => e.stopPropagation()} className="app-glass-popover w-full max-w-md space-y-4 rounded-3xl p-6">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {albumModal.mode === 'create' ? t('genealogy.createAlbum') : t('genealogy.editAlbum')}
                </h3>
                <button type="button" onClick={() => setAlbumModal(null)} className="cursor-pointer rounded-lg p-1 text-slate-400">
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="space-y-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">{t('genealogy.albumTitleLabel')}</label>
                  <input required value={albumTitle} onChange={(e) => setAlbumTitle(e.target.value)} className="app-glass-input w-full rounded-xl px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">{t('genealogy.portalDescription')}</label>
                  <textarea rows={2} value={albumDesc} onChange={(e) => setAlbumDesc(e.target.value)} className="app-glass-input w-full rounded-xl px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">{t('genealogy.albumCoverFileLabel')}</label>
                  <input type="file" accept="image/*" onChange={(e) => setAlbumCoverFile(e.target.files?.[0] ?? null)} className="block w-full text-xs text-slate-600 dark:text-slate-300" />
                </div>
                <div className="rounded-xl border border-slate-200/70 bg-white/40 p-2.5 dark:border-white/10 dark:bg-white/[0.03]">
                  <button
                    type="button"
                    onClick={() => setShowAlbumCoverUrl((v) => !v)}
                    className="flex w-full cursor-pointer items-center justify-between text-xs font-semibold text-emerald-700 dark:text-emerald-300"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <LinkIcon className="h-3.5 w-3.5" />
                      {t('genealogy.albumCoverUrlLabel')}
                    </span>
                    <span className="text-[11px]">{showAlbumCoverUrl ? '▲' : '▼'}</span>
                  </button>
                  {showAlbumCoverUrl && (
                    <input
                      type="url"
                      value={albumCoverUrl}
                      onChange={(e) => setAlbumCoverUrl(e.target.value)}
                      placeholder={t('genealogy.pasteImageUrlPlaceholder')}
                      className="app-glass-input mt-2 w-full rounded-xl px-3 py-2 text-xs"
                    />
                  )}
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setAlbumModal(null)} className="cursor-pointer rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
                  {t('common.cancel')}
                </button>
                <button type="submit" disabled={busy} className="cursor-pointer rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50">
                  {t('common.save')}
                </button>
              </div>
            </form>
          </div>
        )}

        <ConfirmModal
          open={deleteAlbum !== null}
          title={t('genealogy.deleteAlbumTitle')}
          description={t('genealogy.deleteAlbumDesc', { name: deleteAlbum?.title ?? '' })}
          tone="danger"
          loading={busy}
          onCancel={() => setDeleteAlbum(null)}
          onConfirm={async () => {
            if (!deleteAlbum) return;
            setBusy(true);
            try {
              await genealogyApi.deleteLibraryAlbum(genealogyId, deleteAlbum.id);
              push('success', t('genealogy.albumDeleted'));
              setDeleteAlbum(null);
              if (selectedAlbumId === deleteAlbum.id) setSelectedAlbumId(null);
              await onReloadPortal();
            } catch (err) {
              push('error', err instanceof Error ? err.message : t('common.errorGeneric'));
            } finally {
              setBusy(false);
            }
          }}
        />

        {/* Lightbox */}
        {lightbox && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-md" onClick={() => setLightbox(null)}>
            <div onClick={(e) => e.stopPropagation()} className="app-glass-popover max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-3xl p-5">
              <div className="flex items-center justify-between gap-2 pb-3">
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">{lightbox.title}</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {lightbox.uploaderName} · {fmtDate(lightbox.takenDate || lightbox.createdAt)}
                  </p>
                </div>
                <button type="button" onClick={() => setLightbox(null)} className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-slate-900/10">
                  <X className="h-4 w-4" />
                </button>
              </div>
              {lightbox.mediaType === 'VIDEO' && lightbox.mediaUrl ? (
                <video src={lightbox.mediaUrl} controls className="max-h-[60vh] w-full rounded-2xl bg-black" />
              ) : lightbox.mediaUrl ? (
                <img src={lightbox.mediaUrl} alt={lightbox.title} className="max-h-[60vh] w-full rounded-2xl object-contain bg-slate-950/10" />
              ) : null}
              {lightbox.caption && <p className="mt-3 text-sm text-slate-700 dark:text-slate-200">{lightbox.caption}</p>}
              {(canEdit || isAdminOrOwner) && (
                <div className="mt-4 flex justify-end gap-2 border-t border-slate-200/70 pt-3 dark:border-white/10">
                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => {
                        setLibTitle(lightbox.title);
                        setLibCaption(lightbox.caption || '');
                        setLibDate(lightbox.takenDate || '');
                        setLibEdit(lightbox);
                        setLightbox(null);
                      }}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:border-white/15 dark:text-slate-200"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      {t('common.edit')}
                    </button>
                  )}
                  {isAdminOrOwner && (
                    <button
                      type="button"
                      onClick={() => {
                        setDeleteLib(lightbox);
                        setLightbox(null);
                      }}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      {t('common.delete')}
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Upload / Paste URL Modal */}
        {libUploadOpen && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-xs" onClick={() => setLibUploadOpen(false)}>
            <form onSubmit={handleUpload} onClick={(e) => e.stopPropagation()} className="app-glass-popover w-full max-w-md space-y-4 rounded-3xl p-6">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">{t('genealogy.portalUploadMedia')}</h3>
                <button type="button" onClick={() => setLibUploadOpen(false)} className="cursor-pointer rounded-lg p-1 text-slate-400">
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="space-y-3">
                {!showLibUrlExpand && (
                  <input required type="file" accept="image/*,video/*" onChange={(e) => { setLibUploadMode('FILE'); setLibFile(e.target.files?.[0] ?? null); }} className="block w-full text-xs text-slate-600 dark:text-slate-300" />
                )}
                <div className="rounded-xl border border-slate-200/70 bg-white/40 p-2.5 dark:border-white/10 dark:bg-white/[0.03]">
                  <button
                    type="button"
                    onClick={() => {
                      const next = !showLibUrlExpand;
                      setShowLibUrlExpand(next);
                      setLibUploadMode(next ? 'URL' : 'FILE');
                    }}
                    className="flex w-full cursor-pointer items-center justify-between text-xs font-semibold text-emerald-700 dark:text-emerald-300"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <LinkIcon className="h-3.5 w-3.5" />
                      {t('genealogy.pasteMediaUrl')}
                    </span>
                    <span className="text-[11px]">{showLibUrlExpand ? '▲' : '▼'}</span>
                  </button>
                  {showLibUrlExpand && (
                    <div className="mt-2.5 space-y-2.5">
                      <input
                        required
                        type="url"
                        value={libExternalUrl}
                        onChange={(e) => setLibExternalUrl(e.target.value)}
                        placeholder={t('genealogy.pasteImageUrlPlaceholder')}
                        className="app-glass-input w-full rounded-xl px-3 py-2 text-xs"
                      />
                      <GlassSelect
                        size="sm"
                        value={libExternalType}
                        onChange={(v) => setLibExternalType(v as 'IMAGE' | 'VIDEO')}
                        options={[
                          { value: 'IMAGE', label: t('genealogy.portalLibPhotos') },
                          { value: 'VIDEO', label: t('genealogy.portalLibVideos') },
                        ]}
                      />
                    </div>
                  )}
                </div>
                <input
                  required={showLibUrlExpand}
                  value={libTitle}
                  onChange={(e) => setLibTitle(e.target.value)}
                  placeholder={t('genealogy.portalMediaTitle')}
                  className="app-glass-input w-full rounded-xl px-3 py-2 text-sm"
                />
                <GlassDatePicker value={libDate} onChange={setLibDate} />
                <textarea rows={2} value={libCaption} onChange={(e) => setLibCaption(e.target.value)} placeholder={t('genealogy.portalDescription')} className="app-glass-input w-full rounded-xl px-3 py-2 text-sm" />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setLibUploadOpen(false)} className="cursor-pointer rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
                  {t('common.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={busy || (libUploadMode === 'FILE' ? !libFile : !libExternalUrl.trim() || !libTitle.trim())}
                  className="cursor-pointer rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  {t('genealogy.portalUploadMedia')}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Edit Library Item Modal */}
        {libEdit && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-xs" onClick={() => setLibEdit(null)}>
            <form onSubmit={handleUpdateLib} onClick={(e) => e.stopPropagation()} className="app-glass-popover w-full max-w-md space-y-4 rounded-3xl p-6">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">{t('genealogy.portalEditMedia')}</h3>
              <div className="space-y-3">
                <input required value={libTitle} onChange={(e) => setLibTitle(e.target.value)} className="app-glass-input w-full rounded-xl px-3 py-2 text-sm" />
                <GlassDatePicker value={libDate} onChange={setLibDate} />
                <textarea rows={2} value={libCaption} onChange={(e) => setLibCaption(e.target.value)} className="app-glass-input w-full rounded-xl px-3 py-2 text-sm" />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setLibEdit(null)} className="cursor-pointer rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
                  {t('common.cancel')}
                </button>
                <button type="submit" disabled={busy} className="cursor-pointer rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50">
                  {t('common.save')}
                </button>
              </div>
            </form>
          </div>
        )}

        <ConfirmModal
          open={deleteLib !== null}
          title={t('genealogy.portalDeleteMediaTitle')}
          description={t('genealogy.portalDeleteMediaDesc', { title: deleteLib?.title ?? '' })}
          tone="danger"
          loading={busy}
          onCancel={() => setDeleteLib(null)}
          onConfirm={async () => {
            if (!deleteLib) return;
            setBusy(true);
            try {
              await genealogyApi.deleteLibraryItem(genealogyId, deleteLib.id);
              push('success', t('genealogy.portalLibraryDeleted'));
              setDeleteLib(null);
              await onReloadPortal();
            } catch (err) {
              push('error', err instanceof Error ? err.message : t('common.errorGeneric'));
            } finally {
              setBusy(false);
            }
          }}
        />
      </div>
    );
  }

  // ==================== 6. GENEALOGY MEMBERS & LINKED FAMILIES ====================
  const filteredMembers = members.filter((m) => {
    if (!memberQuery.trim()) return true;
    const q = memberQuery.toLowerCase();
    return `${m.fullName} ${m.username ?? ''} ${m.familyName} ${m.role}`.toLowerCase().includes(q);
  });
  const mPageSize = 10;
  const mTotalPages = Math.max(1, Math.ceil(filteredMembers.length / mPageSize));
  const mSafePage = Math.min(memberPage, mTotalPages - 1);
  const mSlice = filteredMembers.slice(mSafePage * mPageSize, (mSafePage + 1) * mPageSize);

  const handleCreateInviteCode = async () => {
    setBusy(true);
    try {
      const created = await genealogyApi.createInviteCode(genealogyId, {
        expiresInDays: Number(inviteDays) || 7,
        maxUses: Number(inviteMaxUses) || undefined,
      });
      void navigator.clipboard?.writeText(created.code);
      push('success', t('genealogy.inviteCodeCreated', { code: created.code }));
      await onReloadPortal();
    } catch (err) {
      push('error', err instanceof Error ? err.message : t('common.errorGeneric'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Direct Family Invitation Form (Genealogy OWNER / ADMIN) */}
      {isAdminOrOwner && (
        <section className="app-glass-card space-y-3 rounded-2xl p-4">
          <div className="flex items-center gap-2">
            <UserPlus className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">{t('genealogy.inviteFamilyTitle')}</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">{t('genealogy.inviteFamilyHint')}</p>
            </div>
          </div>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!inviteTargetInput.trim()) return;
              setBusy(true);
              try {
                await genealogyApi.inviteFamily(genealogyId, {
                  targetIdentifier: inviteTargetInput.trim(),
                  relationshipLabel: inviteRelationInput.trim() || undefined,
                });
                push('success', t('genealogy.inviteFamilySent'));
                setInviteTargetInput('');
                setInviteRelationInput('');
                await onReloadPortal();
              } catch (err) {
                push('error', err instanceof Error ? err.message : t('common.errorGeneric'));
              } finally {
                setBusy(false);
              }
            }}
            className="flex flex-wrap items-center gap-2"
          >
            <input
              required
              value={inviteTargetInput}
              onChange={(e) => setInviteTargetInput(e.target.value)}
              placeholder={t('genealogy.inviteFamilyPlaceholder')}
              className="app-glass-input min-w-[200px] flex-1 rounded-xl px-3 py-1.5 text-xs"
            />
            <input
              value={inviteRelationInput}
              onChange={(e) => setInviteRelationInput(e.target.value)}
              placeholder={t('genealogy.relationPlaceholder')}
              className="app-glass-input w-44 rounded-xl px-3 py-1.5 text-xs"
            />
            <button
              type="submit"
              disabled={busy || !inviteTargetInput.trim()}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              <UserPlus className="h-3.5 w-3.5" />
              {t('genealogy.inviteFamilyBtn')}
            </button>
          </form>
        </section>
      )}

      {/* Invite Codes Section (OWNER / ADMIN) */}
      {isAdminOrOwner && (
        <section className="app-glass-card space-y-3 rounded-2xl p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">{t('genealogy.inviteCodesTitle')}</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">{t('genealogy.inviteCodesHint')}</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="w-28">
                <GlassSelect
                  size="sm"
                  value={inviteDays}
                  onChange={setInviteDays}
                  options={[
                    { value: '1', label: `1 ${t('genealogy.days')}` },
                    { value: '7', label: `7 ${t('genealogy.days')}` },
                    { value: '30', label: `30 ${t('genealogy.days')}` },
                  ]}
                />
              </div>
              <input
                type="number"
                min={1}
                max={100}
                value={inviteMaxUses}
                onChange={(e) => setInviteMaxUses(e.target.value)}
                placeholder={t('genealogy.inviteMaxUses')}
                className="app-glass-input w-24 rounded-xl px-2.5 py-1.5 text-xs"
              />
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleCreateInviteCode()}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                <Plus className="h-3.5 w-3.5" />
                {t('genealogy.createInviteCode')}
              </button>
            </div>
          </div>

          {inviteCodes.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">{t('genealogy.noInviteCodes')}</p>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2">
              {inviteCodes.map((ic) => (
                <div key={ic.id} className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/70 bg-white/70 px-3 py-2 text-xs dark:border-white/10 dark:bg-white/[0.04]">
                  <div className="min-w-0">
                    <p className="font-mono text-sm font-bold tracking-wider text-emerald-700 dark:text-emerald-300">
                      {ic.code}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {t('genealogy.inviteUsedCount', { used: ic.usedCount, max: ic.maxUses ?? '∞' })} · {t('genealogy.expiresAt')}: {fmtDate(ic.expiresAt)}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard?.writeText(ic.code);
                        push('success', t('genealogy.codeCopied', { id: ic.code }));
                      }}
                      className="cursor-pointer rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-900/5 dark:border-white/15 dark:text-slate-200"
                    >
                      <Copy className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await genealogyApi.revokeInviteCode(genealogyId, ic.id);
                          push('success', t('genealogy.inviteCodeRevoked'));
                          await onReloadPortal();
                        } catch (err) {
                          push('error', err instanceof Error ? err.message : t('common.errorGeneric'));
                        }
                      }}
                      className="cursor-pointer rounded-lg p-1 text-rose-600 hover:bg-rose-500/10"
                      title={t('genealogy.revokeInviteCode')}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Transfer Genealogy OWNER (OWNER only — required before unlinking own family) */}
      {tree.genealogy.myRole === 'OWNER' && (() => {
        const seen = new Set<number>();
        const candidates = members.filter((m) => {
          if (m.userId === tree.genealogy.ownerUserId || seen.has(m.userId)) return false;
          seen.add(m.userId);
          return true;
        });
        if (candidates.length === 0) return null;
        return (
          <section className="app-glass-card space-y-3 rounded-2xl border border-amber-500/25 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Crown className="h-4 w-4 text-amber-500" />
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">{t('genealogy.transferOwnerTitle')}</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{t('genealogy.transferOwnerHint')}</p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="w-60">
                  <GlassSelect
                    size="sm"
                    value={transferOwnerId}
                    onChange={setTransferOwnerId}
                    placeholder={t('genealogy.transferOwnerSelect')}
                    options={candidates.map((m) => ({
                      value: String(m.userId),
                      label: `${m.fullName} (${m.role} · ${m.familyName})`,
                    }))}
                  />
                </div>
                <button
                  type="button"
                  disabled={busy || !transferOwnerId}
                  onClick={() => setConfirmTransferOwner(true)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-amber-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-45"
                >
                  <Crown className="h-3.5 w-3.5" />
                  {t('genealogy.transferOwnerAction')}
                </button>
              </div>
            </div>
          </section>
        );
      })()}

      {/* Linked Families */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              {t('genealogy.linkedFamilies')} ({tree.linkedFamilies.length})
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">{t('genealogy.portalLinkedFamiliesHint')}</p>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {tree.linkedFamilies.map((lf) => (
            <div key={lf.linkId} className="app-glass-card flex items-start justify-between gap-3 rounded-2xl p-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-slate-900 dark:text-white">{lf.familyName}</span>
                  {lf.relationshipLabel && (
                    <span className="rounded-full bg-emerald-500/12 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                      {lf.relationshipLabel}
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {t('genealogy.portalRepresentative')}: <strong className="text-slate-700 dark:text-slate-200">{lf.representativeName}</strong>
                </p>
                <p className="mt-0.5 text-[11px] text-slate-400">{fmtDate(lf.linkedAt)}</p>
              </div>
              <div className="flex flex-col items-end gap-1.5">
                {isAdminOrOwner && tree.linkedFamilies.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setUnlinkTarget({ familyId: lf.familyId, name: lf.familyName })}
                    className="cursor-pointer rounded-lg px-2 py-1 text-[11px] font-semibold text-rose-600 hover:bg-rose-500/10"
                  >
                    {t('genealogy.portalUnlink')}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Pending link requests */}
        {isAdminOrOwner && linkRequests.length > 0 && (
          <div className="space-y-2 rounded-2xl border border-amber-400/30 bg-amber-500/[0.06] p-4">
            <h4 className="text-xs font-bold text-amber-800 dark:text-amber-200">
              {t('genealogy.pendingLinks')} ({linkRequests.length})
            </h4>
            {linkRequests.map((req) => (
              <div key={req.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white/70 p-2.5 text-xs dark:bg-white/[0.05]">
                <div>
                  <span className="font-semibold text-slate-900 dark:text-white">{req.familyName}</span>
                  <span className="ml-2 text-slate-500">({req.relationshipLabel})</span>
                </div>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await genealogyApi.approveLinkRequest(genealogyId, req.id);
                        push('success', t('genealogy.linkApproved'));
                        await onReloadPortal();
                      } catch (err) {
                        push('error', err instanceof Error ? err.message : t('common.errorGeneric'));
                      }
                    }}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700"
                  >
                    <Check className="h-3 w-3" />
                    {t('genealogy.approve')}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await genealogyApi.rejectLinkRequest(genealogyId, req.id);
                        push('success', t('genealogy.linkRejected'));
                        await onReloadPortal();
                      } catch (err) {
                        push('error', err instanceof Error ? err.message : t('common.errorGeneric'));
                      }
                    }}
                    className="cursor-pointer rounded-lg border border-rose-300 px-2.5 py-1 text-[11px] font-semibold text-rose-600 hover:bg-rose-50 dark:border-rose-800"
                  >
                    {t('genealogy.reject')}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Account Members in Genealogy */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              {t('genealogy.portalAccountMembers')} ({members.length})
            </h3>
          </div>
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={memberQuery}
              onChange={(e) => {
                setMemberQuery(e.target.value);
                setMemberPage(0);
              }}
              placeholder={t('genealogy.portalSearchMember')}
              className="app-glass-input w-56 rounded-xl py-2 pr-3 pl-9 text-xs"
            />
          </div>
        </div>

        {/* Mobile Member Cards */}
        <div className="space-y-2.5 md:hidden">
          {mSlice.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300/70 p-8 text-center text-xs text-slate-500 dark:border-white/15">
              {t('genealogy.portalEmptyMembers')}
            </div>
          ) : (
            mSlice.map((m) => (
              <div key={`${m.familyId}-${m.userId}`} className="app-glass-card flex items-center justify-between gap-3 rounded-2xl p-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  {m.avatarUrl ? (
                    <img src={m.avatarUrl} alt={m.fullName} className="h-9 w-9 shrink-0 rounded-full object-cover" />
                  ) : (
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                      {m.fullName.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-slate-900 dark:text-white">{m.fullName}</p>
                    <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                      {m.familyName}{m.username ? ` · @${m.username}` : ''}
                    </p>
                  </div>
                </div>
                <span
                  className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                    m.role === 'OWNER'
                      ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                      : m.role === 'ADMIN'
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : m.role === 'EDITOR'
                          ? 'bg-sky-500/15 text-sky-700 dark:text-sky-300'
                          : 'bg-slate-500/15 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {m.role}
                </span>
              </div>
            ))
          )}
        </div>

        {/* Desktop Table */}
        <div className="hidden overflow-x-auto rounded-2xl border border-slate-200/70 bg-white/60 md:block dark:border-white/10 dark:bg-white/[0.03]">
          <table className="w-full min-w-[580px] text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200/80 text-slate-500 dark:border-white/10 dark:text-slate-400">
                <th className="px-4 py-3 font-semibold">{t('genealogy.personName')}</th>
                <th className="px-4 py-3 font-semibold">{t('genealogy.portalFamilyCol')}</th>
                <th className="px-4 py-3 font-semibold">{t('genealogy.portalRoleCol')}</th>
                <th className="px-4 py-3 font-semibold">{t('genealogy.portalJoinedCol')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/50 dark:divide-white/5">
              {mSlice.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-slate-500">
                    {t('genealogy.portalEmptyMembers')}
                  </td>
                </tr>
              ) : (
                mSlice.map((m) => (
                  <tr key={`${m.familyId}-${m.userId}`}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        {m.avatarUrl ? (
                          <img src={m.avatarUrl} alt={m.fullName} className="h-8 w-8 rounded-full object-cover" />
                        ) : (
                          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-500/15 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                            {m.fullName.charAt(0).toUpperCase()}
                          </div>
                        )}
                        <div>
                          <p className="font-semibold text-slate-900 dark:text-white">{m.fullName}</p>
                          {m.username && <p className="text-[11px] text-slate-400">@{m.username}</p>}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{m.familyName}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          m.role === 'OWNER'
                            ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                            : m.role === 'ADMIN'
                              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                              : m.role === 'EDITOR'
                                ? 'bg-sky-500/15 text-sky-700 dark:text-sky-300'
                                : 'bg-slate-500/15 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {m.role === 'OWNER' && <Crown className="h-3 w-3" />}
                        {m.role === 'ADMIN' && <ShieldCheck className="h-3 w-3" />}
                        {m.role}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-500 dark:text-slate-400">{fmtDate(m.assignedAt)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <PaginationBar page={mSafePage} totalPages={mTotalPages} totalItems={filteredMembers.length} onPageChange={setMemberPage} />
      </section>

      <ConfirmModal
        open={confirmTransferOwner && !!transferOwnerId}
        title={t('genealogy.transferOwnerConfirmTitle')}
        description={t('genealogy.transferOwnerConfirmDesc', {
          name: members.find((m) => String(m.userId) === transferOwnerId)?.fullName ?? '',
        })}
        tone="warning"
        loading={busy}
        onCancel={() => setConfirmTransferOwner(false)}
        onConfirm={async () => {
          if (!transferOwnerId) return;
          setBusy(true);
          try {
            await genealogyApi.transferOwner(genealogyId, { newOwnerUserId: Number(transferOwnerId) });
            push('success', t('genealogy.transferOwnerSuccess'));
            setConfirmTransferOwner(false);
            setTransferOwnerId('');
            await onReloadPortal();
          } catch (err) {
            push('error', err instanceof Error ? err.message : t('common.errorGeneric'));
          } finally {
            setBusy(false);
          }
        }}
      />

      <ConfirmModal
        open={unlinkTarget !== null}
        title={t('genealogy.portalUnlinkTitle')}
        description={t('genealogy.portalUnlinkDesc', { name: unlinkTarget?.name ?? '' })}
        tone="danger"
        loading={busy}
        onCancel={() => setUnlinkTarget(null)}
        onConfirm={async () => {
          if (!unlinkTarget) return;
          setBusy(true);
          try {
            await genealogyApi.unlinkFamily(genealogyId, unlinkTarget.familyId);
            push('success', t('genealogy.portalUnlinked'));
            setUnlinkTarget(null);
            await onReloadPortal();
          } catch (err) {
            push('error', err instanceof Error ? err.message : t('common.errorGeneric'));
          } finally {
            setBusy(false);
          }
        }}
      />
    </div>
  );
};
