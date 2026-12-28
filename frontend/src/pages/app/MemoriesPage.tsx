import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ArrowLeft,
  BookHeart,
  BookOpen,
  Calendar,
  Check,
  Clock,
  Film,
  FolderHeart,
  Image as ImageIcon,
  ImagePlus,
  LayoutGrid,
  Lock,
  MapPin,
  Pencil,
  Plus,
  Search,
  Share2,
  Trash2,
  Upload,
  Users,
  Video,
  X,
} from 'lucide-react';
import { useActiveFamily } from '../../context/ActiveFamilyContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../components/ToastProvider';
import { ConfirmModal } from '../../components/ConfirmModal';
import { ActivityLogButton } from '../../components/ActivityLogButton';
import { GlassSelect } from '../../components/GlassSelect';
import { PaginationBar } from '../../components/PaginationBar';
import { familyApi, type FamilyMemberItem } from '../../services/authApi';
import { calendarApi, type FamilyEventItem } from '../../services/familyLifeApi';
import {
  memoryApi,
  type AlbumItem,
  type AlbumMediaItem,
  type MediaItem,
  type MemoryItem,
  type MemoryVisibility,
} from '../../services/heritageApi';

type MemoriesTab = 'OVERVIEW' | 'MEDIA' | 'ALBUMS' | 'STORIES' | 'TIMELINE' | 'SHARED';

const FALLBACK_COVERS = [
  '/images/memories/gathering-wide.webp',
  '/images/memories/travel.webp',
  '/images/memories/birthday.webp',
  '/images/memories/reunion.webp',
  '/images/memories/anniversary.webp',
  '/images/memories/tet.webp',
];

const MEDIA_PAGE_SIZE = 12;
const ALBUM_PAGE_SIZE = 10;
const STORY_PAGE_SIZE = 10;

interface TimelineEntry {
  key: string;
  kind: 'IMAGE' | 'VIDEO' | 'STORY';
  dateIso: string;
  year: string;
  monthKey: string;
  title: string;
  subtitle: string;
  thumbUrl: string;
  isVideo: boolean;
  visibility: MemoryVisibility;
  creatorId: number;
  creatorName: string;
  albumId: number | null;
  eventId: number | null;
  taggedUserIds: number[];
  rawMedia?: AlbumMediaItem;
  rawStory?: MemoryItem;
}

