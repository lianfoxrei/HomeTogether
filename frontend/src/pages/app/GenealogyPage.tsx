import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  CalendarDays,
  CheckCircle2,
  FolderKanban,
  GitBranch,
  Heart,
  History,
  Image as ImageIcon,
  Link2,
  Newspaper,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
  Vote,
  X,
} from 'lucide-react';
import { useActiveFamily } from '../../context/ActiveFamilyContext';
import { useToast } from '../../components/ToastProvider';
import { ConfirmModal } from '../../components/ConfirmModal';
import { GlassSelect } from '../../components/GlassSelect';
import { GlassDatePicker } from '../../components/GlassDatePicker';
import { lunarStringToSolarIso, solarIsoToLunarString } from '../../utils/lunarCalendar';
import { formatGenealogyAuditLog, formatTrashEntityLabel } from '../../utils/genealogyAuditText';
import {
  auditApi,
  genealogyApi,
  type AuditLogItem,
  type GenealogyAccountMemberItem,
  type GenealogyCategoryItem,
  type GenealogyEventItem,
  type GenealogyInvitationItem,
  type GenealogyInviteCodePreview,
  type GenealogyInviteLinkItem,
  type GenealogyLibraryAlbumItem,
  type GenealogyLibraryItem,
  type GenealogyLinkRequestItem,
  type GenealogyNoteItem,
  type GenealogyPostItem,
  type GenealogySummary,
  type PersonItem,
  type TrashItemDto,
  type TreeResponse,
  type VoteItem,
} from '../../services/heritageApi';
import { GenealogyPortalSections, type PortalSection } from './genealogy/GenealogyPortalSections';
import { FamilyTreeCanvas } from './genealogy/FamilyTreeCanvas';
import { PersonDetailModal } from './genealogy/PersonDetailModal';
import { PaginationBar } from '../../components/PaginationBar';
import { AnimatedNumber } from '../../components/AnimatedNumber';

type PanelTab = PortalSection;