export default function MemoriesPage() {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const { activeFamilyId, activeFamily } = useActiveFamily();
  const { push } = useToast();

  // Active sub-tab & selected album detail
  const [tab, setTab] = useState<MemoriesTab>('OVERVIEW');
  const [selectedAlbumDetailId, setSelectedAlbumDetailId] = useState<number | null>(null);

  // Core data (scoped strictly to activeFamilyId)
  const [albums, setAlbums] = useState<AlbumItem[]>([]);
  const [familyMedia, setFamilyMedia] = useState<AlbumMediaItem[]>([]);
  const [stories, setStories] = useState<MemoryItem[]>([]);
  const [storyMediaMap, setStoryMediaMap] = useState<Record<number, MediaItem[]>>({});
  const [members, setMembers] = useState<FamilyMemberItem[]>([]);
  const [events, setEvents] = useState<FamilyEventItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Global search + tab filters + pagination
  const [searchQuery, setSearchQuery] = useState('');
  const [mediaTypeFilter, setMediaTypeFilter] = useState<'ALL' | 'IMAGE' | 'VIDEO'>('ALL');
  const [mediaAlbumFilter, setMediaAlbumFilter] = useState('');
  const [mediaMemberFilter, setMediaMemberFilter] = useState('');
  const [mediaEventFilter, setMediaEventFilter] = useState('');
  const [mediaPage, setMediaPage] = useState(0);

  const [albumScopeFilter, setAlbumScopeFilter] = useState<'ALL' | 'MINE' | 'FAMILY' | 'PRIVATE'>('ALL');
  const [albumSort, setAlbumSort] = useState<'NEWEST' | 'OLDEST' | 'MOST_MEDIA'>('NEWEST');
  const [albumPage, setAlbumPage] = useState(0);

  const [storyVisFilter, setStoryVisFilter] = useState<'ALL' | MemoryVisibility>('ALL');
  const [storyPage, setStoryPage] = useState(0);

  const [timelineYear, setTimelineYear] = useState('');
  const [timelineKind, setTimelineKind] = useState<'ALL' | 'IMAGE' | 'VIDEO' | 'STORY'>('ALL');
  const [timelineMember, setTimelineMember] = useState('');
  const [timelineEvent, setTimelineEvent] = useState('');

  // Detail Modals & Lightbox
  const [viewingMedia, setViewingMedia] = useState<AlbumMediaItem | null>(null);
  const [editingMedia, setEditingMedia] = useState<AlbumMediaItem | null>(null);
  const [editMediaTitle, setEditMediaTitle] = useState('');
  const [editMediaCaption, setEditMediaCaption] = useState('');
  const [editMediaDate, setEditMediaDate] = useState('');
  const [editMediaLocation, setEditMediaLocation] = useState('');
  const [editMediaEventId, setEditMediaEventId] = useState('');
  const [editMediaTagged, setEditMediaTagged] = useState<number[]>([]);
  const [savingMediaMeta, setSavingMediaMeta] = useState(false);

  const [viewingStory, setViewingStory] = useState<MemoryItem | null>(null);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

  // Upload into Album Modal (MEM-BR-01: album required)
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadTargetAlbumId, setUploadTargetAlbumId] = useState('');
  const [uploadFiles, setUploadFiles] = useState<File[]>([]);
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadCaption, setUploadCaption] = useState('');
  const [uploadTakenDate, setUploadTakenDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [uploadLocation, setUploadLocation] = useState('');
  const [uploadEventId, setUploadEventId] = useState('');
  const [uploadTagged, setUploadTagged] = useState<number[]>([]);
  const [uploadingFiles, setUploadingFiles] = useState(false);

  // Create / Edit Album Modal
  const [showAlbumModal, setShowAlbumModal] = useState(false);
  const [editingAlbum, setEditingAlbum] = useState<AlbumItem | null>(null);
  const [albumTitle, setAlbumTitle] = useState('');
  const [albumDesc, setAlbumDesc] = useState('');
  const [albumVis, setAlbumVis] = useState<MemoryVisibility>('FAMILY');
  const [albumCoverFile, setAlbumCoverFile] = useState<File | null>(null);
  const [savingAlbum, setSavingAlbum] = useState(false);
  const coverInputRef = useRef<HTMLInputElement | null>(null);

  // Create / Edit Story Modal
  const [showStoryModal, setShowStoryModal] = useState(false);
  const [editingStory, setEditingStory] = useState<MemoryItem | null>(null);
  const [storyTitle, setStoryTitle] = useState('');
  const [storyContent, setStoryContent] = useState('');
  const [storyDate, setStoryDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [storyLocation, setStoryLocation] = useState('');
  const [storyAlbumId, setStoryAlbumId] = useState('');
  const [storyEventId, setStoryEventId] = useState('');
  const [storyTagged, setStoryTagged] = useState<number[]>([]);
  const [storyVis, setStoryVis] = useState<MemoryVisibility>('FAMILY');
  const [storyFiles, setStoryFiles] = useState<File[]>([]);
  const [savingStory, setSavingStory] = useState(false);

  // Confirm Deletes
  const [deletingAlbum, setDeletingAlbum] = useState<AlbumItem | null>(null);
  const [deletingMedia, setDeletingMedia] = useState<AlbumMediaItem | null>(null);
  const [deletingStory, setDeletingStory] = useState<MemoryItem | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const load = useCallback(async () => {
    if (!activeFamilyId) {
      setAlbums([]);
      setFamilyMedia([]);
      setStories([]);
      setMembers([]);
      setEvents([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [albs, mediaList, storyList, famDetail, evtList] = await Promise.all([
        memoryApi.listAlbums(activeFamilyId),
        memoryApi.listFamilyMedia(activeFamilyId).catch(() => [] as AlbumMediaItem[]),
        memoryApi.list({ familyId: activeFamilyId }),
        familyApi.getDetail(activeFamilyId).catch(() => null),
        calendarApi.listEvents(activeFamilyId).catch(() => [] as FamilyEventItem[]),
      ]);
      setAlbums(albs);
      setFamilyMedia(mediaList);
      setStories(storyList);
      setMembers(famDetail?.members ?? []);
      setEvents(evtList.filter((e) => e.eventType !== 'BIRTHDAY'));

      const entries = await Promise.all(
        storyList.map(async (s) => {
          try {
            const list = await memoryApi.listMedia(s.id);
            return [s.id, list] as const;
          } catch {
            return [s.id, [] as MediaItem[]] as const;
          }
        })
      );
      setStoryMediaMap(Object.fromEntries(entries));
    } catch (err) {
      push('error', err instanceof Error ? err.message : t('common.errorGeneric'));
    } finally {
      setLoading(false);
    }
  }, [activeFamilyId, push, t]);

  useEffect(() => {
    setSelectedAlbumDetailId(null);
    void load();
  }, [load]);

  // Reset pagination when filters change
  useEffect(() => { setMediaPage(0); }, [searchQuery, mediaTypeFilter, mediaAlbumFilter, mediaMemberFilter, mediaEventFilter, activeFamilyId]);
  useEffect(() => { setAlbumPage(0); }, [searchQuery, albumScopeFilter, albumSort, activeFamilyId]);
  useEffect(() => { setStoryPage(0); }, [searchQuery, storyVisFilter, activeFamilyId]);

  const memberNameMap = useMemo(() => {
    const map: Record<number, string> = {};
    members.forEach((m) => { map[m.userId] = m.fullName; });
    return map;
  }, [members]);

  const eventTitleMap = useMemo(() => {
    const map: Record<number, string> = {};
    events.forEach((e) => { map[e.id] = e.title; });
    return map;
  }, [events]);

  const albumMap = useMemo(() => {
    const map: Record<number, AlbumItem> = {};
    albums.forEach((a) => { map[a.id] = a; });
    return map;
  }, [albums]);

  // §3.2 B: 4 exact stats (Albums, Photos, Videos, Stories)
  const stats = useMemo(() => {
    let photoCount = 0;
    let videoCount = 0;
    familyMedia.forEach((m) => {
      if (m.mediaType === 'VIDEO') videoCount += 1;
      else photoCount += 1;
    });
    return {
      albumsCount: albums.length,
      photoCount,
      videoCount,
      storiesCount: stories.length,
    };
  }, [albums.length, familyMedia, stories.length]);

  const heroPolaroidUrl = useMemo(() => {
    const firstImg = familyMedia.find((m) => m.mediaType === 'IMAGE');
    if (firstImg) return firstImg.signedUrl;
    const albumWithCover = albums.find((a) => a.coverUrl);
    if (albumWithCover?.coverUrl) return albumWithCover.coverUrl;
    return '/images/memories/gathering-wide.webp';
  }, [familyMedia, albums]);

  const formatDate = (iso: string | null) => {
    if (!iso) return '';
    try {
      return new Intl.DateTimeFormat(i18n.language, { dateStyle: 'medium' }).format(new Date(iso));
    } catch {
      return iso;
    }
  };

  // Unified Timeline entries (Photos + Videos + Stories, auto-sorted by takenDate/memoryDate fallback createdAt)
  const allTimelineEntries = useMemo<TimelineEntry[]>(() => {
    const items: TimelineEntry[] = [];
    familyMedia.forEach((m) => {
      const dateIso = m.takenDate || m.createdAt;
      items.push({
        key: `media-${m.id}`,
        kind: m.mediaType === 'VIDEO' ? 'VIDEO' : 'IMAGE',
        dateIso,
        year: dateIso.slice(0, 4),
        monthKey: dateIso.slice(0, 7),
        title: m.title || m.albumTitle,
        subtitle: m.caption || m.albumTitle,
        thumbUrl: m.signedUrl,
        isVideo: m.mediaType === 'VIDEO',
        visibility: m.albumVisibility,
        creatorId: m.uploadedBy,
        creatorName: m.uploadedByName,
        albumId: m.albumId,
        eventId: m.eventId,
        taggedUserIds: m.taggedUserIds ?? [],
        rawMedia: m,
      });
    });
    stories.forEach((s, idx) => {
      const dateIso = s.memoryDate || s.createdAt;
      const firstImg = (storyMediaMap[s.id] ?? []).find((x) => x.mediaType === 'IMAGE');
      const linkedAlbumCover = s.albumId ? albumMap[s.albumId]?.coverUrl : null;
      items.push({
        key: `story-${s.id}`,
        kind: 'STORY',
        dateIso,
        year: dateIso.slice(0, 4),
        monthKey: dateIso.slice(0, 7),
        title: s.title,
        subtitle: s.content || '',
        thumbUrl: firstImg?.signedUrl || linkedAlbumCover || FALLBACK_COVERS[(s.id + idx) % FALLBACK_COVERS.length],
        isVideo: false,
        visibility: s.visibility,
        creatorId: s.createdBy,
        creatorName: s.createdByName,
        albumId: s.albumId,
        eventId: s.eventId,
        taggedUserIds: s.taggedUserIds ?? [],
        rawStory: s,
      });
    });
    return items.sort((a, b) => b.dateIso.localeCompare(a.dateIso));
  }, [familyMedia, stories, storyMediaMap, albumMap]);

  const recentEntries = useMemo(() => allTimelineEntries.slice(0, 4), [allTimelineEntries]);

  // §10: Shared with me = FAMILY content created by OTHER members in current Family (never PRIVATE!)
  const sharedEntries = useMemo(
    () =>
      allTimelineEntries.filter(
        (item) => item.visibility === 'FAMILY' && item.creatorId !== user?.id
      ),
    [allTimelineEntries, user?.id]
  );

  // Filtered Media Gallery (§5.2)
  const filteredMedia = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return familyMedia.filter((m) => {
      if (mediaTypeFilter !== 'ALL' && m.mediaType !== mediaTypeFilter) return false;
      if (mediaAlbumFilter && String(m.albumId) !== mediaAlbumFilter) return false;
      if (mediaMemberFilter) {
        const uid = Number(mediaMemberFilter);
        if (m.uploadedBy !== uid && !(m.taggedUserIds ?? []).includes(uid)) return false;
      }
      if (mediaEventFilter && String(m.eventId ?? '') !== mediaEventFilter) return false;
      if (q) {
        const hay = `${m.title ?? ''} ${m.caption ?? ''} ${m.albumTitle} ${m.locationName ?? ''} ${m.uploadedByName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [familyMedia, searchQuery, mediaTypeFilter, mediaAlbumFilter, mediaMemberFilter, mediaEventFilter]);

  const mediaTotalPages = Math.max(1, Math.ceil(filteredMedia.length / MEDIA_PAGE_SIZE));
  const safeMediaPage = Math.min(mediaPage, mediaTotalPages - 1);
  const pagedMedia = filteredMedia.slice(safeMediaPage * MEDIA_PAGE_SIZE, (safeMediaPage + 1) * MEDIA_PAGE_SIZE);

  // Filtered Albums (§4.2)
  const filteredAlbums = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = albums.filter((a) => {
      if (albumScopeFilter === 'MINE' && a.createdBy !== user?.id) return false;
      if (albumScopeFilter === 'FAMILY' && a.visibility !== 'FAMILY') return false;
      if (albumScopeFilter === 'PRIVATE' && a.visibility !== 'PRIVATE') return false;
      if (q && !`${a.title} ${a.description ?? ''} ${a.createdByName}`.toLowerCase().includes(q)) return false;
      return true;
    });
    return [...list].sort((a, b) => {
      if (albumSort === 'OLDEST') return a.createdAt.localeCompare(b.createdAt);
      if (albumSort === 'MOST_MEDIA') return (b.photoCount + b.videoCount) - (a.photoCount + a.videoCount);
      return b.createdAt.localeCompare(a.createdAt);
    });
  }, [albums, searchQuery, albumScopeFilter, albumSort, user?.id]);

  const albumTotalPages = Math.max(1, Math.ceil(filteredAlbums.length / ALBUM_PAGE_SIZE));
  const safeAlbumPage = Math.min(albumPage, albumTotalPages - 1);
  const pagedAlbums = filteredAlbums.slice(safeAlbumPage * ALBUM_PAGE_SIZE, (safeAlbumPage + 1) * ALBUM_PAGE_SIZE);

  // Filtered Stories (§6.2)
  const filteredStories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return stories.filter((s) => {
      if (storyVisFilter !== 'ALL' && s.visibility !== storyVisFilter) return false;
      if (q && !`${s.title} ${s.content ?? ''} ${s.locationName ?? ''} ${s.createdByName}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [stories, searchQuery, storyVisFilter]);

  const storyTotalPages = Math.max(1, Math.ceil(filteredStories.length / STORY_PAGE_SIZE));
  const safeStoryPage = Math.min(storyPage, storyTotalPages - 1);
  const pagedStories = filteredStories.slice(safeStoryPage * STORY_PAGE_SIZE, (safeStoryPage + 1) * STORY_PAGE_SIZE);

  // Timeline grouped by Year -> Month (§7)
  const timelineYears = useMemo(() => {
    const set = new Set<string>();
    allTimelineEntries.forEach((e) => { if (e.year) set.add(e.year); });
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [allTimelineEntries]);

  const groupedTimeline = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = allTimelineEntries.filter((e) => {
      if (timelineYear && e.year !== timelineYear) return false;
      if (timelineKind !== 'ALL' && e.kind !== timelineKind) return false;
      if (timelineMember) {
        const uid = Number(timelineMember);
        if (e.creatorId !== uid && !e.taggedUserIds.includes(uid)) return false;
      }
      if (timelineEvent && String(e.eventId ?? '') !== timelineEvent) return false;
      if (q && !`${e.title} ${e.subtitle} ${e.creatorName}`.toLowerCase().includes(q)) return false;
      return true;
    });
    const byYear = new Map<string, Map<string, TimelineEntry[]>>();
    filtered.forEach((item) => {
      const yMap = byYear.get(item.year) ?? new Map<string, TimelineEntry[]>();
      const mList = yMap.get(item.monthKey) ?? [];
      mList.push(item);
      yMap.set(item.monthKey, mList);
      byYear.set(item.year, yMap);
    });
    return Array.from(byYear.entries()).map(([year, mMap]) => ({
      year,
      months: Array.from(mMap.entries()).sort((a, b) => b[0].localeCompare(a[0])),
    }));
  }, [allTimelineEntries, timelineYear, timelineKind, timelineMember, timelineEvent, searchQuery]);

  const selectedAlbumDetail = selectedAlbumDetailId ? albumMap[selectedAlbumDetailId] ?? null : null;
  const selectedAlbumMedia = useMemo(
    () => (selectedAlbumDetailId ? familyMedia.filter((m) => m.albumId === selectedAlbumDetailId) : []),
    [familyMedia, selectedAlbumDetailId]
  );

  // ==================== HANDLERS ====================

  const toggleId = (list: number[], setList: (v: number[]) => void, id: number) => {
    setList(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  };

  const openCreateAlbum = () => {
    setEditingAlbum(null);
    setAlbumTitle('');
    setAlbumDesc('');
    setAlbumVis('FAMILY');
    setAlbumCoverFile(null);
    setShowAlbumModal(true);
  };

  const openEditAlbum = (alb: AlbumItem) => {
    setEditingAlbum(alb);
    setAlbumTitle(alb.title);
    setAlbumDesc(alb.description ?? '');
    setAlbumVis(alb.visibility);
    setAlbumCoverFile(null);
    setShowAlbumModal(true);
  };

  const handleSaveAlbum = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeFamilyId || !albumTitle.trim()) return;
    setSavingAlbum(true);
    try {
      let saved: AlbumItem;
      if (editingAlbum) {
        saved = await memoryApi.updateAlbum(editingAlbum.id, {
          title: albumTitle.trim(),
          description: albumDesc.trim(),
          visibility: albumVis,
        });
        if (albumCoverFile) {
          saved = await memoryApi.uploadAlbumCover(saved.id, albumCoverFile);
        }
        push('success', t('memories.albumUpdated'));
      } else {
        saved = await memoryApi.createAlbum({
          title: albumTitle.trim(),
          description: albumDesc.trim() || undefined,
          visibility: albumVis,
          familyId: activeFamilyId,
        });
        if (albumCoverFile) {
          saved = await memoryApi.uploadAlbumCover(saved.id, albumCoverFile);
        }
        push('success', t('memories.albumCreated'));
        // §4.3 step 9: navigate directly to new Album Detail
        setTab('ALBUMS');
        setSelectedAlbumDetailId(saved.id);
      }
      setShowAlbumModal(false);
      await load();
    } catch (err) {
      push('error', err instanceof Error ? err.message : t('common.errorGeneric'));
    } finally {
      setSavingAlbum(false);
    }
  };

  const handleQuickAlbumCover = async (albumId: number, file: File | null) => {
    if (!file) return;
    try {
      await memoryApi.uploadAlbumCover(albumId, file);
      push('success', t('memories.albumUpdated'));
      await load();
    } catch (err) {
      push('error', err instanceof Error ? err.message : t('common.errorGeneric'));
    }
  };

  const handleConfirmDeleteAlbum = async () => {
    if (!deletingAlbum) return;
    setDeleteBusy(true);
    try {
      await memoryApi.deleteAlbum(deletingAlbum.id);
      if (selectedAlbumDetailId === deletingAlbum.id) setSelectedAlbumDetailId(null);
      setDeletingAlbum(null);
      push('success', t('memories.albumDeleted'));
      await load();
    } catch (err) {
      push('error', err instanceof Error ? err.message : t('common.errorGeneric'));
    } finally {
      setDeleteBusy(false);
    }
  };

  const openUploadIntoAlbum = (presetAlbumId?: number) => {
    if (albums.length === 0) {
      push('info', t('memories.createAlbumFirstHint'));
      openCreateAlbum();
      return;
    }
    setUploadTargetAlbumId(presetAlbumId ? String(presetAlbumId) : String(albums[0].id));
    setUploadFiles([]);
    setUploadTitle('');
    setUploadCaption('');
    setUploadTakenDate(new Date().toISOString().slice(0, 10));
    setUploadLocation('');
    setUploadEventId('');
    setUploadTagged([]);
    setShowUploadModal(true);
  };

  const handleUploadAlbumFiles = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadTargetAlbumId || uploadFiles.length === 0) return;
    setUploadingFiles(true);
    let okCount = 0;
    let errMsg = '';
    try {
      for (const file of uploadFiles) {
        try {
          await memoryApi.uploadAlbumMedia(Number(uploadTargetAlbumId), file, {
            title: uploadTitle.trim() || undefined,
            caption: uploadCaption.trim() || undefined,
            takenDate: uploadTakenDate || undefined,
            locationName: uploadLocation.trim() || undefined,
            eventId: uploadEventId ? Number(uploadEventId) : undefined,
            taggedUserIds: uploadTagged,
          });
          okCount += 1;
        } catch (err) {
          errMsg = err instanceof Error ? err.message : t('common.errorGeneric');
        }
      }
      if (okCount > 0) {
        push('success', t('memories.uploadedCountOk', { count: okCount }));
        setShowUploadModal(false);
        await load();
      } else if (errMsg) {
        push('error', errMsg);
      }
    } finally {
      setUploadingFiles(false);
    }
  };

  const openEditMediaModal = (m: AlbumMediaItem) => {
    setEditingMedia(m);
    setEditMediaTitle(m.title ?? '');
    setEditMediaCaption(m.caption ?? '');
    setEditMediaDate(m.takenDate ?? '');
    setEditMediaLocation(m.locationName ?? '');
    setEditMediaEventId(m.eventId ? String(m.eventId) : '');
    setEditMediaTagged(m.taggedUserIds ?? []);
  };

  const handleSaveMediaMeta = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMedia) return;
    setSavingMediaMeta(true);
    try {
      const updated = await memoryApi.updateAlbumMedia(editingMedia.albumId, editingMedia.id, {
        title: editMediaTitle.trim(),
        caption: editMediaCaption.trim(),
        takenDate: editMediaDate || null,
        locationName: editMediaLocation.trim(),
        eventId: editMediaEventId ? Number(editMediaEventId) : 0,
        taggedUserIds: editMediaTagged,
      });
      setEditingMedia(null);
      if (viewingMedia?.id === updated.id) setViewingMedia(updated);
      push('success', t('memories.updated'));
      await load();
    } catch (err) {
      push('error', err instanceof Error ? err.message : t('common.errorGeneric'));
    } finally {
      setSavingMediaMeta(false);
    }
  };

  const handleConfirmDeleteMedia = async () => {
    if (!deletingMedia) return;
    setDeleteBusy(true);
    try {
      await memoryApi.deleteAlbumMedia(deletingMedia.albumId, deletingMedia.id);
      if (viewingMedia?.id === deletingMedia.id) setViewingMedia(null);
      setDeletingMedia(null);
      push('success', t('memories.mediaDeleted'));
      await load();
    } catch (err) {
      push('error', err instanceof Error ? err.message : t('common.errorGeneric'));
    } finally {
      setDeleteBusy(false);
    }
  };

  const openCreateStory = () => {
    setEditingStory(null);
    setStoryTitle('');
    setStoryContent('');
    setStoryDate(new Date().toISOString().slice(0, 10));
    setStoryLocation('');
    setStoryAlbumId('');
    setStoryEventId('');
    setStoryTagged([]);
    setStoryVis('FAMILY');
    setStoryFiles([]);
    setShowStoryModal(true);
  };

  const openEditStory = (s: MemoryItem) => {
    setViewingStory(null);
    setEditingStory(s);
    setStoryTitle(s.title);
    setStoryContent(s.content ?? '');
    setStoryDate(s.memoryDate ?? '');
    setStoryLocation(s.locationName ?? '');
    setStoryAlbumId(s.albumId ? String(s.albumId) : '');
    setStoryEventId(s.eventId ? String(s.eventId) : '');
    setStoryTagged(s.taggedUserIds ?? []);
    setStoryVis(s.visibility);
    setStoryFiles([]);
    setShowStoryModal(true);
  };

  const handleSaveStory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeFamilyId || !storyTitle.trim()) return;
    setSavingStory(true);
    try {
      let saved: MemoryItem;
      if (editingStory) {
        saved = await memoryApi.update(editingStory.id, {
          title: storyTitle.trim(),
          content: storyContent.trim(),
          memoryDate: storyDate || null,
          visibility: storyVis,
          albumId: storyAlbumId ? Number(storyAlbumId) : 0,
          eventId: storyEventId ? Number(storyEventId) : 0,
          locationName: storyLocation.trim(),
          taggedUserIds: storyTagged,
        });
        push('success', t('memories.updated'));
      } else {
        saved = await memoryApi.create({
          title: storyTitle.trim(),
          content: storyContent.trim(),
          memoryDate: storyDate || undefined,
          visibility: storyVis,
          familyId: activeFamilyId,
          albumId: storyAlbumId ? Number(storyAlbumId) : null,
          eventId: storyEventId ? Number(storyEventId) : null,
          locationName: storyLocation.trim() || null,
          taggedUserIds: storyTagged,
        });
        for (const f of storyFiles) {
          try {
            await memoryApi.uploadMedia(saved.id, f);
          } catch { /* ignore individual */ }
        }
        push('success', t('memories.created'));
        setViewingStory(saved);
      }
      setShowStoryModal(false);
      await load();
    } catch (err) {
      push('error', err instanceof Error ? err.message : t('common.errorGeneric'));
    } finally {
      setSavingStory(false);
    }
  };

  const handleConfirmDeleteStory = async () => {
    if (!deletingStory) return;
    setDeleteBusy(true);
    try {
      await memoryApi.remove(deletingStory.id);
      if (viewingStory?.id === deletingStory.id) setViewingStory(null);
      setDeletingStory(null);
      push('success', t('memories.deleted'));
      await load();
    } catch (err) {
      push('error', err instanceof Error ? err.message : t('common.errorGeneric'));
    } finally {
      setDeleteBusy(false);
    }
  };

  const openEntryDetail = (entry: TimelineEntry) => {
    if (entry.rawMedia) setViewingMedia(entry.rawMedia);
    else if (entry.rawStory) setViewingStory(entry.rawStory);
  };

  const visibilityBadge = (vis: MemoryVisibility) =>
    vis === 'PRIVATE'
      ? { label: t('memories.visibilityPrivate'), Icon: Lock, cls: 'bg-slate-900/10 text-slate-700 dark:bg-white/10 dark:text-slate-200' }
      : { label: t('memories.visibilityFamily'), Icon: Users, cls: 'bg-teal-500/15 text-teal-800 dark:text-teal-300' };

  const navTabs: Array<{ id: MemoriesTab; label: string; Icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'OVERVIEW', label: t('memories.tabOverview'), Icon: LayoutGrid },
    { id: 'MEDIA', label: t('memories.tabMedia'), Icon: ImageIcon },
    { id: 'ALBUMS', label: t('memories.tabAlbums'), Icon: FolderHeart },
    { id: 'STORIES', label: t('memories.tabStories'), Icon: BookOpen },
    { id: 'TIMELINE', label: t('memories.tabTimeline'), Icon: Clock },
    { id: 'SHARED', label: t('memories.tabShared'), Icon: Share2 },
  ];

  const renderMemberChips = (selected: number[], onChange: (v: number[]) => void) => (
    <div className="flex flex-wrap gap-1.5">
      {members.map((m) => {
        const active = selected.includes(m.userId);
        return (
          <button
            key={m.userId}
            type="button"
            onClick={() => toggleId(selected, onChange, m.userId)}
            className={`inline-flex cursor-pointer items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium transition ${
              active
                ? 'border-teal-600 bg-teal-600 text-white'
                : 'border-slate-900/10 bg-white/80 text-slate-700 hover:bg-white dark:border-white/15 dark:bg-white/10 dark:text-slate-200'
            }`}
          >
            {active && <Check className="h-3 w-3" />}
            <span>{m.fullName}</span>
          </button>
        );
      })}
    </div>
  );

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      {/* Top Search + Quick Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative min-w-[200px] flex-1 sm:max-w-md">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t('memories.searchPlaceholder')}
            className="app-glass-input w-full rounded-2xl py-2 pr-4 pl-10 text-sm dark:text-white"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ActivityLogButton filterPrefixes={['MEMORY']} />
          <button
            type="button"
            onClick={openCreateStory}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-900/10 bg-white/75 px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-white sm:text-sm dark:border-white/12 dark:bg-white/[0.06] dark:text-slate-200 dark:hover:bg-white/12"
          >
            <BookOpen className="h-4 w-4 text-teal-600 dark:text-teal-400" />
            <span>{t('memories.writeStory')}</span>
          </button>
          <button
            type="button"
            onClick={openCreateAlbum}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-teal-800 sm:text-sm dark:bg-teal-600 dark:hover:bg-teal-500"
          >
            <Plus className="h-4 w-4" />
            <span>{t('memories.createAlbum')}</span>
          </button>
        </div>
      </div>

      {/* §2: 6-Tab Sub-Navigation Bar */}
      <nav className="app-glass-card flex items-center gap-1 overflow-x-auto rounded-2xl p-1.5 [scrollbar-width:none]">
        {navTabs.map((item) => {
          const Icon = item.Icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setTab(item.id);
                if (item.id !== 'ALBUMS') setSelectedAlbumDetailId(null);
              }}
              className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                active
                  ? 'bg-teal-700 text-white shadow-sm dark:bg-teal-600'
                  : 'text-slate-600 hover:bg-slate-900/[0.05] hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/[0.08] dark:hover:text-white'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* ==================== TAB 1: OVERVIEW (§3) ==================== */}
      {tab === 'OVERVIEW' && (
        <div className="space-y-6">
          {/* Hero Banner with 4 Stats (Albums, Photos, Videos, Stories) */}
          <section className="relative overflow-hidden rounded-3xl border border-stone-900/10 bg-gradient-to-br from-[#2d3b2d] via-[#4a5743] to-[#6b6a52] p-6 text-white shadow-lg sm:p-8 dark:border-white/12 dark:from-[#16221c] dark:via-[#1e2d26] dark:to-[#2b342b]">
            <div aria-hidden="true" className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-amber-200/20 blur-3xl" />
            <div className="relative z-10 grid items-center gap-6 md:grid-cols-12">
              <div className="space-y-4 md:col-span-7">
                <div>
                  <h1 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
                    {t('memories.title')}
                  </h1>
                  <p className="mt-1.5 max-w-md text-sm text-stone-200/90">
                    {activeFamily
                      ? t('memories.heroSubtitleFamily', { family: activeFamily.name })
                      : t('memories.subtitle')}
                  </p>
                </div>

                {/* 4 Stats (§3.2 B) */}
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {[
                    { icon: FolderHeart, count: stats.albumsCount, label: t('memories.statAlbums'), color: 'text-sky-200' },
                    { icon: ImageIcon, count: stats.photoCount, label: t('memories.statPhotos'), color: 'text-amber-200' },
                    { icon: Film, count: stats.videoCount, label: t('memories.statVideos'), color: 'text-rose-200' },
                    { icon: BookOpen, count: stats.storiesCount, label: t('memories.statStories'), color: 'text-emerald-200' },
                  ].map((st) => {
                    const SIcon = st.icon;
                    return (
                      <div key={st.label} className="flex items-center gap-2 rounded-2xl border border-white/20 bg-white/12 px-3 py-2.5 backdrop-blur-md">
                        <SIcon className={`h-4 w-4 shrink-0 ${st.color}`} />
                        <div className="min-w-0">
                          <p className="text-base font-bold leading-none tabular-nums">{st.count}</p>
                          <p className="mt-0.5 truncate text-[11px] text-stone-200/85">{st.label}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="hidden justify-end md:col-span-5 md:flex">
                <div className="w-56 rotate-2 rounded-2xl bg-white/95 p-2.5 pb-6 shadow-2xl transition duration-300 hover:rotate-0">
                  <div className="aspect-[4/3] overflow-hidden rounded-xl bg-stone-200">
                    <img src={heroPolaroidUrl} alt={t('memories.title')} className="h-full w-full object-cover" />
                  </div>
                  <p className="mt-2 text-center text-xs font-medium text-stone-600">
                    {activeFamily?.name || t('brand.name')}
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* §14 Empty onboarding state when no albums & no stories yet */}
          {!loading && albums.length === 0 && stories.length === 0 ? (
            <section className="app-glass-card rounded-3xl p-10 text-center">
              <FolderHeart className="mx-auto h-12 w-12 text-teal-600/70 dark:text-teal-400/70" />
              <h2 className="mt-3 text-lg font-bold text-slate-900 dark:text-white">
                {t('memories.emptyOnboardingTitle')}
              </h2>
              <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-600 dark:text-slate-400">
                {t('memories.emptyOnboardingDesc')}
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2.5">
                <button
                  type="button"
                  onClick={openCreateAlbum}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800"
                >
                  <Plus className="h-4 w-4" />
                  {t('memories.createAlbum')}
                </button>
                <button
                  type="button"
                  onClick={openCreateStory}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-900/10 bg-white/80 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-white dark:border-white/15 dark:bg-white/10 dark:text-slate-200"
                >
                  <BookOpen className="h-4 w-4" />
                  {t('memories.writeStory')}
                </button>
              </div>
            </section>
          ) : (
            <>
              {/* Recent Memories (§3.2 C) */}
              {recentEntries.length > 0 && (
                <section className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-bold text-slate-900 dark:text-white">
                      {t('memories.recentTitle')}
                    </h2>
                    <button
                      type="button"
                      onClick={() => setTab('TIMELINE')}
                      className="cursor-pointer text-xs font-semibold text-teal-700 hover:underline dark:text-teal-300"
                    >
                      {t('memories.viewAll')} →
                    </button>
                  </div>
                  <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
                    {recentEntries.map((entry) => (
                      <button
                        key={entry.key}
                        type="button"
                        onClick={() => openEntryDetail(entry)}
                        className="group relative aspect-[4/3] cursor-pointer overflow-hidden rounded-2xl border border-slate-900/10 bg-slate-900 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg dark:border-white/12"
                      >
                        {entry.isVideo ? (
                          <video src={entry.thumbUrl} muted className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                        ) : (
                          <img src={entry.thumbUrl} loading="lazy" alt={entry.title} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                        <span className="absolute top-2.5 right-2.5 rounded-full bg-black/55 px-2 py-0.5 text-[10px] font-semibold text-white backdrop-blur-md">
                          {entry.kind === 'VIDEO' ? t('memories.typeVideo') : entry.kind === 'IMAGE' ? t('memories.typePhoto') : t('memories.typeStory')}
                        </span>
                        <div className="absolute inset-x-3 bottom-3">
                          <p className="truncate text-sm font-semibold text-white">{entry.title}</p>
                          <p className="mt-0.5 truncate text-[11px] text-white/80">
                            {entry.creatorName} · {formatDate(entry.dateIso)}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                </section>
              )}

              {/* 2-Column: Timeline Preview + Featured Albums */}
              <div className="grid gap-6 lg:grid-cols-12">
                <section className="app-glass-card rounded-3xl p-5 sm:p-6 lg:col-span-5">
                  <div className="mb-4 flex items-center justify-between">
                    <h2 className="text-base font-bold text-slate-900 dark:text-white">
                      {t('memories.timelineTitle')}
                    </h2>
                    <button
                      type="button"
                      onClick={() => setTab('TIMELINE')}
                      className="cursor-pointer text-xs font-semibold text-teal-700 hover:underline dark:text-teal-300"
                    >
                      {t('memories.viewAll')} →
                    </button>
                  </div>
                  <div className="relative space-y-3 pl-5 before:absolute before:top-3 before:bottom-3 before:left-1.5 before:w-px before:bg-slate-900/12 dark:before:bg-white/12">
                    {allTimelineEntries.slice(0, 5).map((entry) => (
                      <button
                        key={entry.key}
                        type="button"
                        onClick={() => openEntryDetail(entry)}
                        className="relative flex w-full cursor-pointer items-center gap-3 rounded-2xl border border-slate-900/[0.06] bg-white/60 p-2.5 text-left transition hover:bg-white dark:border-white/[0.08] dark:bg-white/[0.04] dark:hover:bg-white/[0.08]"
                      >
                        <span className="absolute top-5 -left-[18px] h-2.5 w-2.5 rounded-full border-2 border-teal-600 bg-white dark:border-teal-400 dark:bg-slate-900" />
                        <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-slate-200 dark:bg-slate-800">
                          {entry.isVideo ? (
                            <video src={entry.thumbUrl} muted className="h-full w-full object-cover" />
                          ) : (
                            <img src={entry.thumbUrl} loading="lazy" alt={entry.title} className="h-full w-full object-cover" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-[11px] font-bold tabular-nums text-teal-700 dark:text-teal-300">{entry.year}</p>
                          <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">{entry.title}</p>
                          <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">{formatDate(entry.dateIso)}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                </section>

                <section className="app-glass-card rounded-3xl p-5 sm:p-6 lg:col-span-7">
                  <div className="mb-4 flex items-center justify-between">
                    <h2 className="text-base font-bold text-slate-900 dark:text-white">
                      {t('memories.featuredAlbums')}
                    </h2>
                    <button
                      type="button"
                      onClick={() => setTab('ALBUMS')}
                      className="cursor-pointer text-xs font-semibold text-teal-700 hover:underline dark:text-teal-300"
                    >
                      {t('memories.viewAll')} →
                    </button>
                  </div>
                  {albums.length === 0 ? (
                    <div className="py-10 text-center">
                      <p className="text-xs text-slate-500 dark:text-slate-400">{t('memories.emptyAlbums')}</p>
                      <button
                        type="button"
                        onClick={openCreateAlbum}
                        className="mt-3 inline-flex cursor-pointer items-center gap-1 rounded-xl bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-800"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        {t('memories.createAlbum')}
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                      {albums.slice(0, 3).map((alb, idx) => (
                        <button
                          key={alb.id}
                          type="button"
                          onClick={() => {
                            setTab('ALBUMS');
                            setSelectedAlbumDetailId(alb.id);
                          }}
                          className="group relative aspect-[3/4] cursor-pointer overflow-hidden rounded-2xl border border-slate-900/10 text-left transition hover:-translate-y-0.5 dark:border-white/12"
                        >
                          <img
                            src={alb.coverUrl || FALLBACK_COVERS[(alb.id + idx) % FALLBACK_COVERS.length]}
                            loading="lazy"
                            alt={alb.title}
                            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                          <div className="absolute inset-x-3 bottom-3">
                            <p className="truncate text-sm font-semibold text-white">{alb.title}</p>
                            <p className="text-[11px] text-white/80">
                              {t('memories.albumMediaSummary', { photos: alb.photoCount, videos: alb.videoCount })}
                            </p>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </section>
              </div>

              {/* Bottom 3-Column Discovery: By Member | By Event | Shared With Me */}
              <div className="grid gap-4 md:grid-cols-3">
                <section className="app-glass-card rounded-3xl p-5">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">{t('memories.byMember')}</h3>
                  <div className="mt-3 flex flex-wrap gap-3">
                    {members.slice(0, 6).map((m) => (
                      <button
                        key={m.userId}
                        type="button"
                        onClick={() => {
                          setTimelineMember(String(m.userId));
                          setTab('TIMELINE');
                        }}
                        className="flex w-12 cursor-pointer flex-col items-center gap-1 text-center"
                      >
                        <span className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full border-2 border-white/80 bg-teal-600/15 text-xs font-bold text-teal-800 dark:border-slate-700 dark:text-teal-200">
                          {m.avatarUrl ? (
                            <img src={m.avatarUrl} alt={m.fullName} className="h-full w-full object-cover" />
                          ) : (
                            m.fullName.charAt(0).toUpperCase()
                          )}
                        </span>
                        <span className="w-full truncate text-[11px] font-medium text-slate-600 dark:text-slate-300">
                          {m.fullName.split(' ').slice(-1)[0]}
                        </span>
                      </button>
                    ))}
                  </div>
                </section>

                <section className="app-glass-card rounded-3xl p-5">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">{t('memories.byEvent')}</h3>
                  {events.length === 0 ? (
                    <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">{t('memories.noEventsLinked')}</p>
                  ) : (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {events.slice(0, 5).map((ev) => (
                        <button
                          key={ev.id}
                          type="button"
                          onClick={() => {
                            setTimelineEvent(String(ev.id));
                            setTab('TIMELINE');
                          }}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-900/10 bg-white/75 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-white dark:border-white/12 dark:bg-white/[0.06] dark:text-slate-200"
                        >
                          <Calendar className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
                          <span className="max-w-[140px] truncate">{ev.title}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </section>

                <section className="app-glass-card rounded-3xl p-5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">{t('memories.tabShared')}</h3>
                    <button
                      type="button"
                      onClick={() => setTab('SHARED')}
                      className="cursor-pointer text-xs font-semibold text-teal-700 hover:underline dark:text-teal-300"
                    >
                      {t('memories.viewAll')} →
                    </button>
                  </div>
                  {sharedEntries.length === 0 ? (
                    <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">{t('memories.noSharedYet')}</p>
                  ) : (
                    <div className="mt-3 space-y-2">
                      {sharedEntries.slice(0, 2).map((entry) => (
                        <button
                          key={entry.key}
                          type="button"
                          onClick={() => openEntryDetail(entry)}
                          className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl p-1.5 text-left transition hover:bg-slate-900/[0.04] dark:hover:bg-white/[0.06]"
                        >
                          <img src={entry.thumbUrl} loading="lazy" alt={entry.title} className="h-10 w-12 shrink-0 rounded-lg object-cover" />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">{entry.title}</p>
                            <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                              {t('memories.sharedBy', { name: entry.creatorName })}
                            </p>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </section>
              </div>
            </>
          )}
        </div>
      )}

      {/* ==================== TAB 2: MEDIA GALLERY (§5.2) ==================== */}
      {tab === 'MEDIA' && (
        <section className="app-glass-card space-y-4 rounded-3xl p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">{t('memories.tabMedia')}</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t('memories.mediaGalleryHint')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => openUploadIntoAlbum()}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-800"
            >
              <Upload className="h-3.5 w-3.5" />
              {t('memories.addPhotosVideos')}
            </button>
          </div>

          {/* Filters */}
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            <GlassSelect
              value={mediaTypeFilter}
              onChange={(v) => setMediaTypeFilter(v as 'ALL' | 'IMAGE' | 'VIDEO')}
              size="sm"
              options={[
                { value: 'ALL', label: t('memories.filterAll') },
                { value: 'IMAGE', label: t('memories.statPhotos') },
                { value: 'VIDEO', label: t('memories.statVideos') },
              ]}
            />
            <GlassSelect
              value={mediaAlbumFilter}
              onChange={setMediaAlbumFilter}
              size="sm"
              options={[
                { value: '', label: t('memories.allAlbums') },
                ...albums.map((a) => ({ value: String(a.id), label: a.title })),
              ]}
            />
            <GlassSelect
              value={mediaMemberFilter}
              onChange={setMediaMemberFilter}
              size="sm"
              options={[
                { value: '', label: t('memories.allMembers') },
                ...members.map((m) => ({ value: String(m.userId), label: m.fullName })),
              ]}
            />
            <GlassSelect
              value={mediaEventFilter}
              onChange={setMediaEventFilter}
              size="sm"
              options={[
                { value: '', label: t('memories.allEvents') },
                ...events.map((e) => ({ value: String(e.id), label: e.title })),
              ]}
            />
          </div>

          {loading ? (
            <p className="py-12 text-center text-sm text-slate-500">{t('common.loading')}</p>
          ) : filteredMedia.length === 0 ? (
            <div className="py-12 text-center">
              <ImageIcon className="mx-auto h-10 w-10 text-slate-400" />
              <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">{t('memories.noMediaYet')}</p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {pagedMedia.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setViewingMedia(m)}
                    className="group relative aspect-square cursor-pointer overflow-hidden rounded-2xl border border-slate-900/10 bg-slate-900 text-left dark:border-white/12"
                  >
                    {m.mediaType === 'VIDEO' ? (
                      <video src={m.signedUrl} muted className="h-full w-full object-cover transition duration-300 group-hover:scale-105" />
                    ) : (
                      <img src={m.signedUrl} loading="lazy" alt={m.title || m.originalName} className="h-full w-full object-cover transition duration-300 group-hover:scale-105" />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent opacity-90" />
                    {m.mediaType === 'VIDEO' && (
                      <span className="absolute top-2 right-2 rounded-full bg-black/60 p-1.5 text-white">
                        <Video className="h-3.5 w-3.5" />
                      </span>
                    )}
                    <div className="absolute inset-x-2.5 bottom-2.5">
                      <p className="truncate text-xs font-semibold text-white">{m.title || m.albumTitle}</p>
                      <p className="truncate text-[10px] text-white/80">
                        {formatDate(m.takenDate || m.createdAt)} · {m.uploadedByName}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
              <PaginationBar page={safeMediaPage} totalPages={mediaTotalPages} totalItems={filteredMedia.length} onPageChange={setMediaPage} />
            </>
          )}
        </section>
      )}

      {/* ==================== TAB 3: ALBUMS LIST & DETAIL (§4) ==================== */}
      {tab === 'ALBUMS' && (
        selectedAlbumDetail ? (
          <section className="app-glass-card space-y-5 rounded-3xl p-5 sm:p-6">
            <button
              type="button"
              onClick={() => setSelectedAlbumDetailId(null)}
              className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-teal-700 dark:text-slate-300 dark:hover:text-teal-300"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {t('memories.backToAlbums')}
            </button>

            <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex items-start gap-4">
                <div className="h-24 w-24 shrink-0 overflow-hidden rounded-2xl border border-slate-900/10 bg-slate-200 dark:border-white/12 dark:bg-slate-800">
                  <img
                    src={selectedAlbumDetail.coverUrl || FALLBACK_COVERS[selectedAlbumDetail.id % FALLBACK_COVERS.length]}
                    alt={selectedAlbumDetail.title}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-xl font-bold text-slate-900 dark:text-white">{selectedAlbumDetail.title}</h2>
                    {(() => {
                      const b = visibilityBadge(selectedAlbumDetail.visibility);
                      const BIcon = b.Icon;
                      return (
                        <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${b.cls}`}>
                          <BIcon className="h-3 w-3" />
                          {b.label}
                        </span>
                      );
                    })()}
                  </div>
                  {selectedAlbumDetail.description && (
                    <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{selectedAlbumDetail.description}</p>
                  )}
                  <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                    {selectedAlbumDetail.createdByName} · {formatDate(selectedAlbumDetail.createdAt)} ·{' '}
                    {t('memories.albumMediaSummary', {
                      photos: selectedAlbumDetail.photoCount,
                      videos: selectedAlbumDetail.videoCount,
                    })}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => openUploadIntoAlbum(selectedAlbumDetail.id)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-800"
                >
                  <Upload className="h-3.5 w-3.5" />
                  {t('memories.addPhotosVideos')}
                </button>
                {selectedAlbumDetail.canEdit && (
                  <>
                    <input
                      ref={coverInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        void handleQuickAlbumCover(selectedAlbumDetail.id, e.target.files?.[0] ?? null);
                        e.target.value = '';
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => coverInputRef.current?.click()}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-900/10 bg-white/75 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-white dark:border-white/12 dark:bg-white/[0.06] dark:text-slate-200"
                    >
                      <ImagePlus className="h-3.5 w-3.5" />
                      {t('memories.changeCover')}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditAlbum(selectedAlbumDetail)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-slate-900/10 bg-white/75 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-white dark:border-white/12 dark:bg-white/[0.06] dark:text-slate-200"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      {t('common.edit')}
                    </button>
                  </>
                )}
                {selectedAlbumDetail.canDelete && (
                  <button
                    type="button"
                    onClick={() => setDeletingAlbum(selectedAlbumDetail)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-rose-500/25 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-500/20 dark:text-rose-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    {t('common.delete')}
                  </button>
                )}
              </div>
            </div>

            {selectedAlbumMedia.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-900/15 py-12 text-center dark:border-white/15">
                <ImagePlus className="mx-auto h-10 w-10 text-slate-400" />
                <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{t('memories.albumEmptyMedia')}</p>
                <button
                  type="button"
                  onClick={() => openUploadIntoAlbum(selectedAlbumDetail.id)}
                  className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-800"
                >
                  <Upload className="h-3.5 w-3.5" />
                  {t('memories.addPhotosVideos')}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {selectedAlbumMedia.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setViewingMedia(m)}
                    className="group relative aspect-square cursor-pointer overflow-hidden rounded-2xl border border-slate-900/10 bg-slate-900 text-left dark:border-white/12"
                  >
                    {m.mediaType === 'VIDEO' ? (
                      <video src={m.signedUrl} muted className="h-full w-full object-cover" />
                    ) : (
                      <img src={m.signedUrl} loading="lazy" alt={m.title || m.originalName} className="h-full w-full object-cover transition duration-300 group-hover:scale-105" />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                    <div className="absolute inset-x-2.5 bottom-2.5">
                      <p className="truncate text-xs font-semibold text-white">{m.title || m.originalName}</p>
                      <p className="text-[10px] text-white/80">{formatDate(m.takenDate || m.createdAt)}</p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>
        ) : (
          <section className="app-glass-card space-y-4 rounded-3xl p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">{t('memories.tabAlbums')}</h2>
              <div className="flex flex-wrap items-center gap-2">
                <GlassSelect
                  value={albumScopeFilter}
                  onChange={(v) => setAlbumScopeFilter(v as typeof albumScopeFilter)}
                  size="sm"
                  className="w-40"
                  options={[
                    { value: 'ALL', label: t('memories.filterAll') },
                    { value: 'MINE', label: t('memories.myAlbums') },
                    { value: 'FAMILY', label: t('memories.visibilityFamily') },
                    { value: 'PRIVATE', label: t('memories.visibilityPrivate') },
                  ]}
                />
                <GlassSelect
                  value={albumSort}
                  onChange={(v) => setAlbumSort(v as typeof albumSort)}
                  size="sm"
                  align="right"
                  className="w-36"
                  options={[
                    { value: 'NEWEST', label: t('memories.sortNewest') },
                    { value: 'OLDEST', label: t('memories.sortOldest') },
                    { value: 'MOST_MEDIA', label: t('memories.sortMostMedia') },
                  ]}
                />
              </div>
            </div>

            {filteredAlbums.length === 0 ? (
              <div className="py-12 text-center">
                <FolderHeart className="mx-auto h-10 w-10 text-slate-400" />
                <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">{t('memories.emptyAlbums')}</p>
              </div>
            ) : (
              <>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {pagedAlbums.map((alb, idx) => {
                    const b = visibilityBadge(alb.visibility);
                    const BIcon = b.Icon;
                    return (
                      <div
                        key={alb.id}
                        className="group overflow-hidden rounded-2xl border border-slate-900/[0.08] bg-white/65 transition hover:shadow-md dark:border-white/[0.08] dark:bg-white/[0.04]"
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedAlbumDetailId(alb.id)}
                          className="relative block aspect-[16/10] w-full cursor-pointer overflow-hidden bg-slate-200 dark:bg-slate-800"
                        >
                          <img
                            src={alb.coverUrl || FALLBACK_COVERS[(alb.id + idx) % FALLBACK_COVERS.length]}
                            loading="lazy"
                            alt={alb.title}
                            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                          />
                          <span className={`absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold backdrop-blur-md ${b.cls}`}>
                            <BIcon className="h-2.5 w-2.5" />
                            {b.label}
                          </span>
                        </button>
                        <div className="p-4">
                          <div className="flex items-start justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => setSelectedAlbumDetailId(alb.id)}
                              className="min-w-0 flex-1 cursor-pointer text-left"
                            >
                              <h3 className="truncate text-sm font-bold text-slate-900 hover:text-teal-700 dark:text-white dark:hover:text-teal-300">
                                {alb.title}
                              </h3>
                              {alb.description && (
                                <p className="mt-0.5 line-clamp-1 text-xs text-slate-500 dark:text-slate-400">{alb.description}</p>
                              )}
                            </button>
                            {alb.canEdit && (
                              <div className="flex shrink-0 items-center gap-1">
                                <button type="button" onClick={() => openEditAlbum(alb)} className="cursor-pointer rounded-lg p-1 text-slate-400 hover:text-teal-700">
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>
                                <button type="button" onClick={() => setDeletingAlbum(alb)} className="cursor-pointer rounded-lg p-1 text-slate-400 hover:text-rose-600">
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            )}
                          </div>
                          <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
                            {alb.createdByName} · {t('memories.albumMediaSummary', { photos: alb.photoCount, videos: alb.videoCount })}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
                <PaginationBar page={safeAlbumPage} totalPages={albumTotalPages} totalItems={filteredAlbums.length} onPageChange={setAlbumPage} />
              </>
            )}
          </section>
        )
      )}

      {/* ==================== TAB 4: STORIES (§6) ==================== */}
      {tab === 'STORIES' && (
        <section className="app-glass-card space-y-4 rounded-3xl p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">{t('memories.tabStories')}</h2>
            <div className="flex items-center gap-2">
              <GlassSelect
                value={storyVisFilter}
                onChange={(v) => setStoryVisFilter(v as 'ALL' | MemoryVisibility)}
                size="sm"
                align="right"
                className="w-36"
                options={[
                  { value: 'ALL', label: t('memories.filterAll') },
                  { value: 'FAMILY', label: t('memories.visibilityFamily') },
                  { value: 'PRIVATE', label: t('memories.visibilityPrivate') },
                ]}
              />
              <button
                type="button"
                onClick={openCreateStory}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-800"
              >
                <Plus className="h-3.5 w-3.5" />
                {t('memories.writeStory')}
              </button>
            </div>
          </div>

          {filteredStories.length === 0 ? (
            <div className="py-12 text-center">
              <BookHeart className="mx-auto h-10 w-10 text-slate-400" />
              <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">{t('memories.empty')}</p>
            </div>
          ) : (
            <>
              <div className="grid gap-4 md:grid-cols-2">
                {pagedStories.map((s, idx) => {
                  const b = visibilityBadge(s.visibility);
                  const BIcon = b.Icon;
                  const thumb = (storyMediaMap[s.id] ?? []).find((x) => x.mediaType === 'IMAGE')?.signedUrl
                    || (s.albumId ? albumMap[s.albumId]?.coverUrl : null)
                    || FALLBACK_COVERS[(s.id + idx) % FALLBACK_COVERS.length];
                  return (
                    <div
                      key={s.id}
                      className="flex gap-3.5 rounded-2xl border border-slate-900/[0.06] bg-white/60 p-4 transition hover:bg-white dark:border-white/[0.08] dark:bg-white/[0.04] dark:hover:bg-white/[0.07]"
                    >
                      <button
                        type="button"
                        onClick={() => setViewingStory(s)}
                        className="h-24 w-24 shrink-0 cursor-pointer overflow-hidden rounded-xl bg-slate-200 dark:bg-slate-800"
                      >
                        <img src={thumb} loading="lazy" alt={s.title} className="h-full w-full object-cover" />
                      </button>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${b.cls}`}>
                            <BIcon className="h-2.5 w-2.5" />
                            {b.label}
                          </span>
                          <div className="flex items-center gap-1">
                            {s.canEdit && (
                              <button type="button" onClick={() => openEditStory(s)} className="cursor-pointer rounded-lg p-1 text-slate-400 hover:text-teal-700">
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                            )}
                            {s.canDelete && (
                              <button type="button" onClick={() => setDeletingStory(s)} className="cursor-pointer rounded-lg p-1 text-slate-400 hover:text-rose-600">
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setViewingStory(s)}
                          className="mt-1 block w-full cursor-pointer truncate text-left text-sm font-bold text-slate-900 hover:text-teal-700 dark:text-white dark:hover:text-teal-300"
                        >
                          {s.title}
                        </button>
                        {s.content && (
                          <p className="mt-1 line-clamp-2 text-xs text-slate-600 dark:text-slate-300">{s.content}</p>
                        )}
                        <p className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                          <span>{s.createdByName}</span>
                          <span>· {formatDate(s.memoryDate || s.createdAt)}</span>
                          {s.locationName && (
                            <span className="inline-flex items-center gap-0.5">
                              <MapPin className="h-3 w-3" /> {s.locationName}
                            </span>
                          )}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
              <PaginationBar page={safeStoryPage} totalPages={storyTotalPages} totalItems={filteredStories.length} onPageChange={setStoryPage} />
            </>
          )}
        </section>
      )}

      {/* ==================== TAB 5: TIMELINE (§7) ==================== */}
      {tab === 'TIMELINE' && (
        <section className="app-glass-card space-y-5 rounded-3xl p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">{t('memories.timelineTitle')}</h2>
            <div className="grid w-full gap-2 sm:w-auto sm:grid-cols-4">
              <GlassSelect
                value={timelineYear}
                onChange={setTimelineYear}
                size="sm"
                options={[
                  { value: '', label: t('memories.allYears') },
                  ...timelineYears.map((y) => ({ value: y, label: y })),
                ]}
              />
              <GlassSelect
                value={timelineKind}
                onChange={(v) => setTimelineKind(v as typeof timelineKind)}
                size="sm"
                options={[
                  { value: 'ALL', label: t('memories.filterAll') },
                  { value: 'IMAGE', label: t('memories.statPhotos') },
                  { value: 'VIDEO', label: t('memories.statVideos') },
                  { value: 'STORY', label: t('memories.statStories') },
                ]}
              />
              <GlassSelect
                value={timelineMember}
                onChange={setTimelineMember}
                size="sm"
                options={[
                  { value: '', label: t('memories.allMembers') },
                  ...members.map((m) => ({ value: String(m.userId), label: m.fullName })),
                ]}
              />
              <GlassSelect
                value={timelineEvent}
                onChange={setTimelineEvent}
                size="sm"
                options={[
                  { value: '', label: t('memories.allEvents') },
                  ...events.map((e) => ({ value: String(e.id), label: e.title })),
                ]}
              />
            </div>
          </div>

          {groupedTimeline.length === 0 ? (
            <p className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">{t('memories.empty')}</p>
          ) : (
            <div className="space-y-6">
              {groupedTimeline.map(({ year, months }) => (
                <div key={year} className="space-y-3">
                  <h3 className="inline-flex rounded-full bg-teal-700/12 px-3.5 py-1 text-sm font-bold text-teal-800 dark:bg-teal-400/15 dark:text-teal-200">
                    {year}
                  </h3>
                  {months.map(([monthKey, items]) => (
                    <div key={monthKey} className="space-y-2.5 pl-4 border-l-2 border-teal-600/25">
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        {monthKey}
                      </p>
                      <div className="grid gap-3 sm:grid-cols-2">
                        {items.map((entry) => (
                          <button
                            key={entry.key}
                            type="button"
                            onClick={() => openEntryDetail(entry)}
                            className="flex cursor-pointer items-center gap-3 rounded-2xl border border-slate-900/[0.06] bg-white/65 p-3 text-left transition hover:bg-white dark:border-white/[0.08] dark:bg-white/[0.04] dark:hover:bg-white/[0.08]"
                          >
                            <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-slate-200 dark:bg-slate-800">
                              {entry.isVideo ? (
                                <video src={entry.thumbUrl} muted className="h-full w-full object-cover" />
                              ) : (
                                <img src={entry.thumbUrl} loading="lazy" alt={entry.title} className="h-full w-full object-cover" />
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">{entry.title}</p>
                              <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                                {formatDate(entry.dateIso)} · {entry.creatorName}
                              </p>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* ==================== TAB 6: SHARED WITH ME (§10) ==================== */}
      {tab === 'SHARED' && (
        <section className="app-glass-card space-y-4 rounded-3xl p-5 sm:p-6">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">{t('memories.tabShared')}</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">{t('memories.sharedSubtitle')}</p>
          </div>
          {sharedEntries.length === 0 ? (
            <p className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">{t('memories.noSharedYet')}</p>
          ) : (
            <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
              {sharedEntries.map((entry) => (
                <button
                  key={entry.key}
                  type="button"
                  onClick={() => openEntryDetail(entry)}
                  className="flex cursor-pointer items-center gap-3 rounded-2xl border border-slate-900/[0.06] bg-white/65 p-3 text-left transition hover:bg-white dark:border-white/[0.08] dark:bg-white/[0.04] dark:hover:bg-white/[0.08]"
                >
                  <img src={entry.thumbUrl} loading="lazy" alt={entry.title} className="h-16 w-16 shrink-0 rounded-xl object-cover" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">{entry.title}</p>
                    <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                      {t('memories.sharedBy', { name: entry.creatorName })}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-400">{formatDate(entry.dateIso)}</p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>
      )}

      {/* ==================== MODALS ==================== */}

      {/* Media Detail Modal (§5.4) */}
      {viewingMedia && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-sm" onClick={() => setViewingMedia(null)}>
          <div className="app-glass-popover max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  {viewingMedia.title || viewingMedia.originalName}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {viewingMedia.albumTitle} · {viewingMedia.uploadedByName} · {formatDate(viewingMedia.takenDate || viewingMedia.createdAt)}
                </p>
              </div>
              <button type="button" onClick={() => setViewingMedia(null)} className="cursor-pointer rounded-xl p-1 text-slate-400 hover:bg-slate-900/5">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 overflow-hidden rounded-2xl bg-black/90">
              {viewingMedia.mediaType === 'VIDEO' ? (
                <video src={viewingMedia.signedUrl} controls className="max-h-[55vh] w-full object-contain" />
              ) : (
                <button type="button" onClick={() => setLightboxUrl(viewingMedia.signedUrl)} className="block w-full cursor-zoom-in">
                  <img src={viewingMedia.signedUrl} alt={viewingMedia.title || viewingMedia.originalName} className="max-h-[55vh] w-full object-contain" />
                </button>
              )}
            </div>

            {viewingMedia.caption && (
              <p className="mt-3 text-sm text-slate-700 dark:text-slate-200">{viewingMedia.caption}</p>
            )}

            <div className="mt-3 flex flex-wrap gap-2 text-xs text-slate-600 dark:text-slate-300">
              {viewingMedia.locationName && (
                <span className="inline-flex items-center gap-1 rounded-full bg-slate-900/[0.06] px-2.5 py-1 dark:bg-white/10">
                  <MapPin className="h-3.5 w-3.5 text-teal-600" /> {viewingMedia.locationName}
                </span>
              )}
              {viewingMedia.eventId && eventTitleMap[viewingMedia.eventId] && (
                <span className="inline-flex items-center gap-1 rounded-full bg-slate-900/[0.06] px-2.5 py-1 dark:bg-white/10">
                  <Calendar className="h-3.5 w-3.5 text-indigo-600" /> {eventTitleMap[viewingMedia.eventId]}
                </span>
              )}
              {(viewingMedia.taggedUserIds ?? []).map((uid) => (
                <span key={uid} className="inline-flex items-center gap-1 rounded-full bg-teal-500/12 px-2.5 py-1 text-teal-800 dark:text-teal-200">
                  <Users className="h-3 w-3" /> {memberNameMap[uid] || `#${uid}`}
                </span>
              ))}
            </div>

            {(viewingMedia.canEdit || viewingMedia.canDelete) && (
              <div className="mt-5 flex justify-end gap-2 border-t border-slate-900/[0.08] pt-4 dark:border-white/[0.08]">
                {viewingMedia.canEdit && (
                  <button
                    type="button"
                    onClick={() => openEditMediaModal(viewingMedia)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-900/10 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-900/5 dark:border-white/12 dark:text-slate-200"
                  >
                    <Pencil className="h-3.5 w-3.5" /> {t('common.edit')}
                  </button>
                )}
                {viewingMedia.canDelete && (
                  <button
                    type="button"
                    onClick={() => setDeletingMedia(viewingMedia)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-700"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> {t('common.delete')}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Edit Media Metadata Modal */}
      {editingMedia && (
        <div className="fixed inset-0 z-[55] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm" onClick={() => setEditingMedia(null)}>
          <div className="app-glass-popover max-h-[88vh] w-full max-w-md overflow-y-auto rounded-3xl p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">{t('memories.editMediaInfo')}</h2>
              <button type="button" onClick={() => setEditingMedia(null)} className="cursor-pointer rounded-xl p-1 text-slate-400">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSaveMediaMeta} className="mt-4 space-y-3">
              <input value={editMediaTitle} onChange={(e) => setEditMediaTitle(e.target.value)} placeholder={t('memories.titleLabel')} className="app-glass-input w-full rounded-xl px-3.5 py-2 text-sm dark:text-white" />
              <textarea rows={2} value={editMediaCaption} onChange={(e) => setEditMediaCaption(e.target.value)} placeholder={t('memories.captionLabel')} className="app-glass-input w-full rounded-xl px-3.5 py-2 text-sm dark:text-white" />
              <div className="grid gap-2.5 sm:grid-cols-2">
                <input type="date" value={editMediaDate} onChange={(e) => setEditMediaDate(e.target.value)} className="app-glass-input w-full rounded-xl px-3 py-2 text-sm dark:text-white" />
                <input value={editMediaLocation} onChange={(e) => setEditMediaLocation(e.target.value)} placeholder={t('memories.locationLabel')} className="app-glass-input w-full rounded-xl px-3 py-2 text-sm dark:text-white" />
              </div>
              {events.length > 0 && (
                <GlassSelect
                  value={editMediaEventId}
                  onChange={setEditMediaEventId}
                  options={[{ value: '', label: t('memories.noEvent') }, ...events.map((e) => ({ value: String(e.id), label: e.title }))]}
                />
              )}
              <div>
                <p className="mb-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">{t('memories.tagMembers')}</p>
                {renderMemberChips(editMediaTagged, setEditMediaTagged)}
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setEditingMedia(null)} className="cursor-pointer rounded-xl border border-slate-900/10 px-4 py-2 text-xs font-semibold text-slate-600 dark:border-white/12 dark:text-slate-300">{t('common.cancel')}</button>
                <button type="submit" disabled={savingMediaMeta} className="cursor-pointer rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50">{t('common.save')}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Upload Photos/Videos into Album Modal (§5.3) */}
      {showUploadModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-sm" onClick={() => setShowUploadModal(false)}>
          <div className="app-glass-popover max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">{t('memories.addPhotosVideos')}</h2>
              <button type="button" onClick={() => setShowUploadModal(false)} className="cursor-pointer rounded-xl p-1 text-slate-400">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleUploadAlbumFiles} className="mt-4 space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">{t('memories.selectAlbumRequired')}</label>
                <GlassSelect
                  value={uploadTargetAlbumId}
                  onChange={setUploadTargetAlbumId}
                  options={albums.map((a) => ({ value: String(a.id), label: a.title }))}
                />
              </div>
              <label className="flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl border border-dashed border-teal-600/35 bg-teal-500/[0.05] px-4 py-5 text-xs font-semibold text-teal-800 transition hover:bg-teal-500/10 dark:text-teal-200">
                <Upload className="h-5 w-5" />
                <span>{uploadFiles.length > 0 ? t('memories.filesSelected', { count: uploadFiles.length }) : t('memories.pickPhotosOrVideos')}</span>
                <input type="file" accept="image/*,video/*" multiple className="hidden" onChange={(e) => setUploadFiles(Array.from(e.target.files ?? []))} />
              </label>
              <input value={uploadTitle} onChange={(e) => setUploadTitle(e.target.value)} placeholder={t('memories.titleOptional')} className="app-glass-input w-full rounded-xl px-3.5 py-2 text-sm dark:text-white" />
              <input value={uploadCaption} onChange={(e) => setUploadCaption(e.target.value)} placeholder={t('memories.captionLabel')} className="app-glass-input w-full rounded-xl px-3.5 py-2 text-sm dark:text-white" />
              <div className="grid gap-2.5 sm:grid-cols-2">
                <input type="date" value={uploadTakenDate} onChange={(e) => setUploadTakenDate(e.target.value)} className="app-glass-input w-full rounded-xl px-3 py-2 text-sm dark:text-white" />
                <input value={uploadLocation} onChange={(e) => setUploadLocation(e.target.value)} placeholder={t('memories.locationLabel')} className="app-glass-input w-full rounded-xl px-3 py-2 text-sm dark:text-white" />
              </div>
              {events.length > 0 && (
                <GlassSelect
                  value={uploadEventId}
                  onChange={setUploadEventId}
                  options={[{ value: '', label: t('memories.noEvent') }, ...events.map((e) => ({ value: String(e.id), label: e.title }))]}
                />
              )}
              <div>
                <p className="mb-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">{t('memories.tagMembers')}</p>
                {renderMemberChips(uploadTagged, setUploadTagged)}
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowUploadModal(false)} className="cursor-pointer rounded-xl border border-slate-900/10 px-4 py-2 text-xs font-semibold text-slate-600 dark:border-white/12 dark:text-slate-300">{t('common.cancel')}</button>
                <button type="submit" disabled={uploadingFiles || uploadFiles.length === 0} className="cursor-pointer rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50">
                  {uploadingFiles ? t('common.loading') : t('memories.uploadMedia')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create / Edit Album Modal (§4.3 & §4.5) */}
      {showAlbumModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-sm" onClick={() => setShowAlbumModal(false)}>
          <div className="app-glass-popover w-full max-w-md rounded-3xl p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {editingAlbum ? t('memories.editAlbum') : t('memories.createAlbum')}
              </h2>
              <button type="button" onClick={() => setShowAlbumModal(false)} className="cursor-pointer rounded-xl p-1 text-slate-400">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSaveAlbum} className="mt-4 space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">{t('memories.titleLabel')}</label>
                <input required maxLength={200} value={albumTitle} onChange={(e) => setAlbumTitle(e.target.value)} className="app-glass-input w-full rounded-xl px-3.5 py-2.5 text-sm dark:text-white" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">{t('memories.descriptionLabel')}</label>
                <textarea rows={2} maxLength={1000} value={albumDesc} onChange={(e) => setAlbumDesc(e.target.value)} className="app-glass-input w-full rounded-xl px-3.5 py-2.5 text-sm dark:text-white" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">{t('memories.visibilityLabel')}</label>
                <GlassSelect
                  value={albumVis}
                  onChange={(v) => setAlbumVis(v as MemoryVisibility)}
                  options={[
                    { value: 'FAMILY', label: t('memories.visibilityFamily') },
                    { value: 'PRIVATE', label: t('memories.visibilityPrivate') },
                  ]}
                />
              </div>
              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed border-slate-900/15 bg-white/50 px-4 py-3 text-xs font-medium text-slate-600 hover:bg-white dark:border-white/15 dark:bg-white/[0.04] dark:text-slate-300">
                <ImagePlus className="h-4 w-4 text-teal-600" />
                <span>{albumCoverFile ? albumCoverFile.name : t('memories.coverOptional')}</span>
                <input type="file" accept="image/*" className="hidden" onChange={(e) => setAlbumCoverFile(e.target.files?.[0] ?? null)} />
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowAlbumModal(false)} className="cursor-pointer rounded-xl border border-slate-900/10 px-4 py-2 text-xs font-semibold text-slate-600 dark:border-white/12 dark:text-slate-300">{t('common.cancel')}</button>
                <button type="submit" disabled={savingAlbum} className="cursor-pointer rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50">{t('common.save')}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create / Edit Story Modal (§6.3 & §6.6) */}
      {showStoryModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-sm" onClick={() => setShowStoryModal(false)}>
          <div className="app-glass-popover max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {editingStory ? t('memories.editMemory') : t('memories.writeStory')}
              </h2>
              <button type="button" onClick={() => setShowStoryModal(false)} className="cursor-pointer rounded-xl p-1 text-slate-400">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSaveStory} className="mt-4 space-y-3.5">
              <input required maxLength={200} value={storyTitle} onChange={(e) => setStoryTitle(e.target.value)} placeholder={t('memories.titleLabel')} className="app-glass-input w-full rounded-xl px-3.5 py-2.5 text-sm dark:text-white" />
              <textarea required rows={4} value={storyContent} onChange={(e) => setStoryContent(e.target.value)} placeholder={t('memories.contentLabel')} className="app-glass-input w-full rounded-xl px-3.5 py-2.5 text-sm dark:text-white" />
              <div className="grid gap-2.5 sm:grid-cols-2">
                <input type="date" value={storyDate} onChange={(e) => setStoryDate(e.target.value)} className="app-glass-input w-full rounded-xl px-3 py-2 text-sm dark:text-white" />
                <input value={storyLocation} onChange={(e) => setStoryLocation(e.target.value)} placeholder={t('memories.locationLabel')} className="app-glass-input w-full rounded-xl px-3 py-2 text-sm dark:text-white" />
              </div>
              <div className="grid gap-2.5 sm:grid-cols-2">
                <GlassSelect
                  value={storyVis}
                  onChange={(v) => setStoryVis(v as MemoryVisibility)}
                  options={[
                    { value: 'FAMILY', label: t('memories.visibilityFamily') },
                    { value: 'PRIVATE', label: t('memories.visibilityPrivate') },
                  ]}
                />
                <GlassSelect
                  value={storyAlbumId}
                  onChange={setStoryAlbumId}
                  options={[{ value: '', label: t('memories.noAlbum') }, ...albums.map((a) => ({ value: String(a.id), label: a.title }))]}
                />
              </div>
              {events.length > 0 && (
                <GlassSelect
                  value={storyEventId}
                  onChange={setStoryEventId}
                  options={[{ value: '', label: t('memories.noEvent') }, ...events.map((e) => ({ value: String(e.id), label: e.title }))]}
                />
              )}
              <div>
                <p className="mb-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">{t('memories.tagMembers')}</p>
                {renderMemberChips(storyTagged, setStoryTagged)}
              </div>
              {!editingStory && (
                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed border-slate-900/15 bg-white/50 px-4 py-3 text-xs font-medium text-slate-600 hover:bg-white dark:border-white/15 dark:bg-white/[0.04] dark:text-slate-300">
                  <ImagePlus className="h-4 w-4 text-teal-600" />
                  <span>{storyFiles.length > 0 ? t('memories.filesSelected', { count: storyFiles.length }) : t('memories.attachMediaOptional')}</span>
                  <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => setStoryFiles(Array.from(e.target.files ?? []))} />
                </label>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowStoryModal(false)} className="cursor-pointer rounded-xl border border-slate-900/10 px-4 py-2 text-xs font-semibold text-slate-600 dark:border-white/12 dark:text-slate-300">{t('common.cancel')}</button>
                <button type="submit" disabled={savingStory} className="cursor-pointer rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50">{t('common.save')}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Story Detail Modal */}
      {viewingStory && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm" onClick={() => setViewingStory(null)}>
          <div className="app-glass-popover max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-3xl p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">{viewingStory.title}</h2>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  {viewingStory.createdByName} · {formatDate(viewingStory.memoryDate || viewingStory.createdAt)}
                </p>
              </div>
              <button type="button" onClick={() => setViewingStory(null)} className="cursor-pointer rounded-xl p-1 text-slate-400">
                <X className="h-4 w-4" />
              </button>
            </div>
            {viewingStory.content && (
              <p className="mt-4 whitespace-pre-wrap text-sm leading-relaxed text-slate-700 dark:text-slate-200">{viewingStory.content}</p>
            )}
            <div className="mt-4 flex flex-wrap gap-2 text-xs text-slate-600 dark:text-slate-300">
              {viewingStory.locationName && (
                <span className="inline-flex items-center gap-1 rounded-full bg-slate-900/[0.06] px-2.5 py-1 dark:bg-white/10">
                  <MapPin className="h-3.5 w-3.5 text-teal-600" /> {viewingStory.locationName}
                </span>
              )}
              {viewingStory.eventId && eventTitleMap[viewingStory.eventId] && (
                <span className="inline-flex items-center gap-1 rounded-full bg-slate-900/[0.06] px-2.5 py-1 dark:bg-white/10">
                  <Calendar className="h-3.5 w-3.5 text-indigo-600" /> {eventTitleMap[viewingStory.eventId]}
                </span>
              )}
              {(viewingStory.taggedUserIds ?? []).map((uid) => (
                <span key={uid} className="inline-flex items-center gap-1 rounded-full bg-teal-500/12 px-2.5 py-1 text-teal-800 dark:text-teal-200">
                  <Users className="h-3 w-3" /> {memberNameMap[uid] || `#${uid}`}
                </span>
              ))}
            </div>
            {(storyMediaMap[viewingStory.id] ?? []).length > 0 && (
              <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {(storyMediaMap[viewingStory.id] ?? []).map((media) => (
                  <button
                    key={media.id}
                    type="button"
                    onClick={() => setLightboxUrl(media.signedUrl)}
                    className="aspect-square cursor-zoom-in overflow-hidden rounded-2xl"
                  >
                    <img src={media.signedUrl} alt={media.originalName} className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
            {(viewingStory.canEdit || viewingStory.canDelete) && (
              <div className="mt-5 flex justify-end gap-2 border-t border-slate-900/[0.08] pt-4 dark:border-white/[0.08]">
                {viewingStory.canEdit && (
                  <button type="button" onClick={() => openEditStory(viewingStory)} className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-900/10 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-900/5 dark:border-white/12 dark:text-slate-200">
                    <Pencil className="h-3.5 w-3.5" /> {t('common.edit')}
                  </button>
                )}
                {viewingStory.canDelete && (
                  <button type="button" onClick={() => setDeletingStory(viewingStory)} className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-700">
                    <Trash2 className="h-3.5 w-3.5" /> {t('common.delete')}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Fullscreen Lightbox */}
      {lightboxUrl && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/90 p-4 backdrop-blur-md" onClick={() => setLightboxUrl(null)}>
          <button type="button" onClick={() => setLightboxUrl(null)} className="absolute top-4 right-4 cursor-pointer rounded-full bg-white/15 p-2 text-white hover:bg-white/25">
            <X className="h-5 w-5" />
          </button>
          <img src={lightboxUrl} alt="Preview" className="max-h-[90vh] max-w-[92vw] rounded-2xl object-contain" onClick={(e) => e.stopPropagation()} />
        </div>
      )}

      {/* Confirm Delete Album (explicitly warns all media inside will be deleted — §4.6) */}
      <ConfirmModal
        open={deletingAlbum !== null}
        tone="danger"
        loading={deleteBusy}
        title={t('memories.deleteAlbumTitle')}
        description={t('memories.deleteAlbumConfirm', { title: deletingAlbum?.title ?? '' })}
        confirmLabel={t('common.delete')}
        onConfirm={() => void handleConfirmDeleteAlbum()}
        onCancel={() => setDeletingAlbum(null)}
      />

      <ConfirmModal
        open={deletingMedia !== null}
        tone="danger"
        loading={deleteBusy}
        title={t('memories.deleteMediaTitle')}
        description={t('memories.deleteMediaConfirm', { title: deletingMedia?.title || deletingMedia?.originalName || '' })}
        confirmLabel={t('common.delete')}
        onConfirm={() => void handleConfirmDeleteMedia()}
        onCancel={() => setDeletingMedia(null)}
      />

      <ConfirmModal
        open={deletingStory !== null}
        tone="danger"
        loading={deleteBusy}
        title={t('memories.deleteTitle')}
        description={t('memories.deleteConfirm', { title: deletingStory?.title ?? '' })}
        confirmLabel={t('common.delete')}
        onConfirm={() => void handleConfirmDeleteStory()}
        onCancel={() => setDeletingStory(null)}
      />
    </div>
  );
}