export default function GenealogyPage() {
  const { t, i18n } = useTranslation();
  const { activeFamilyId, activeFamily } = useActiveFamily();
  const { push } = useToast();

  const [list, setList] = useState<GenealogySummary[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [tree, setTree] = useState<TreeResponse | null>(null);
  const [votes, setVotes] = useState<VoteItem[]>([]);
  const [events, setEvents] = useState<GenealogyEventItem[]>([]);
  const [categories, setCategories] = useState<GenealogyCategoryItem[]>([]);
  const [posts, setPosts] = useState<GenealogyPostItem[]>([]);
  const [libraryAlbums, setLibraryAlbums] = useState<GenealogyLibraryAlbumItem[]>([]);
  const [library, setLibrary] = useState<GenealogyLibraryItem[]>([]);
  const [accountMembers, setAccountMembers] = useState<GenealogyAccountMemberItem[]>([]);
  const [linkRequests, setLinkRequests] = useState<GenealogyLinkRequestItem[]>([]);
  const [inviteCodes, setInviteCodes] = useState<GenealogyInviteLinkItem[]>([]);
  const [trash, setTrash] = useState<TrashItemDto[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);
  const [auditPage, setAuditPage] = useState(0);
  const [auditTotalPages, setAuditTotalPages] = useState(1);
  const [auditTotalItems, setAuditTotalItems] = useState(0);
  const [confirmPermanentTrash, setConfirmPermanentTrash] = useState<TrashItemDto | null>(null);
  const [tab, setTab] = useState<PanelTab>('TREE');
  const [loading, setLoading] = useState(true);

  // Create Genealogy Modal
  const [showCreate, setShowCreate] = useState(false);
  const [gName, setGName] = useState('');
  const [gDesc, setGDesc] = useState('');
  const [gLabel, setGLabel] = useState('');

  // Join Another Genealogy Modal (by secure invite code)
  const [showJoin, setShowJoin] = useState(false);
  const [joinCode, setJoinCode] = useState('');
  const [joinPreview, setJoinPreview] = useState<GenealogyInviteCodePreview | null>(null);
  const [joinRelation, setJoinRelation] = useState('');
  const [joinBusy, setJoinBusy] = useState(false);

  // Add Person Modal (supports standalone OR quick-add Parent / Child / Spouse from tree card)
  const [addPersonCtx, setAddPersonCtx] = useState<
    | { mode: 'STANDALONE' }
    | { mode: 'PARENT'; child: PersonItem }
    | { mode: 'CHILD'; parent: PersonItem }
    | { mode: 'SPOUSE'; partner: PersonItem }
    | null
  >(null);
  const [pName, setPName] = useState('');
  const [pAltName, setPAltName] = useState('');
  const [pGender, setPGender] = useState('MALE');
  const [pBirthOrder, setPBirthOrder] = useState('');
  const [pParentType, setPParentType] = useState<'BIOLOGICAL' | 'ADOPTED' | 'OUT_OF_WEDLOCK'>('BIOLOGICAL');
  const [pBirthDate, setPBirthDate] = useState('');
  const [pLunarBirth, setPLunarBirth] = useState('');
  const [pBirthPlace, setPBirthPlace] = useState('');
  const [pOccupation, setPOccupation] = useState('');
  const [pLiving, setPLiving] = useState(true);
  const [pDeathDate, setPDeathDate] = useState('');
  const [pLunarDeath, setPLunarDeath] = useState('');
  const [pBurialPlace, setPBurialPlace] = useState('');

  // Manual Relationship Modal (only for attaching newly added unlinked members)
  const [relMode, setRelMode] = useState<'NONE' | 'PARENT' | 'SPOUSE'>('NONE');
  const [personA, setPersonA] = useState('');
  const [personB, setPersonB] = useState('');
  const [relParentType, setRelParentType] = useState<'BIOLOGICAL' | 'ADOPTED' | 'OUT_OF_WEDLOCK'>('BIOLOGICAL');

  // Open Vote Form (DELETE_BRANCH voting removed — only DELETE_GENEALOGY & OWNER_SUCCESSION)
  const [showOpenVote, setShowOpenVote] = useState(false);
  const [voteType, setVoteType] = useState('DELETE_GENEALOGY');
  const [durationDays, setDurationDays] = useState(3);

  // Person Inspector Modal
  const [selectedPerson, setSelectedPerson] = useState<PersonItem | null>(null);
  const [personNotes, setPersonNotes] = useState<GenealogyNoteItem[]>([]);

  // Confirmations
  const [confirmDeletePerson, setConfirmDeletePerson] = useState<PersonItem | null>(null);
  const [confirmDeleteBranch, setConfirmDeleteBranch] = useState<PersonItem | null>(null);
  const [confirmDeleteNoteId, setConfirmDeleteNoteId] = useState<number | null>(null);
  const [confirmDeleteGenealogyVote, setConfirmDeleteGenealogyVote] = useState(false);
  const [myInvitations, setMyInvitations] = useState<GenealogyInvitationItem[]>([]);
  const [inviteBusyId, setInviteBusyId] = useState<number | null>(null);

  const canManageActiveFamily = Boolean(
    activeFamily && (activeFamily.myRole === 'OWNER' || activeFamily.myIsAdmin)
  );

  const loadList = async (familyIdOverride?: number | null) => {
    const targetFamilyId = familyIdOverride !== undefined ? familyIdOverride : activeFamilyId;
    if (!targetFamilyId) {
      setList([]);
      setSelectedId(null);
      setTree(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [data, invs] = await Promise.all([
        genealogyApi.list(targetFamilyId),
        canManageActiveFamily ? genealogyApi.listMyInvitations().catch(() => []) : Promise.resolve([]),
      ]);
      setMyInvitations(invs);
      setList(data);
      if (data.length > 0) {
        setSelectedId((prev) => (prev && data.some((g) => g.id === prev) ? prev : data[0].id));
      } else {
        setSelectedId(null);
        setTree(null);
        setVotes([]);
        setEvents([]);
        setCategories([]);
        setPosts([]);
        setLibraryAlbums([]);
        setLibrary([]);
        setAccountMembers([]);
        setLinkRequests([]);
        setTrash([]);
      }
    } catch (err) {
      push('error', err instanceof Error ? err.message : t('common.errorGeneric'));
    } finally {
      setLoading(false);
    }
  };

  const loadDetails = async (id: number) => {
    try {
      const [treeRes, votesRes, eventsRes, catsRes, postsRes, albumsRes, libRes, membersRes, auditRes] = await Promise.all([
        genealogyApi.getTree(id),
        genealogyApi.listVotes(id),
        genealogyApi.listEvents(id),
        genealogyApi.listCategories(id),
        genealogyApi.listPosts(id),
        genealogyApi.listLibraryAlbums(id),
        genealogyApi.listLibrary(id),
        genealogyApi.listMembers(id),
        auditApi.listGenealogyLogs(id, 0, 15).catch(() => ({ items: [], page: 0, size: 15, totalElements: 0, totalPages: 1 })),
      ]);
      setTree(treeRes);
      setVotes(votesRes);
      setEvents(eventsRes);
      setCategories(catsRes);
      setPosts(postsRes);
      setLibraryAlbums(albumsRes);
      setLibrary(libRes);
      setAccountMembers(membersRes);
      setAuditLogs(auditRes.items);
      setAuditPage(auditRes.page);
      setAuditTotalPages(Math.max(1, auditRes.totalPages));
      setAuditTotalItems(auditRes.totalElements);
      if (treeRes.genealogy.myRole === 'OWNER' || treeRes.genealogy.myRole === 'ADMIN') {
        const [trashRes, reqsRes, codesRes] = await Promise.all([
          genealogyApi.listTrash(id).catch(() => []),
          genealogyApi.listLinkRequests(id).catch(() => []),
          genealogyApi.listInviteCodes(id).catch(() => []),
        ]);
        setTrash(trashRes);
        setLinkRequests(reqsRes);
        setInviteCodes(codesRes);
      } else {
        setTrash([]);
        setLinkRequests([]);
        setInviteCodes([]);
      }
    } catch (err) {
      push('error', err instanceof Error ? err.message : t('common.errorGeneric'));
    }
  };

  useEffect(() => {
    setSelectedPerson(null);
    void loadList(activeFamilyId);
  }, [activeFamilyId]);

  useEffect(() => {
    if (selectedId) void loadDetails(selectedId);
  }, [selectedId]);

  const myRole = tree?.genealogy.myRole ?? 'VIEWER';
  const canEdit = myRole === 'OWNER' || myRole === 'ADMIN' || myRole === 'EDITOR';
  const canDeleteOrManage = myRole === 'OWNER' || myRole === 'ADMIN';

  const openPersonInspector = async (person: PersonItem) => {
    setSelectedPerson(person);
    if (!selectedId) return;
    try {
      const notes = await genealogyApi.listNotes(selectedId, person.id);
      setPersonNotes(notes);
    } catch {
      setPersonNotes([]);
    }
  };

  const resetAddPersonForm = () => {
    setPName('');
    setPAltName('');
    setPGender('MALE');
    setPBirthOrder('');
    setPParentType('BIOLOGICAL');
    setPBirthDate('');
    setPLunarBirth('');
    setPBirthPlace('');
    setPOccupation('');
    setPLiving(true);
    setPDeathDate('');
    setPLunarDeath('');
    setPBurialPlace('');
  };

  const handleCreateGenealogy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeFamilyId || !gName.trim()) {
      push('error', t('genealogy.needActiveFamily'));
      return;
    }
    try {
      const created = await genealogyApi.create({
        familyId: activeFamilyId,
        name: gName.trim(),
        description: gDesc.trim() || undefined,
        relationshipLabel: gLabel.trim() || undefined,
      });
      setGName('');
      setGDesc('');
      setGLabel('');
      setShowCreate(false);
      push('success', t('genealogy.created'));
      await loadList();
      setSelectedId(created.id);
    } catch (err) {
      push('error', err instanceof Error ? err.message : t('common.errorGeneric'));
    }
  };

  const handleLookupJoin = async () => {
    const clean = joinCode.trim();
    if (!clean) return;
    setJoinBusy(true);
    setJoinPreview(null);
    try {
      const res = await genealogyApi.previewInviteCode(clean);
      setJoinPreview(res);
      if (res.defaultRelationshipLabel && res.defaultRelationshipLabel !== 'OTHER' && !joinRelation) {
        setJoinRelation(res.defaultRelationshipLabel);
      }
    } catch (err) {
      push('error', err instanceof Error ? err.message : t('genealogy.joinNotFound'));
    } finally {
      setJoinBusy(false);
    }
  };

  const handleSubmitJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinPreview || !activeFamilyId || !joinRelation.trim()) return;
    setJoinBusy(true);
    try {
      await genealogyApi.requestLinkByCode(joinPreview.code, {
        familyId: activeFamilyId,
        relationshipLabel: joinRelation.trim(),
      });
      push('success', t('genealogy.portalLinkRequested'));
      setShowJoin(false);
      setJoinCode('');
      setJoinPreview(null);
      setJoinRelation('');
    } catch (err) {
      push('error', err instanceof Error ? err.message : t('common.errorGeneric'));
    } finally {
      setJoinBusy(false);
    }
  };

  const handleAddPerson = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedId || !addPersonCtx) return;
    if (!pName.trim()) {
      push('error', t('genealogy.validationNameRequired'));
      return;
    }
    const todayIso = new Date().toISOString().slice(0, 10);
    if (pBirthDate && pBirthDate > todayIso) {
      push('error', t('genealogy.validationBirthFuture'));
      return;
    }
    if (!pLiving && pDeathDate && pDeathDate > todayIso) {
      push('error', t('genealogy.validationDeathFuture'));
      return;
    }
    if (!pLiving && pBirthDate && pDeathDate && pDeathDate < pBirthDate) {
      push('error', t('genealogy.validationDeathBeforeBirth'));
      return;
    }
    if (addPersonCtx.mode === 'CHILD' && pBirthOrder) {
      const bo = Number(pBirthOrder);
      if (!Number.isInteger(bo) || bo < 1 || bo > 30) {
        push('error', t('genealogy.validationBirthOrderRange'));
        return;
      }
      if (tree) {
        const siblingIds = new Set(
          tree.relationships
            .filter((r) => r.relationshipType === 'PARENT' && r.personId === addPersonCtx.parent.id)
            .map((r) => r.relatedPersonId)
        );
        const dupSibling = tree.persons.some((p) => siblingIds.has(p.id) && p.birthOrder === bo);
        if (dupSibling) {
          push('error', t('apiErrors.birthOrderDuplicate', { n: bo }));
          return;
        }
      }
    }
    if (addPersonCtx.mode === 'PARENT' && pBirthDate && addPersonCtx.child.birthDate && pBirthDate >= addPersonCtx.child.birthDate) {
      push('error', t('genealogy.validationParentAfterChild'));
      return;
    }
    if (addPersonCtx.mode === 'CHILD' && pBirthDate && addPersonCtx.parent.birthDate && pBirthDate <= addPersonCtx.parent.birthDate) {
      push('error', t('genealogy.validationChildBeforeParent'));
      return;
    }
    try {
      const created = await genealogyApi.addPerson(selectedId, {
        fullName: pName.trim(),
        alternateName: pAltName.trim() || undefined,
        gender: pGender,
        birthOrder: addPersonCtx.mode === 'CHILD' && pBirthOrder ? Number(pBirthOrder) : null,
        birthDate: pBirthDate || undefined,
        lunarBirthDate: pLunarBirth.trim() || undefined,
        birthPlace: pBirthPlace.trim() || undefined,
        occupation: pOccupation.trim() || undefined,
        living: pLiving,
        deathDate: pLiving ? undefined : pDeathDate || undefined,
        lunarDeathDate: pLiving ? undefined : pLunarDeath.trim() || undefined,
        burialPlace: pLiving ? undefined : pBurialPlace.trim() || undefined,
      });

      if (addPersonCtx.mode === 'PARENT') {
        await genealogyApi.addParentChild(selectedId, {
          parentPersonId: created.id,
          childPersonId: addPersonCtx.child.id,
          parentType: 'BIOLOGICAL',
        });
      } else if (addPersonCtx.mode === 'CHILD') {
        await genealogyApi.addParentChild(selectedId, {
          parentPersonId: addPersonCtx.parent.id,
          childPersonId: created.id,
          parentType: pParentType,
        });
      } else if (addPersonCtx.mode === 'SPOUSE') {
        await genealogyApi.addSpouse(selectedId, {
          personAId: addPersonCtx.partner.id,
          personBId: created.id,
        });
      }

      resetAddPersonForm();
      setAddPersonCtx(null);
      push('success', t('genealogy.personAdded'));
      await loadDetails(selectedId);
    } catch (err) {
      push('error', err instanceof Error ? err.message : t('common.errorGeneric'));
    }
  };

  const handleAddRelation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedId || !personA || !personB) return;
    try {
      if (relMode === 'PARENT') {
        await genealogyApi.addParentChild(selectedId, {
          parentPersonId: Number(personA),
          childPersonId: Number(personB),
          parentType: relParentType,
        });
      } else if (relMode === 'SPOUSE') {
        await genealogyApi.addSpouse(selectedId, {
          personAId: Number(personA),
          personBId: Number(personB),
        });
      }
      setRelMode('NONE');
      setPersonA('');
      setPersonB('');
      setRelParentType('BIOLOGICAL');
      push('success', t('genealogy.relationAdded'));
      await loadDetails(selectedId);
    } catch (err) {
      push('error', err instanceof Error ? err.message : t('common.errorGeneric'));
    }
  };

  const countDescendants = (rootId: number): number => {
    if (!tree) return 0;
    const childrenMap = new Map<number, number[]>();
    for (const r of tree.relationships) {
      if (r.relationshipType === 'PARENT') {
        const arr = childrenMap.get(r.personId) ?? [];
        arr.push(r.relatedPersonId);
        childrenMap.set(r.personId, arr);
      }
    }
    const visited = new Set<number>([rootId]);
    const q = [rootId];
    while (q.length > 0) {
      const cur = q.shift()!;
      for (const cid of childrenMap.get(cur) ?? []) {
        if (!visited.has(cid)) {
          visited.add(cid);
          q.push(cid);
        }
      }
    }
    return visited.size - 1;
  };

  const handleDeletePerson = async (personId: number) => {
    if (!selectedId) return;
    try {
      await genealogyApi.deletePerson(selectedId, personId);
      setConfirmDeletePerson(null);
      push('success', t('genealogy.movedToTrash'));
      await loadDetails(selectedId);
    } catch (err) {
      push('error', err instanceof Error ? err.message : t('common.errorGeneric'));
    }
  };

  const handleDeleteBranch = async (personId: number) => {
    if (!selectedId) return;
    try {
      await genealogyApi.deleteBranchWithDescendants(selectedId, personId);
      setConfirmDeleteBranch(null);
      push('success', t('genealogy.branchMovedToTrash'));
      await loadDetails(selectedId);
    } catch (err) {
      push('error', err instanceof Error ? err.message : t('common.errorGeneric'));
    }
  };

  const handleDeleteNote = async (noteId: number) => {
    if (!selectedId || !selectedPerson) return;
    try {
      await genealogyApi.deleteNote(selectedId, selectedPerson.id, noteId);
      setConfirmDeleteNoteId(null);
      const notes = await genealogyApi.listNotes(selectedId, selectedPerson.id);
      setPersonNotes(notes);
      push('success', t('genealogy.movedToTrash'));
      await loadDetails(selectedId);
    } catch (err) {
      push('error', err instanceof Error ? err.message : t('common.errorGeneric'));
    }
  };

  const handleRestoreTrash = async (trashId: number) => {
    if (!selectedId) return;
    try {
      await genealogyApi.restoreTrash(selectedId, trashId);
      push('success', t('genealogy.restored'));
      await loadDetails(selectedId);
    } catch (err) {
      push('error', err instanceof Error ? err.message : t('common.errorGeneric'));
    }
  };

  const handlePermanentDeleteTrash = async (trashId: number) => {
    if (!selectedId) return;
    try {
      await genealogyApi.permanentDeleteTrash(selectedId, trashId);
      setConfirmPermanentTrash(null);
      push('success', t('genealogy.trashPermanentlyDeleted'));
      await loadDetails(selectedId);
    } catch (err) {
      push('error', err instanceof Error ? err.message : t('common.errorGeneric'));
    }
  };

  const loadAuditPage = async (nextPage: number) => {
    if (!selectedId) return;
    try {
      const res = await auditApi.listGenealogyLogs(selectedId, nextPage, 15);
      setAuditLogs(res.items);
      setAuditPage(res.page);
      setAuditTotalPages(Math.max(1, res.totalPages));
      setAuditTotalItems(res.totalElements);
    } catch (err) {
      push('error', err instanceof Error ? err.message : t('common.errorGeneric'));
    }
  };

  const submitOpenVote = async () => {
    if (!selectedId) return;
    try {
      await genealogyApi.openVote(selectedId, {
        voteType,
        durationDays,
      });
      setShowOpenVote(false);
      setConfirmDeleteGenealogyVote(false);
      push('success', t('genealogy.voteOpened'));
      await loadDetails(selectedId);
    } catch (err) {
      push('error', err instanceof Error ? err.message : t('common.errorGeneric'));
    }
  };

  const handleOpenVote = (e: React.FormEvent) => {
    e.preventDefault();
    if (voteType === 'DELETE_GENEALOGY') {
      setConfirmDeleteGenealogyVote(true);
      return;
    }
    void submitOpenVote();
  };

  const handleCastBallot = async (voteId: number, choice: 'YES' | 'NO') => {
    if (!selectedId) return;
    try {
      await genealogyApi.castBallot(selectedId, voteId, { choice });
      push('success', t('genealogy.ballotCast'));
      await loadDetails(selectedId);
    } catch (err) {
      push('error', err instanceof Error ? err.message : t('common.errorGeneric'));
    }
  };

  return (
    <div className="space-y-5">
      {/* Top Heritage Banner & Action Bar (Mobile-first) */}
      <div className="app-glass-card relative overflow-hidden rounded-3xl p-4 sm:p-5">
        <div className="relative flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
          <div className="min-w-0">
            <h1 className="truncate text-xl font-bold tracking-tight text-slate-900 sm:text-2xl dark:text-white">
              {tree ? tree.genealogy.name : t('genealogy.title')}
            </h1>
            <p className="mt-1 line-clamp-2 text-xs text-slate-600 dark:text-slate-300">
              {tree?.genealogy.description || t('genealogy.subtitle')}
            </p>
          </div>
          {canManageActiveFamily && (
            <div className="grid grid-cols-2 gap-2 sm:flex sm:shrink-0 sm:items-center">
              <button
                type="button"
                onClick={() => setShowJoin(true)}
                className="inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-emerald-600/30 bg-white/80 px-3 py-2 text-xs font-semibold text-emerald-800 shadow-2xs transition hover:bg-emerald-50 sm:min-h-0 sm:px-3.5 dark:border-emerald-400/30 dark:bg-white/5 dark:text-emerald-200 dark:hover:bg-white/10"
              >
                <Link2 className="h-4 w-4 shrink-0" />
                <span className="truncate">{t('genealogy.joinOther')}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowCreate(true)}
                className="inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-700 sm:min-h-0 sm:px-3.5"
              >
                <Plus className="h-4 w-4 shrink-0" />
                <span className="truncate">{t('genealogy.createNew')}</span>
              </button>
            </div>
          )}
        </div>

        {/* Genealogy Switcher + KPI Summary Strip (Mobile-optimized: GlassSelect on <sm, pills on sm+) */}
        {list.length > 0 && (
          <div className="relative mt-3.5 flex flex-col gap-3 border-t border-slate-200/60 pt-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between dark:border-white/10">
            {/* Mobile dropdown switcher (no ugly horizontal scrollbar) */}
            <div className="sm:hidden">
              <GlassSelect
                size="sm"
                value={selectedId ? String(selectedId) : ''}
                onChange={(val) => setSelectedId(Number(val))}
                options={list.map((g) => ({
                  value: String(g.id),
                  label: `${g.name} (${t(`genealogy.role_${g.myRole}`, { defaultValue: g.myRole })})`,
                }))}
              />
            </div>

            {/* Desktop/Tablet switcher pills */}
            <div className="no-scrollbar hidden gap-2 sm:flex sm:flex-wrap">
              {list.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setSelectedId(g.id)}
                  className={`flex shrink-0 cursor-pointer items-center gap-2 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                    selectedId === g.id
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'border border-slate-200/70 bg-white/70 text-slate-700 hover:bg-white dark:border-white/10 dark:bg-white/5 dark:text-slate-200'
                  }`}
                >
                  <GitBranch className="h-3.5 w-3.5" />
                  <span>{g.name}</span>
                  <span className="rounded-full bg-black/15 px-1.5 py-0.2 text-[10px]">
                    {t(`genealogy.role_${g.myRole}`, { defaultValue: g.myRole })}
                  </span>
                </button>
              ))}
            </div>

            {tree && (
              <div className="grid grid-cols-4 gap-1.5 text-center text-[11px] tabular-nums text-slate-600 sm:flex sm:flex-wrap sm:items-center sm:gap-4 sm:text-left sm:text-xs dark:text-slate-300">
                <div className="flex flex-col rounded-2xl border border-slate-200/60 bg-white/60 px-2 py-1.5 sm:flex-row sm:items-baseline sm:gap-1 sm:border-0 sm:bg-transparent sm:p-0 dark:border-white/10 dark:bg-white/[0.04] sm:dark:bg-transparent">
                  <strong className="text-sm font-bold text-slate-900 sm:text-xs dark:text-white"><AnimatedNumber value={tree.persons.length} /></strong>
                  <span className="truncate text-[10px] sm:text-xs">{t('genealogy.kpiPersons')}</span>
                </div>
                <div className="flex flex-col rounded-2xl border border-slate-200/60 bg-white/60 px-2 py-1.5 sm:flex-row sm:items-baseline sm:gap-1 sm:border-0 sm:bg-transparent sm:p-0 dark:border-white/10 dark:bg-white/[0.04] sm:dark:bg-transparent">
                  <strong className="text-sm font-bold text-slate-900 sm:text-xs dark:text-white"><AnimatedNumber value={tree.linkedFamilies.length} /></strong>
                  <span className="truncate text-[10px] sm:text-xs">{t('genealogy.kpiFamilies')}</span>
                </div>
                <div className="flex flex-col rounded-2xl border border-slate-200/60 bg-white/60 px-2 py-1.5 sm:flex-row sm:items-baseline sm:gap-1 sm:border-0 sm:bg-transparent sm:p-0 dark:border-white/10 dark:bg-white/[0.04] sm:dark:bg-transparent">
                  <strong className="text-sm font-bold text-slate-900 sm:text-xs dark:text-white"><AnimatedNumber value={posts.length} /></strong>
                  <span className="truncate text-[10px] sm:text-xs">{t('genealogy.kpiPosts')}</span>
                </div>
                <div className="flex flex-col rounded-2xl border border-slate-200/60 bg-white/60 px-2 py-1.5 sm:flex-row sm:items-baseline sm:gap-1 sm:border-0 sm:bg-transparent sm:p-0 dark:border-white/10 dark:bg-white/[0.04] sm:dark:bg-transparent">
                  <strong className="text-sm font-bold text-slate-900 sm:text-xs dark:text-white"><AnimatedNumber value={library.length} /></strong>
                  <span className="truncate text-[10px] sm:text-xs">{t('genealogy.kpiMedia')}</span>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Pending Genealogy Invitations (Strictly visible only to Family OWNER / ADMIN) */}
      {canManageActiveFamily && myInvitations.length > 0 && (
        <div className="app-glass-card space-y-2.5 rounded-3xl border border-emerald-500/25 p-4">
          <p className="text-xs font-bold text-emerald-700 dark:text-emerald-300">
            {t('genealogy.pendingInvitationsTitle')} ({myInvitations.length})
          </p>
          <div className="space-y-2">
            {myInvitations.map((inv) => (
              <div
                key={inv.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200/70 bg-white/70 px-3.5 py-2.5 text-xs dark:border-white/10 dark:bg-white/[0.04]"
              >
                <div>
                  <p className="font-bold text-slate-900 dark:text-white">{inv.genealogyName}</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {t('genealogy.invitedFamilyLabel', { family: inv.familyName, inviter: inv.invitedByName })} · {inv.relationshipLabel}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={inviteBusyId === inv.id}
                    onClick={async () => {
                      setInviteBusyId(inv.id);
                      try {
                        await genealogyApi.acceptInvitation(inv.id);
                        push('success', t('genealogy.invitationAccepted'));
                        await loadList();
                      } catch (err) {
                        push('error', err instanceof Error ? err.message : t('common.errorGeneric'));
                      } finally {
                        setInviteBusyId(null);
                      }
                    }}
                    className="cursor-pointer rounded-xl bg-emerald-600 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                  >
                    {t('genealogy.approve')}
                  </button>
                  <button
                    type="button"
                    disabled={inviteBusyId === inv.id}
                    onClick={async () => {
                      setInviteBusyId(inv.id);
                      try {
                        await genealogyApi.rejectInvitation(inv.id);
                        push('info', t('genealogy.invitationDeclined'));
                        await loadList();
                      } catch (err) {
                        push('error', err instanceof Error ? err.message : t('common.errorGeneric'));
                      } finally {
                        setInviteBusyId(null);
                      }
                    }}
                    className="cursor-pointer rounded-xl border border-rose-400/40 px-3 py-1.5 text-[11px] font-semibold text-rose-600 hover:bg-rose-500/10 disabled:opacity-50 dark:text-rose-300"
                  >
                    {t('genealogy.reject')}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Main Content */}
      {loading ? (
        <div className="app-glass-card h-56 animate-pulse rounded-3xl p-10" />
      ) : list.length === 0 ? (
        <div className="app-glass-card space-y-4 rounded-3xl p-12 text-center">
          <GitBranch className="mx-auto h-12 w-12 text-emerald-500/70" />
          <div>
            <p className="text-base font-bold text-slate-900 dark:text-white">{t('genealogy.empty')}</p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{t('genealogy.emptyHint')}</p>
          </div>
          {canManageActiveFamily && (
            <div className="flex flex-wrap justify-center gap-2.5">
              <button
                type="button"
                onClick={() => setShowCreate(true)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                <Plus className="h-4 w-4" />
                {t('genealogy.createNew')}
              </button>
              <button
                type="button"
                onClick={() => setShowJoin(true)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-emerald-600/30 bg-emerald-500/10 px-4 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300"
              >
                <Link2 className="h-4 w-4" />
                {t('genealogy.joinOther')}
              </button>
            </div>
          )}
        </div>
      ) : tree ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[235px_minmax(0,1fr)]">
          {/* Control Panel Sidebar: Mobile GlassSelect + swipeable no-scrollbar chips, left rail on lg+ */}
          {(() => {
            const navItems = [
              { id: 'TREE' as PanelTab, label: t('genealogy.tabTreeMap'), icon: GitBranch, count: tree.persons.length },
              { id: 'PERSONS' as PanelTab, label: t('genealogy.tabTree'), icon: Users, count: tree.persons.length },
              { id: 'CATEGORIES' as PanelTab, label: t('genealogy.tabCategories'), icon: FolderKanban, count: categories.length },
              { id: 'POSTS' as PanelTab, label: t('genealogy.tabPosts'), icon: Newspaper, count: posts.length },
              { id: 'EVENTS' as PanelTab, label: t('genealogy.tabEvents'), icon: CalendarDays, count: events.length },
              { id: 'LIBRARY' as PanelTab, label: t('genealogy.tabLibrary'), icon: ImageIcon, count: library.length },
              { id: 'MEMBERS' as PanelTab, label: t('genealogy.tabMembers'), icon: Link2, count: accountMembers.length },
              { id: 'VOTES' as PanelTab, label: t('genealogy.tabVotes'), icon: Vote, count: votes.length },
              { id: 'AUDIT' as PanelTab, label: t('genealogy.tabAudit'), icon: History, count: auditTotalItems },
              ...(canDeleteOrManage
                ? [{ id: 'TRASH' as PanelTab, label: t('genealogy.tabTrash'), icon: Trash2, count: trash.length }]
                : []),
            ];
            return (
              <aside className="app-glass-card sticky top-14 z-20 h-fit space-y-2 rounded-2xl p-2.5 sm:rounded-3xl sm:p-3 lg:top-20 lg:space-y-0">
                <p className="mb-2 hidden px-2.5 pt-1 text-xs font-medium text-slate-500 lg:block dark:text-slate-400">
                  {t('genealogy.portalMenuTitle')}
                </p>
                {/* Mobile 1-tap Section Picker (< sm) */}
                <div className="sm:hidden">
                  <GlassSelect
                    size="sm"
                    value={tab}
                    onChange={(v) => setTab(v as PanelTab)}
                    options={navItems.map((it) => ({
                      value: it.id,
                      label: `${it.label} (${it.count})`,
                    }))}
                  />
                </div>
                {/* Smooth swipeable pill bar on mobile/tablet (hidden native scrollbar) & vertical rail on lg+ */}
                <nav className="no-scrollbar flex gap-1.5 overflow-x-auto lg:flex-col lg:overflow-visible">
                  {navItems.map((item) => {
                    const Icon = item.icon;
                    const active = tab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setTab(item.id)}
                        className={`flex shrink-0 cursor-pointer items-center justify-between gap-2 rounded-2xl px-3 py-2 text-left text-xs font-semibold transition lg:py-2.5 ${
                          active
                            ? 'bg-emerald-600 text-white shadow-sm'
                            : 'text-slate-700 hover:bg-slate-900/5 dark:text-slate-200 dark:hover:bg-white/10'
                        }`}
                      >
                        <span className="inline-flex items-center gap-2">
                          <Icon className="h-4 w-4 shrink-0" />
                          <span>{item.label}</span>
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] tabular-nums ${
                            active ? 'bg-white/20 text-white' : 'bg-slate-900/5 text-slate-500 dark:bg-white/10 dark:text-slate-300'
                          }`}
                        >
                          {item.count}
                        </span>
                      </button>
                    );
                  })}
                </nav>
              </aside>
            );
          })()}

          {/* Active Section */}
          <div className="min-w-0 space-y-4">
            {tab === 'TREE' && (
              <div className="space-y-4">
                {canEdit && (
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        resetAddPersonForm();
                        setAddPersonCtx({ mode: 'STANDALONE' });
                      }}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-emerald-700"
                    >
                      <UserPlus className="h-3.5 w-3.5" />
                      {t('genealogy.addPerson')}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPersonA('');
                        setPersonB('');
                        setRelParentType('BIOLOGICAL');
                        setRelMode((m) => (m === 'PARENT' ? 'NONE' : 'PARENT'));
                      }}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200/80 bg-white/75 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-white dark:border-white/10 dark:bg-white/5 dark:text-slate-200"
                    >
                      <GitBranch className="h-3.5 w-3.5" />
                      {t('genealogy.addParentChild')}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPersonA('');
                        setPersonB('');
                        setRelMode((m) => (m === 'SPOUSE' ? 'NONE' : 'SPOUSE'));
                      }}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200/80 bg-white/75 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-white dark:border-white/10 dark:bg-white/5 dark:text-slate-200"
                    >
                      <Heart className="h-3.5 w-3.5 text-rose-500" />
                      {t('genealogy.addSpouse')}
                    </button>
                  </div>
                )}

                {relMode !== 'NONE' && (() => {
                  const linkedIds = new Set<number>();
                  for (const r of tree.relationships) {
                    linkedIds.add(r.personId);
                    linkedIds.add(r.relatedPersonId);
                  }
                  const unlinkedPersons = tree.persons.filter((p) => !linkedIds.has(p.id));
                  return (
                    <form onSubmit={handleAddRelation} className="app-glass-card space-y-2.5 rounded-2xl p-4">
                      <p className="text-[11px] font-medium text-amber-700 dark:text-amber-300">
                        {t('genealogy.relationNewMemberOnlyHint')}
                      </p>
                      {unlinkedPersons.length === 0 ? (
                        <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                          <span>{t('genealogy.noUnlinkedMembersHint')}</span>
                          <button type="button" onClick={() => setRelMode('NONE')} className="cursor-pointer rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
                            {t('common.cancel')}
                          </button>
                        </div>
                      ) : (
                        <div className="flex flex-wrap items-center gap-3">
                          <div className="min-w-[170px] flex-1">
                            <GlassSelect
                              size="sm"
                              value={personA}
                              onChange={setPersonA}
                              placeholder={relMode === 'PARENT' ? t('genealogy.selectParent') : t('genealogy.selectPersonA')}
                              options={[
                                { value: '', label: relMode === 'PARENT' ? t('genealogy.selectParent') : t('genealogy.selectPersonA') },
                                ...tree.persons
                                  .filter((p) => String(p.id) !== personB)
                                  .map((p) => ({ value: String(p.id), label: p.fullName })),
                              ]}
                            />
                          </div>
                          <div className="min-w-[170px] flex-1">
                            <GlassSelect
                              size="sm"
                              value={personB}
                              onChange={setPersonB}
                              placeholder={relMode === 'PARENT' ? t('genealogy.selectNewChild') : t('genealogy.selectNewSpouse')}
                              options={[
                                { value: '', label: relMode === 'PARENT' ? t('genealogy.selectNewChild') : t('genealogy.selectNewSpouse') },
                                ...unlinkedPersons
                                  .filter((p) => String(p.id) !== personA)
                                  .map((p) => ({ value: String(p.id), label: p.fullName })),
                              ]}
                            />
                          </div>
                          {relMode === 'PARENT' && (
                            <div className="min-w-[165px]">
                              <GlassSelect
                                size="sm"
                                value={relParentType}
                                onChange={(v) => setRelParentType(v as 'BIOLOGICAL' | 'ADOPTED' | 'OUT_OF_WEDLOCK')}
                                options={[
                                  { value: 'BIOLOGICAL', label: t('genealogy.childTypeBiological') },
                                  { value: 'ADOPTED', label: t('genealogy.childTypeAdopted') },
                                  { value: 'OUT_OF_WEDLOCK', label: t('genealogy.childTypeOutOfWedlock') },
                                ]}
                              />
                            </div>
                          )}
                          <button type="submit" disabled={!personA || !personB} className="cursor-pointer rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white disabled:opacity-45">
                            {t('common.save')}
                          </button>
                          <button type="button" onClick={() => setRelMode('NONE')} className="cursor-pointer rounded-xl px-3 py-2 text-xs text-slate-500">
                            {t('common.cancel')}
                          </button>
                        </div>
                      )}
                    </form>
                  );
                })()}

                {tree.persons.length === 0 ? (
                  <div className="app-glass-card rounded-3xl p-10 text-center text-sm text-slate-500">
                    {t('genealogy.portalEmptyPersons')}
                  </div>
                ) : (
                  <FamilyTreeCanvas
                    persons={tree.persons}
                    relationships={tree.relationships}
                    canEdit={canEdit}
                    canDelete={canDeleteOrManage}
                    onSelectPerson={(p) => void openPersonInspector(p)}
                    onQuickAddParent={(child) => {
                      resetAddPersonForm();
                      setAddPersonCtx({ mode: 'PARENT', child });
                    }}
                    onQuickAddChild={(parent) => {
                      resetAddPersonForm();
                      setAddPersonCtx({ mode: 'CHILD', parent });
                    }}
                    onQuickAddSpouse={(partner) => {
                      resetAddPersonForm();
                      setPGender(partner.gender === 'MALE' ? 'FEMALE' : 'MALE');
                      setAddPersonCtx({ mode: 'SPOUSE', partner });
                    }}
                    onQuickDeletePerson={(p) => setConfirmDeletePerson(p)}
                    onQuickDeleteBranch={(p) => setConfirmDeleteBranch(p)}
                  />
                )}
              </div>
            )}

            {(tab === 'PERSONS' ||
              tab === 'CATEGORIES' ||
              tab === 'POSTS' ||
              tab === 'EVENTS' ||
              tab === 'LIBRARY' ||
              tab === 'MEMBERS') &&
              selectedId && (
                <GenealogyPortalSections
                  section={tab}
                  genealogyId={selectedId}
                  tree={tree}
                  canEdit={canEdit}
                  isAdminOrOwner={canDeleteOrManage}
                  categories={categories}
                  posts={posts}
                  events={events}
                  libraryAlbums={libraryAlbums}
                  library={library}
                  members={accountMembers}
                  linkRequests={linkRequests}
                  inviteCodes={inviteCodes}
                  onReloadPortal={() => loadDetails(selectedId)}
                  onSelectPerson={(p) => void openPersonInspector(p)}
                  onOpenAddPerson={() => {
                    resetAddPersonForm();
                    setAddPersonCtx({ mode: 'STANDALONE' });
                  }}
                  onRequestDeletePerson={(p) => setConfirmDeletePerson(p)}
                />
              )}

            {tab === 'VOTES' && (
              <div className="space-y-4">
                {canDeleteOrManage && (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => setShowOpenVote((v) => !v)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      <Vote className="h-4 w-4" />
                      {t('genealogy.openVote')}
                    </button>
                  </div>
                )}

                {showOpenVote && (
                  <form onSubmit={handleOpenVote} className="app-glass-card space-y-3 rounded-2xl p-4">
                    <div className="flex flex-wrap items-center gap-3">
                      <div className="min-w-[200px] flex-1">
                        <GlassSelect
                          size="sm"
                          value={voteType}
                          onChange={setVoteType}
                          options={[
                            { value: 'DELETE_GENEALOGY', label: t('genealogy.voteDeleteGenealogy') },
                          ]}
                        />
                      </div>
                      <div className="w-32">
                        <GlassSelect
                          size="sm"
                          value={String(durationDays)}
                          onChange={(v) => setDurationDays(Number(v))}
                          options={[
                            { value: '1', label: `1 ${t('genealogy.days')}` },
                            { value: '3', label: `3 ${t('genealogy.days')}` },
                            { value: '7', label: `7 ${t('genealogy.days')}` },
                          ]}
                        />
                      </div>
                      <button type="submit" className="cursor-pointer rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700">
                        {t('genealogy.startVote')}
                      </button>
                    </div>
                    {voteType === 'DELETE_GENEALOGY' && (
                      <p className="text-[11px] leading-relaxed text-amber-800 dark:text-amber-300">
                        {tree.linkedFamilies.length <= 1
                          ? t('genealogy.deleteVoteSingleFamilyHint')
                          : t('genealogy.deleteVoteMultiFamilyHint')}
                      </p>
                    )}
                  </form>
                )}

                {votes.length === 0 ? (
                  <div className="app-glass-card rounded-2xl p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                    {t('genealogy.noVotes')}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    {votes.map((v) => {
                      const voteTypeLabel =
                        v.voteType === 'DELETE_BRANCH'
                          ? t('genealogy.voteDeleteBranch')
                          : v.voteType === 'DELETE_GENEALOGY'
                            ? t('genealogy.voteDeleteGenealogy')
                            : t('genealogy.voteSuccession');
                      const statusCls =
                        v.status === 'PASSED'
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : v.status === 'REJECTED' || v.status === 'EXPIRED'
                            ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                            : 'bg-amber-500/15 text-amber-800 dark:text-amber-300';
                      const yesPct = v.totalFamiliesSnapshot > 0 ? Math.min(100, Math.round((v.yesCount / v.totalFamiliesSnapshot) * 100)) : 0;
                      const noPct = v.totalFamiliesSnapshot > 0 ? Math.min(100, Math.round((v.noCount / v.totalFamiliesSnapshot) * 100)) : 0;
                      return (
                        <div key={v.id} className="app-glass-card space-y-3 rounded-2xl p-5">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <span className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-900 dark:text-white">
                                <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-500" />
                                <span className="truncate">{voteTypeLabel}</span>
                              </span>
                              {v.targetPersonName && (
                                <p className="mt-0.5 text-xs font-medium text-amber-700 dark:text-amber-300">
                                  {t('genealogy.voteTargetBranchLabel')}: {v.targetPersonName}
                                </p>
                              )}
                            </div>
                            <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${statusCls}`}>
                              {v.status}
                            </span>
                          </div>
                          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200/70 dark:bg-white/10">
                            <div className="flex h-full w-full">
                              <div className="h-full bg-emerald-500 transition-all" style={{ width: `${yesPct}%` }} />
                              <div className="h-full bg-rose-500 transition-all" style={{ width: `${noPct}%` }} />
                            </div>
                          </div>
                          <div className="grid grid-cols-3 gap-2 text-center text-xs tabular-nums">
                            <div className="rounded-xl bg-white/50 p-2 dark:bg-white/5">
                              <p className="text-slate-500">{t('genealogy.electorate')}</p>
                              <p className="text-base font-bold text-slate-900 dark:text-white">{v.totalFamiliesSnapshot}</p>
                            </div>
                            <div className="rounded-xl bg-emerald-500/10 p-2">
                              <p className="text-emerald-700 dark:text-emerald-300">{t('genealogy.voteYes')}</p>
                              <p className="text-base font-bold text-emerald-700 dark:text-emerald-300">{v.yesCount}</p>
                            </div>
                            <div className="rounded-xl bg-rose-500/10 p-2">
                              <p className="text-rose-700 dark:text-rose-300">{t('genealogy.voteNo')}</p>
                              <p className="text-base font-bold text-rose-700 dark:text-rose-300">{v.noCount}</p>
                            </div>
                          </div>
                          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                            <span>
                              {t('genealogy.voteDeadline')}: {new Date(v.endsAt).toLocaleDateString(i18n.language)}
                            </span>
                            {v.hasVoted && (
                              <span className="inline-flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-300">
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                {t('genealogy.voteAlreadyCast')}
                              </span>
                            )}
                          </div>
                          {v.status === 'OPEN' && v.canVote && (
                            <div className="flex gap-2 pt-1">
                              <button type="button" onClick={() => void handleCastBallot(v.id, 'YES')} className="flex-1 cursor-pointer rounded-xl bg-emerald-600 py-2 text-xs font-semibold text-white hover:bg-emerald-500">
                                {t('genealogy.voteYes')}
                              </button>
                              <button type="button" onClick={() => void handleCastBallot(v.id, 'NO')} className="flex-1 cursor-pointer rounded-xl bg-rose-600 py-2 text-xs font-semibold text-white hover:bg-rose-500">
                                {t('genealogy.voteNo')}
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {tab === 'AUDIT' && (
              <div className="space-y-3">
                {auditLogs.length === 0 ? (
                  <div className="app-glass-card rounded-2xl p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                    {t('audit.empty')}
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {auditLogs.map((log) => {
                      const info = formatGenealogyAuditLog(log, i18n.language);
                      const dotClass =
                        info.tone === 'emerald'
                          ? 'bg-emerald-500'
                          : info.tone === 'rose'
                            ? 'bg-rose-500'
                            : info.tone === 'amber'
                              ? 'bg-amber-500'
                              : info.tone === 'indigo'
                                ? 'bg-indigo-500'
                                : 'bg-sky-500';
                      return (
                        <div key={log.id} className="app-glass-card flex flex-wrap items-center justify-between gap-2 rounded-2xl px-4 py-3 text-xs">
                          <div className="flex items-start gap-2.5">
                            <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${dotClass}`} />
                            <p className="leading-relaxed text-slate-700 dark:text-slate-200">
                              <span className="font-semibold text-slate-900 dark:text-white">{info.actor}</span>{' '}
                              {info.sentence}
                            </p>
                          </div>
                          <span className="text-[11px] tabular-nums text-slate-400">
                            {new Date(log.createdAt).toLocaleString(i18n.language)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
                <PaginationBar
                  page={auditPage}
                  totalPages={auditTotalPages}
                  totalItems={auditTotalItems}
                  onPageChange={(p) => void loadAuditPage(p)}
                />
              </div>
            )}

            {tab === 'TRASH' && (
              <div className="space-y-3">
                {trash.length === 0 ? (
                  <div className="app-glass-card rounded-2xl p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                    {t('genealogy.trashEmpty')}
                  </div>
                ) : (
                  trash.map((item) => (
                    <div key={item.id} className="app-glass-card flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
                      <div>
                        <p className="text-sm font-semibold text-slate-900 dark:text-white">
                          <span className="mr-2 inline-flex items-center rounded-lg bg-slate-500/12 px-2 py-0.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                            {formatTrashEntityLabel(item.entityType, i18n.language)}
                          </span>
                          {item.deleteReason || `#${item.entityId}`}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                          {t('genealogy.expiresAt')}: {new Date(item.expiresAt).toLocaleDateString(i18n.language)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void handleRestoreTrash(item.id)}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          {t('genealogy.restore')}
                        </button>
                        {myRole === 'OWNER' && (
                          <button
                            type="button"
                            onClick={() => setConfirmPermanentTrash(item)}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            {t('genealogy.permanentDelete')}
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      ) : null}

      {/* Create Genealogy Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-[60] flex items-end justify-center bg-slate-950/55 p-0 backdrop-blur-xs sm:items-center sm:p-4" onClick={() => setShowCreate(false)}>
          <form onSubmit={handleCreateGenealogy} onClick={(e) => e.stopPropagation()} className="app-glass-popover max-h-[90vh] w-full max-w-lg space-y-4 overflow-y-auto rounded-t-3xl p-5 sm:rounded-3xl sm:p-6">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">{t('genealogy.createNew')}</h3>
              <button type="button" onClick={() => setShowCreate(false)} className="cursor-pointer rounded-lg p-1 text-slate-400">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">{t('genealogy.nameLabel')}</label>
                <input required value={gName} onChange={(e) => setGName(e.target.value)} placeholder={t('genealogy.namePlaceholder')} className="app-glass-input w-full rounded-xl px-3.5 py-2 text-sm" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">{t('genealogy.relationLabel')}</label>
                <input value={gLabel} onChange={(e) => setGLabel(e.target.value)} placeholder={t('genealogy.relationPlaceholder')} className="app-glass-input w-full rounded-xl px-3.5 py-2 text-sm" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">{t('genealogy.portalDescription')}</label>
                <textarea rows={2} value={gDesc} onChange={(e) => setGDesc(e.target.value)} className="app-glass-input w-full rounded-xl px-3.5 py-2 text-sm" />
              </div>
              <p className="text-xs text-slate-500">
                {activeFamily ? `${t('genealogy.linkingFamily')}: ${activeFamily.name}` : t('genealogy.needActiveFamily')}
              </p>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShowCreate(false)} className="cursor-pointer rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
                {t('common.cancel')}
              </button>
              <button type="submit" className="cursor-pointer rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700">
                {t('common.save')}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Join Another Genealogy Modal */}
      {showJoin && (
        <div className="fixed inset-0 z-[60] flex items-end justify-center bg-slate-950/55 p-0 backdrop-blur-xs sm:items-center sm:p-4" onClick={() => setShowJoin(false)}>
          <form onSubmit={handleSubmitJoin} onClick={(e) => e.stopPropagation()} className="app-glass-popover max-h-[90vh] w-full max-w-md space-y-4 overflow-y-auto rounded-t-3xl p-5 sm:rounded-3xl sm:p-6">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">{t('genealogy.joinOther')}</h3>
              <button type="button" onClick={() => setShowJoin(false)} className="cursor-pointer rounded-lg p-1 text-slate-400">
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">{t('genealogy.joinOtherHint')}</p>
            <div className="flex gap-2">
              <input
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value)}
                placeholder={t('genealogy.joinCodePlaceholder')}
                className="app-glass-input flex-1 rounded-xl px-3 py-2 text-sm"
              />
              <button
                type="button"
                disabled={joinBusy || !joinCode.trim()}
                onClick={() => void handleLookupJoin()}
                className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50 dark:bg-white dark:text-slate-900"
              >
                <Search className="h-3.5 w-3.5" />
                {t('genealogy.joinFind')}
              </button>
            </div>

            {joinPreview && (
              <div className="space-y-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/[0.08] p-4">
                <div>
                  <p className="text-sm font-bold text-slate-900 dark:text-white">
                    {joinPreview.genealogyName}
                  </p>
                  {joinPreview.description && (
                    <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">{joinPreview.description}</p>
                  )}
                  <p className="mt-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                    {t('genealogy.linkedFamilies')}: {joinPreview.linkedFamilyCount}
                  </p>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                    {t('genealogy.relationLabel')}
                  </label>
                  <input
                    required
                    value={joinRelation}
                    onChange={(e) => setJoinRelation(e.target.value)}
                    placeholder={t('genealogy.relationPlaceholder')}
                    className="app-glass-input w-full rounded-xl px-3 py-2 text-xs"
                  />
                </div>
                <p className="text-[11px] text-slate-500">
                  {activeFamily ? `${t('genealogy.linkingFamily')}: ${activeFamily.name}` : t('genealogy.needActiveFamily')}
                </p>
              </div>
            )}

            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShowJoin(false)} className="cursor-pointer rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
                {t('common.cancel')}
              </button>
              <button
                type="submit"
                disabled={joinBusy || !joinPreview || !activeFamilyId || !joinRelation.trim()}
                className="cursor-pointer rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-45"
              >
                {t('genealogy.portalSendLinkReq')}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add Person Modal (Full cp.giaphadaiviet.vn Fields + Context-Aware Child/Spouse) */}
      {addPersonCtx && (
        <div className="fixed inset-0 z-[60] flex items-end justify-center bg-slate-950/55 p-0 backdrop-blur-xs sm:items-center sm:p-4" onClick={() => setAddPersonCtx(null)}>
          <form onSubmit={handleAddPerson} onClick={(e) => e.stopPropagation()} className="app-glass-popover max-h-[92vh] w-full max-w-xl space-y-4 overflow-y-auto rounded-t-3xl p-5 sm:max-h-[88vh] sm:rounded-3xl sm:p-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {addPersonCtx.mode === 'PARENT'
                    ? t('genealogy.addParentOf', { name: addPersonCtx.child.fullName })
                    : addPersonCtx.mode === 'CHILD'
                      ? t('genealogy.addChildOf', { name: addPersonCtx.parent.fullName })
                      : addPersonCtx.mode === 'SPOUSE'
                        ? t('genealogy.addSpouseOf', { name: addPersonCtx.partner.fullName })
                        : t('genealogy.addPerson')}
                </h3>
              </div>
              <button type="button" onClick={() => setAddPersonCtx(null)} className="cursor-pointer rounded-lg p-1 text-slate-400">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">{t('genealogy.personFullNameHuy')}</label>
                <input required value={pName} onChange={(e) => setPName(e.target.value)} className="app-glass-input w-full rounded-xl px-3 py-2 text-xs" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">{t('genealogy.personAlternateName')}</label>
                <input value={pAltName} onChange={(e) => setPAltName(e.target.value)} placeholder={t('genealogy.personAlternatePlaceholder')} className="app-glass-input w-full rounded-xl px-3 py-2 text-xs" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">{t('genealogy.portalGenderCol')}</label>
                <GlassSelect
                  size="sm"
                  value={pGender}
                  onChange={setPGender}
                  options={[
                    { value: 'MALE', label: t('genealogy.genderMale') },
                    { value: 'FEMALE', label: t('genealogy.genderFemale') },
                    { value: 'UNKNOWN', label: t('genealogy.genderUnknown') },
                  ]}
                />
              </div>
              {addPersonCtx.mode === 'CHILD' ? (
                <>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">{t('genealogy.personBirthOrder')}</label>
                      <input type="number" min={1} max={30} value={pBirthOrder} onChange={(e) => setPBirthOrder(e.target.value)} placeholder="1, 2..." className="app-glass-input w-full rounded-xl px-3 py-2 text-xs" />
                    </div>
                    <div className="flex items-end pb-1">
                      <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
                        <input type="checkbox" checked={pLiving} onChange={(e) => setPLiving(e.target.checked)} className="h-4 w-4 rounded accent-emerald-600" />
                        {t('genealogy.personLiving')}
                      </label>
                    </div>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">{t('genealogy.childParentRelationLabel')}</label>
                    <GlassSelect
                      size="sm"
                      value={pParentType}
                      onChange={(v) => setPParentType(v as 'BIOLOGICAL' | 'ADOPTED' | 'OUT_OF_WEDLOCK')}
                      options={[
                        { value: 'BIOLOGICAL', label: t('genealogy.childTypeBiological') },
                        { value: 'ADOPTED', label: t('genealogy.childTypeAdopted') },
                        { value: 'OUT_OF_WEDLOCK', label: t('genealogy.childTypeOutOfWedlock') },
                      ]}
                    />
                  </div>
                </>
              ) : (
                <div className="flex items-end pb-1">
                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
                    <input type="checkbox" checked={pLiving} onChange={(e) => setPLiving(e.target.checked)} className="h-4 w-4 rounded accent-emerald-600" />
                    {t('genealogy.personLiving')}
                  </label>
                </div>
              )}
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">{t('genealogy.personBirthDateSolar')}</label>
                <GlassDatePicker
                  value={pBirthDate}
                  onChange={(val) => {
                    setPBirthDate(val);
                    const lunar = solarIsoToLunarString(val);
                    if (lunar) setPLunarBirth(lunar);
                  }}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">{t('genealogy.personBirthDateLunar')}</label>
                <input
                  value={pLunarBirth}
                  onChange={(e) => {
                    const val = e.target.value;
                    setPLunarBirth(val);
                    const solar = lunarStringToSolarIso(val);
                    if (solar) setPBirthDate(solar);
                  }}
                  placeholder="DD/MM/YYYY"
                  className="app-glass-input w-full rounded-xl px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">{t('genealogy.birthPlace')}</label>
                <input value={pBirthPlace} onChange={(e) => setPBirthPlace(e.target.value)} className="app-glass-input w-full rounded-xl px-3 py-2 text-xs" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">{t('genealogy.personOccupation')}</label>
                <input value={pOccupation} onChange={(e) => setPOccupation(e.target.value)} className="app-glass-input w-full rounded-xl px-3 py-2 text-xs" />
              </div>
              {!pLiving && (
                <>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">{t('genealogy.personDeathDateSolar')}</label>
                    <GlassDatePicker
                      value={pDeathDate}
                      onChange={(val) => {
                        setPDeathDate(val);
                        const lunar = solarIsoToLunarString(val);
                        if (lunar) setPLunarDeath(lunar);
                      }}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">{t('genealogy.personDeathDateLunar')}</label>
                    <input
                      value={pLunarDeath}
                      onChange={(e) => {
                        const val = e.target.value;
                        setPLunarDeath(val);
                        const solar = lunarStringToSolarIso(val);
                        if (solar) setPDeathDate(solar);
                      }}
                      placeholder="DD/MM/YYYY"
                      className="app-glass-input w-full rounded-xl px-3 py-2 text-xs"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">{t('genealogy.personBurialPlace')}</label>
                    <input value={pBurialPlace} onChange={(e) => setPBurialPlace(e.target.value)} className="app-glass-input w-full rounded-xl px-3 py-2 text-xs" />
                  </div>
                </>
              )}
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setAddPersonCtx(null)} className="cursor-pointer rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
                {t('common.cancel')}
              </button>
              <button type="submit" className="cursor-pointer rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700">
                {t('common.save')}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Full cp.giaphadaiviet.vn Person Detail & Edit Modal */}
      {selectedPerson && tree && selectedId && (
        <PersonDetailModal
          genealogyId={selectedId}
          person={selectedPerson}
          allPersons={tree.persons}
          relationships={tree.relationships}
          notes={personNotes}
          canEdit={canEdit}
          canDelete={canDeleteOrManage}
          onClose={() => setSelectedPerson(null)}
          onSelectOtherPerson={(p) => void openPersonInspector(p)}
          onUpdated={async (updated) => {
            setSelectedPerson(updated);
            await loadDetails(selectedId);
          }}
          onNotesChanged={async () => {
            const notes = await genealogyApi.listNotes(selectedId, selectedPerson.id);
            setPersonNotes(notes);
          }}
          onRequestDeletePerson={(p) => setConfirmDeletePerson(p)}
          onRequestDeleteBranch={(p) => setConfirmDeleteBranch(p)}
          onRequestDeleteNote={(noteId) => setConfirmDeleteNoteId(noteId)}
        />
      )}

      {/* Confirmation Modals */}
      <ConfirmModal
        open={confirmDeletePerson !== null}
        title={t('genealogy.deletePersonConfirmTitle')}
        description={t('genealogy.deletePersonConfirmDesc', { name: confirmDeletePerson?.fullName ?? '' })}
        tone="danger"
        onCancel={() => setConfirmDeletePerson(null)}
        onConfirm={() => {
          if (confirmDeletePerson) return handleDeletePerson(confirmDeletePerson.id);
        }}
      />
      <ConfirmModal
        open={confirmDeleteBranch !== null}
        title={t('genealogy.deleteBranchConfirmTitle')}
        description={t('genealogy.deleteBranchConfirmDesc', {
          name: confirmDeleteBranch?.fullName ?? '',
          count: confirmDeleteBranch ? countDescendants(confirmDeleteBranch.id) : 0,
        })}
        tone="danger"
        onCancel={() => setConfirmDeleteBranch(null)}
        onConfirm={() => {
          if (confirmDeleteBranch) return handleDeleteBranch(confirmDeleteBranch.id);
        }}
      />
      <ConfirmModal
        open={confirmDeleteNoteId !== null}
        title={t('genealogy.deleteNoteConfirmTitle')}
        description={t('genealogy.deleteNoteConfirmDesc')}
        tone="danger"
        onCancel={() => setConfirmDeleteNoteId(null)}
        onConfirm={() => {
          if (confirmDeleteNoteId !== null) return handleDeleteNote(confirmDeleteNoteId);
        }}
      />
      <ConfirmModal
        open={confirmPermanentTrash !== null}
        title={t('genealogy.permanentDeleteTitle')}
        description={t('genealogy.permanentDeleteDesc', {
          name: confirmPermanentTrash ? `${confirmPermanentTrash.entityType} #${confirmPermanentTrash.entityId}` : '',
        })}
        tone="danger"
        onCancel={() => setConfirmPermanentTrash(null)}
        onConfirm={() => {
          if (confirmPermanentTrash) return handlePermanentDeleteTrash(confirmPermanentTrash.id);
        }}
      />
      <ConfirmModal
        open={confirmDeleteGenealogyVote && tree !== null}
        title={t('genealogy.voteDeleteGenealogy')}
        description={t('genealogy.deleteGenealogyVoteConfirm', { name: tree?.genealogy.name ?? '' })}
        requireConfirmText={tree?.genealogy.name}
        tone="danger"
        onCancel={() => setConfirmDeleteGenealogyVote(false)}
        onConfirm={submitOpenVote}
      />
    </div>
  );
}
