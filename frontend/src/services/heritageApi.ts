import { apiFetch, getAccessToken, type PageResponse } from './authApi';
import { localizeApiMessage } from '../utils/localizeApiMessage';

export type MemoryVisibility = 'PRIVATE' | 'FAMILY';

export interface MediaItem {
  id: number;
  originalName: string;
  mimeType: string;
  fileSize: number;
  mediaType: 'IMAGE' | 'VIDEO' | 'DOCUMENT';
  signedUrl: string;
  expiresAt: string;
}

export interface MemoryItem {
  id: number;
  createdBy: number;
  createdByName: string;
  familyId: number | null;
  genealogyId: number | null;
  albumId: number | null;
  eventId: number | null;
  title: string;
  content: string | null;
  memoryDate: string | null;
  locationName: string | null;
  taggedUserIds: number[];
  visibility: MemoryVisibility;
  customViewerUserIds: number[];
  canEdit: boolean;
  canDelete: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AlbumItem {
  id: number;
  createdBy: number;
  createdByName: string;
  familyId: number | null;
  genealogyId: number | null;
  title: string;
  description: string | null;
  coverMediaId: number | null;
  coverUrl: string | null;
  visibility: MemoryVisibility;
  photoCount: number;
  videoCount: number;
  canEdit: boolean;
  canDelete: boolean;
  createdAt: string;
}

export interface AlbumMediaItem {
  id: number;
  albumId: number;
  albumTitle: string;
  albumVisibility: MemoryVisibility;
  familyId: number;
  mediaFileId: number;
  uploadedBy: number;
  uploadedByName: string;
  originalName: string;
  mimeType: string;
  fileSize: number;
  mediaType: 'IMAGE' | 'VIDEO';
  signedUrl: string;
  expiresAt: string;
  title: string | null;
  caption: string | null;
  takenDate: string | null;
  locationName: string | null;
  eventId: number | null;
  taggedUserIds: number[];
  canEdit: boolean;
  canDelete: boolean;
  createdAt: string;
}

export interface GenealogySummary {
  id: number;
  name: string;
  description: string | null;
  ownerUserId: number;
  createdBy: number;
  myRole: 'OWNER' | 'ADMIN' | 'EDITOR' | 'VIEWER';
  linkedFamilyCount: number;
  createdAt: string;
}

export interface LinkedFamilyItem {
  linkId: number;
  familyId: number;
  familyName: string;
  representativeUserId: number;
  representativeName: string;
  relationshipLabel: string | null;
  linkedAt: string;
}

export interface PersonItem {
  id: number;
  fullName: string;
  alternateName: string | null;
  gender: 'MALE' | 'FEMALE' | 'OTHER' | 'UNKNOWN' | null;
  birthOrder: number | null;
  birthDate: string | null;
  lunarBirthDate: string | null;
  deathDate: string | null;
  lunarDeathDate: string | null;
  birthPlace: string | null;
  deathPlace: string | null;
  burialPlace: string | null;
  occupation: string | null;
  phone: string | null;
  address: string | null;
  biography: string | null;
  avatarUrl: string | null;
  living: boolean;
}

export interface GenealogyInviteLinkItem {
  id: number;
  code: string;
  defaultRelationshipLabel: string;
  maxUses: number | null;
  usedCount: number;
  expiresAt: string;
  createdAt: string;
}

export interface GenealogyInviteCodePreview {
  code: string;
  genealogyName: string;
  description: string | null;
  defaultRelationshipLabel: string;
  linkedFamilyCount: number;
}

export interface RelationshipItem {
  id: number;
  personId: number;
  relatedPersonId: number;
  relationshipType: 'PARENT' | 'SPOUSE';
  parentType: 'BIOLOGICAL' | 'ADOPTED' | 'OUT_OF_WEDLOCK' | 'ADOPTIVE' | 'STEP' | 'UNKNOWN' | null;
}

export interface TreeResponse {
  genealogy: GenealogySummary;
  linkedFamilies: LinkedFamilyItem[];
  persons: PersonItem[];
  relationships: RelationshipItem[];
}

export interface VoteItem {
  id: number;
  voteType: 'DELETE_BRANCH' | 'DELETE_GENEALOGY' | 'OWNER_SUCCESSION';
  targetBranchId: number | null;
  targetPersonName: string | null;
  status: 'OPEN' | 'PASSED' | 'APPROVED' | 'REJECTED' | 'EXPIRED' | 'CANCELLED';
  closedEarly: boolean;
  closeReason: string | null;
  autoFinalized: boolean;
  totalFamiliesSnapshot: number;
  requiredParticipation: number;
  yesCount: number;
  noCount: number;
  canVote: boolean;
  hasVoted: boolean;
  startsAt: string;
  endsAt: string;
  resultAt: string | null;
}

export interface GenealogyEventItem {
  id: number;
  title: string;
  description: string | null;
  eventType: string;
  eventDate: string | null;
  location: string | null;
  createdBy: number;
  createdAt: string;
}

export interface GenealogyLinkRequestItem {
  id: number;
  familyId: number;
  familyName: string;
  relationshipLabel: string | null;
  requestedBy: number;
  status: string;
  createdAt: string;
}

export interface GenealogyNoteItem {
  id: number;
  personId: number;
  title: string;
  content: string;
  createdBy: number;
  createdByName: string;
  createdAt: string;
}

export interface TrashItemDto {
  id: number;
  entityType: 'PERSON' | 'NOTE' | 'BRANCH' | 'CATEGORY' | 'POST' | 'EVENT' | 'ALBUM' | 'LIBRARY_ITEM' | string;
  entityId: number;
  deleteReason: string | null;
  deletedAt: string;
  expiresAt: string;
}

export interface GenealogyCategoryItem {
  id: number;
  name: string;
  description: string | null;
  sortOrder: number;
  postCount: number;
  createdBy: number;
  createdAt: string;
}

export interface GenealogyInvitationItem {
  id: number;
  genealogyId: number;
  genealogyName: string;
  familyId: number;
  familyName: string;
  invitedByName: string;
  relationshipLabel: string;
  status: string;
  expiresAt: string;
  createdAt: string;
}

export interface GenealogyPostItem {
  id: number;
  categoryId: number | null;
  categoryName: string | null;
  title: string;
  summary: string | null;
  content: string;
  coverUrl: string | null;
  status: 'DRAFT' | 'PUBLISHED';
  pinned: boolean;
  createdBy: number;
  authorName: string;
  createdAt: string;
  updatedAt: string;
}

export interface GenealogyLibraryAlbumItem {
  id: number;
  title: string;
  description: string | null;
  coverUrl: string | null;
  itemCount: number;
  createdBy: number;
  createdAt: string;
}

export interface GenealogyLibraryItem {
  id: number;
  albumId: number | null;
  mediaFileId: number | null;
  title: string;
  caption: string | null;
  mediaType: 'IMAGE' | 'VIDEO';
  mediaUrl: string | null;
  takenDate: string | null;
  uploadedBy: number;
  uploaderName: string;
  createdAt: string;
}

export interface GenealogyAccountMemberItem {
  userId: number;
  fullName: string;
  username: string | null;
  avatarUrl: string | null;
  familyId: number | null;
  familyName: string;
  role: 'OWNER' | 'ADMIN' | 'EDITOR' | 'VIEWER';
  isOwner: boolean;
  isRepresentative: boolean;
  assignedAt: string;
}

export interface AuditLogItem {
  id: number;
  actorUserId: number | null;
  actorName?: string | null;
  scopeType: string;
  scopeId: number | null;
  action: string;
  entityType: string | null;
  entityId: number | null;
  result: string;
  reason: string | null;
  createdAt: string;
}

export const memoryApi = {
  list(params?: { visibility?: MemoryVisibility; familyId?: number; mineOnly?: boolean }) {
    const q = new URLSearchParams();
    if (params?.visibility) q.set('visibility', params.visibility);
    if (params?.familyId) q.set('familyId', String(params.familyId));
    if (params?.mineOnly) q.set('mineOnly', 'true');
    const qs = q.toString();
    return apiFetch<MemoryItem[]>(`/api/memories${qs ? `?${qs}` : ''}`);
  },
  create(payload: {
    title: string;
    content?: string;
    memoryDate?: string;
    visibility: MemoryVisibility;
    familyId: number;
    albumId?: number | null;
    eventId?: number | null;
    locationName?: string | null;
    taggedUserIds?: number[];
  }) {
    return apiFetch<MemoryItem>('/api/memories', { method: 'POST', body: JSON.stringify(payload) });
  },
  update(
    memoryId: number,
    payload: {
      title?: string;
      content?: string;
      memoryDate?: string | null;
      visibility?: MemoryVisibility;
      albumId?: number | null;
      eventId?: number | null;
      locationName?: string | null;
      taggedUserIds?: number[];
    }
  ) {
    return apiFetch<MemoryItem>(`/api/memories/${memoryId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },
  remove(memoryId: number) {
    return apiFetch<{ message: string }>(`/api/memories/${memoryId}`, { method: 'DELETE' });
  },
  listAlbums(familyId?: number) {
    const qs = familyId ? `?familyId=${familyId}` : '';
    return apiFetch<AlbumItem[]>(`/api/albums${qs}`);
  },
  getAlbum(albumId: number) {
    return apiFetch<AlbumItem>(`/api/albums/${albumId}`);
  },
  createAlbum(payload: {
    title: string;
    description?: string;
    visibility: MemoryVisibility;
    familyId: number;
  }) {
    return apiFetch<AlbumItem>('/api/albums', { method: 'POST', body: JSON.stringify(payload) });
  },
  updateAlbum(
    albumId: number,
    payload: {
      title?: string;
      description?: string;
      visibility?: MemoryVisibility;
      coverMediaId?: number | null;
    }
  ) {
    return apiFetch<AlbumItem>(`/api/albums/${albumId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },
  async uploadAlbumCover(albumId: number, file: File): Promise<AlbumItem> {
    const token = getAccessToken();
    const form = new FormData();
    form.append('file', file);
    const res = await fetch(`/api/albums/${albumId}/cover`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      body: form,
    });
    if (!res.ok) {
      let msg = 'Upload failed.';
      try {
        const err = (await res.json()) as { message?: string };
        if (err.message) msg = err.message;
      } catch { /* ignore */ }
      throw new Error(localizeApiMessage(msg));
    }
    return (await res.json()) as AlbumItem;
  },
  deleteAlbum(albumId: number) {
    return apiFetch<{ message: string }>(`/api/albums/${albumId}`, { method: 'DELETE' });
  },
  listAlbumMedia(albumId: number) {
    return apiFetch<AlbumMediaItem[]>(`/api/albums/${albumId}/media`);
  },
  listFamilyMedia(familyId: number) {
    return apiFetch<AlbumMediaItem[]>(`/api/families/${familyId}/memories/media`);
  },
  async uploadAlbumMedia(
    albumId: number,
    file: File,
    meta?: {
      title?: string;
      caption?: string;
      takenDate?: string;
      locationName?: string;
      eventId?: number;
      taggedUserIds?: number[];
    }
  ): Promise<AlbumMediaItem> {
    const token = getAccessToken();
    const form = new FormData();
    form.append('file', file);
    if (meta?.title) form.append('title', meta.title);
    if (meta?.caption) form.append('caption', meta.caption);
    if (meta?.takenDate) form.append('takenDate', meta.takenDate);
    if (meta?.locationName) form.append('locationName', meta.locationName);
    if (meta?.eventId) form.append('eventId', String(meta.eventId));
    if (meta?.taggedUserIds && meta.taggedUserIds.length > 0) {
      meta.taggedUserIds.forEach((uid) => form.append('taggedUserIds', String(uid)));
    }
    const res = await fetch(`/api/albums/${albumId}/media`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      body: form,
    });
    if (!res.ok) {
      let msg = 'Upload failed.';
      try {
        const err = (await res.json()) as { message?: string };
        if (err.message) msg = err.message;
      } catch { /* ignore */ }
      throw new Error(localizeApiMessage(msg));
    }
    return (await res.json()) as AlbumMediaItem;
  },
  updateAlbumMedia(
    albumId: number,
    albumMediaId: number,
    payload: {
      title?: string;
      caption?: string;
      takenDate?: string | null;
      locationName?: string;
      eventId?: number | null;
      taggedUserIds?: number[];
    }
  ) {
    return apiFetch<AlbumMediaItem>(`/api/albums/${albumId}/media/${albumMediaId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },
  deleteAlbumMedia(albumId: number, albumMediaId: number) {
    return apiFetch<{ message: string }>(`/api/albums/${albumId}/media/${albumMediaId}`, {
      method: 'DELETE',
    });
  },
  listMedia(memoryId: number) {
    return apiFetch<MediaItem[]>(`/api/memories/${memoryId}/media`);
  },
  async uploadMedia(memoryId: number, file: File): Promise<MediaItem> {
    const token = getAccessToken();
    const form = new FormData();
    form.append('file', file);
    const res = await fetch(`/api/memories/${memoryId}/media`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      body: form,
    });
    if (!res.ok) {
      let msg = 'Upload failed.';
      try {
        const err = (await res.json()) as { message?: string };
        if (err.message) msg = err.message;
      } catch {
        // ignore
      }
      throw new Error(localizeApiMessage(msg));
    }
    return (await res.json()) as MediaItem;
  },
  deleteMedia(memoryId: number, mediaId: number) {
    return apiFetch<{ message: string }>(`/api/memories/${memoryId}/media/${mediaId}`, {
      method: 'DELETE',
    });
  },
};

export const genealogyApi = {
  list(familyId?: number | null) {
    const qs = familyId ? `?familyId=${familyId}` : '';
    return apiFetch<GenealogySummary[]>(`/api/genealogies${qs}`);
  },
  listInviteCodes(genealogyId: number) {
    return apiFetch<GenealogyInviteLinkItem[]>(`/api/genealogies/${genealogyId}/invite-links`);
  },
  createInviteCode(genealogyId: number, payload?: { expiresInDays?: number; maxUses?: number; defaultRelationshipLabel?: string }) {
    return apiFetch<GenealogyInviteLinkItem>(`/api/genealogies/${genealogyId}/invite-links`, {
      method: 'POST',
      body: JSON.stringify(payload ?? {}),
    });
  },
  revokeInviteCode(genealogyId: number, linkId: number) {
    return apiFetch<{ message: string }>(`/api/genealogies/${genealogyId}/invite-links/${linkId}`, {
      method: 'DELETE',
    });
  },
  previewInviteCode(code: string) {
    return apiFetch<GenealogyInviteCodePreview>(`/api/genealogy-invite-links/${encodeURIComponent(code.trim())}/preview`);
  },
  requestLinkByCode(code: string, payload: { familyId: number; relationshipLabel: string }) {
    return apiFetch<{ message: string }>(`/api/genealogy-invite-links/${encodeURIComponent(code.trim())}/request-link`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  create(payload: { familyId: number; name: string; description?: string; relationshipLabel?: string }) {
    return apiFetch<GenealogySummary>('/api/genealogies', { method: 'POST', body: JSON.stringify(payload) });
  },
  getTree(genealogyId: number) {
    return apiFetch<TreeResponse>(`/api/genealogies/${genealogyId}/tree`);
  },
  addPerson(
    genealogyId: number,
    payload: {
      fullName: string;
      alternateName?: string;
      gender?: string;
      birthOrder?: number | null;
      birthDate?: string;
      lunarBirthDate?: string;
      deathDate?: string;
      lunarDeathDate?: string;
      birthPlace?: string;
      deathPlace?: string;
      burialPlace?: string;
      occupation?: string;
      phone?: string;
      address?: string;
      biography?: string;
      living?: boolean;
      parentType?: string;
    }
  ) {
    return apiFetch<PersonItem>(`/api/genealogies/${genealogyId}/persons`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  deletePerson(genealogyId: number, personId: number, reason?: string) {
    const qs = reason ? `?reason=${encodeURIComponent(reason)}` : '';
    return apiFetch<{ message: string }>(`/api/genealogies/${genealogyId}/persons/${personId}${qs}`, {
      method: 'DELETE',
    });
  },
  deleteBranchWithDescendants(genealogyId: number, personId: number, reason?: string) {
    const qs = reason ? `?reason=${encodeURIComponent(reason)}` : '';
    return apiFetch<{ message: string }>(`/api/genealogies/${genealogyId}/persons/${personId}/descendants${qs}`, {
      method: 'DELETE',
    });
  },
  addParentChild(genealogyId: number, payload: { parentPersonId: number; childPersonId: number; parentType?: string }) {
    return apiFetch<RelationshipItem>(`/api/genealogies/${genealogyId}/relations/parent-child`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  addSpouse(genealogyId: number, payload: { personAId: number; personBId: number }) {
    return apiFetch<RelationshipItem>(`/api/genealogies/${genealogyId}/relations/spouse`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  listTrash(genealogyId: number) {
    return apiFetch<TrashItemDto[]>(`/api/genealogies/${genealogyId}/trash`);
  },
  restoreTrash(genealogyId: number, trashId: number) {
    return apiFetch<{ message: string }>(`/api/genealogies/${genealogyId}/trash/${trashId}/restore`, {
      method: 'POST',
    });
  },
  permanentDeleteTrash(genealogyId: number, trashId: number) {
    return apiFetch<{ message: string }>(`/api/genealogies/${genealogyId}/trash/${trashId}/permanent`, {
      method: 'DELETE',
    });
  },
  listVotes(genealogyId: number) {
    return apiFetch<VoteItem[]>(`/api/genealogies/${genealogyId}/votes`);
  },
  openVote(genealogyId: number, payload: { voteType: string; targetBranchId?: number; durationDays: number }) {
    return apiFetch<VoteItem>(`/api/genealogies/${genealogyId}/votes`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  castBallot(genealogyId: number, voteId: number, payload: { choice: 'YES' | 'NO'; reason?: string }) {
    return apiFetch<VoteItem>(`/api/genealogies/${genealogyId}/votes/${voteId}/ballots`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  requestLink(genealogyId: number, payload: { familyId: number; relationshipLabel: string }) {
    return apiFetch<{ message: string }>(`/api/genealogies/${genealogyId}/links/request`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  listNotes(genealogyId: number, personId: number) {
    return apiFetch<GenealogyNoteItem[]>(`/api/genealogies/${genealogyId}/persons/${personId}/notes`);
  },
  addNote(genealogyId: number, personId: number, payload: { title: string; content: string }) {
    return apiFetch<GenealogyNoteItem>(`/api/genealogies/${genealogyId}/persons/${personId}/notes`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  mergePersons(genealogyId: number, payload: { sourcePersonId: number; targetPersonId: number }) {
    return apiFetch<{ message: string }>(`/api/genealogies/${genealogyId}/persons/merge`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  updatePerson(
    genealogyId: number,
    personId: number,
    payload: {
      fullName?: string;
      alternateName?: string;
      gender?: string;
      birthOrder?: number | null;
      birthDate?: string;
      lunarBirthDate?: string;
      deathDate?: string;
      lunarDeathDate?: string;
      birthPlace?: string;
      deathPlace?: string;
      burialPlace?: string;
      occupation?: string;
      phone?: string;
      address?: string;
      biography?: string;
      living?: boolean;
      parentType?: string;
    }
  ) {
    return apiFetch<PersonItem>(`/api/genealogies/${genealogyId}/persons/${personId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },
  async uploadPersonAvatar(genealogyId: number, personId: number, file: File): Promise<PersonItem> {
    const token = getAccessToken();
    const form = new FormData();
    form.append('file', file);
    const res = await fetch(`/api/genealogies/${genealogyId}/persons/${personId}/avatar`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      body: form,
    });
    if (!res.ok) {
      let msg = 'Upload failed.';
      try {
        const err = (await res.json()) as { message?: string };
        if (err.message) msg = err.message;
      } catch { /* ignore */ }
      throw new Error(localizeApiMessage(msg));
    }
    return (await res.json()) as PersonItem;
  },
  deleteNote(genealogyId: number, personId: number, noteId: number) {
    return apiFetch<{ message: string }>(`/api/genealogies/${genealogyId}/persons/${personId}/notes/${noteId}`, {
      method: 'DELETE',
    });
  },
  listEvents(genealogyId: number) {
    return apiFetch<GenealogyEventItem[]>(`/api/genealogies/${genealogyId}/events`);
  },
  createEvent(
    genealogyId: number,
    payload: { title: string; description?: string; eventType?: string; eventDate?: string; location?: string }
  ) {
    return apiFetch<GenealogyEventItem>(`/api/genealogies/${genealogyId}/events`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  listLinkRequests(genealogyId: number) {
    return apiFetch<GenealogyLinkRequestItem[]>(`/api/genealogies/${genealogyId}/links/requests`);
  },
  approveLinkRequest(genealogyId: number, requestId: number) {
    return apiFetch<{ message: string }>(`/api/genealogies/${genealogyId}/links/${requestId}/approve`, {
      method: 'POST',
    });
  },
  rejectLinkRequest(genealogyId: number, requestId: number) {
    return apiFetch<{ message: string }>(`/api/genealogies/${genealogyId}/links/${requestId}/reject`, {
      method: 'POST',
    });
  },
  unlinkFamily(genealogyId: number, familyId: number) {
    return apiFetch<{ message: string }>(`/api/genealogies/${genealogyId}/links/families/${familyId}`, {
      method: 'DELETE',
    });
  },
  transferOwner(genealogyId: number, payload: { newOwnerUserId: number; reason?: string }) {
    return apiFetch<{ message: string }>(`/api/genealogies/${genealogyId}/transfer-owner`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  inviteFamily(genealogyId: number, payload: { targetIdentifier: string; relationshipLabel?: string }) {
    return apiFetch<{ message: string }>(`/api/genealogies/${genealogyId}/invitations`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  listMyInvitations() {
    return apiFetch<GenealogyInvitationItem[]>('/api/genealogies/invitations/mine');
  },
  acceptInvitation(invitationId: number) {
    return apiFetch<{ message: string }>(`/api/genealogies/invitations/${invitationId}/accept`, {
      method: 'POST',
    });
  },
  rejectInvitation(invitationId: number) {
    return apiFetch<{ message: string }>(`/api/genealogies/invitations/${invitationId}/reject`, {
      method: 'POST',
    });
  },
  updateEvent(
    genealogyId: number,
    eventId: number,
    payload: { title?: string; description?: string; eventType?: string; eventDate?: string; location?: string }
  ) {
    return apiFetch<GenealogyEventItem>(`/api/genealogies/${genealogyId}/events/${eventId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },
  deleteEvent(genealogyId: number, eventId: number) {
    return apiFetch<{ message: string }>(`/api/genealogies/${genealogyId}/events/${eventId}`, {
      method: 'DELETE',
    });
  },
  listCategories(genealogyId: number) {
    return apiFetch<GenealogyCategoryItem[]>(`/api/genealogies/${genealogyId}/categories`);
  },
  createCategory(genealogyId: number, payload: { name: string; description?: string; sortOrder?: number }) {
    return apiFetch<GenealogyCategoryItem>(`/api/genealogies/${genealogyId}/categories`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  updateCategory(genealogyId: number, categoryId: number, payload: { name: string; description?: string; sortOrder?: number }) {
    return apiFetch<GenealogyCategoryItem>(`/api/genealogies/${genealogyId}/categories/${categoryId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },
  deleteCategory(genealogyId: number, categoryId: number) {
    return apiFetch<{ message: string }>(`/api/genealogies/${genealogyId}/categories/${categoryId}`, {
      method: 'DELETE',
    });
  },
  listPosts(genealogyId: number, categoryId?: number) {
    const qs = categoryId ? `?categoryId=${categoryId}` : '';
    return apiFetch<GenealogyPostItem[]>(`/api/genealogies/${genealogyId}/posts${qs}`);
  },
  createPost(
    genealogyId: number,
    payload: { categoryId?: number | null; title: string; summary?: string; content: string; status?: string; pinned?: boolean }
  ) {
    return apiFetch<GenealogyPostItem>(`/api/genealogies/${genealogyId}/posts`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  updatePost(
    genealogyId: number,
    postId: number,
    payload: { categoryId?: number | null; title: string; summary?: string; content: string; status?: string; pinned?: boolean }
  ) {
    return apiFetch<GenealogyPostItem>(`/api/genealogies/${genealogyId}/posts/${postId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },
  async uploadPostCover(genealogyId: number, postId: number, file: File): Promise<GenealogyPostItem> {
    const token = getAccessToken();
    const form = new FormData();
    form.append('file', file);
    const res = await fetch(`/api/genealogies/${genealogyId}/posts/${postId}/cover`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      body: form,
    });
    if (!res.ok) {
      let msg = 'Upload failed.';
      try {
        const err = (await res.json()) as { message?: string };
        if (err.message) msg = err.message;
      } catch { /* ignore */ }
      throw new Error(localizeApiMessage(msg));
    }
    return (await res.json()) as GenealogyPostItem;
  },
  deletePost(genealogyId: number, postId: number) {
    return apiFetch<{ message: string }>(`/api/genealogies/${genealogyId}/posts/${postId}`, {
      method: 'DELETE',
    });
  },
  listLibraryAlbums(genealogyId: number) {
    return apiFetch<GenealogyLibraryAlbumItem[]>(`/api/genealogies/${genealogyId}/library/albums`);
  },
  createLibraryAlbum(genealogyId: number, payload: { title: string; description?: string; coverUrl?: string }) {
    return apiFetch<GenealogyLibraryAlbumItem>(`/api/genealogies/${genealogyId}/library/albums`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  updateLibraryAlbum(genealogyId: number, albumId: number, payload: { title: string; description?: string; coverUrl?: string }) {
    return apiFetch<GenealogyLibraryAlbumItem>(`/api/genealogies/${genealogyId}/library/albums/${albumId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },
  async uploadLibraryAlbumCover(genealogyId: number, albumId: number, file: File): Promise<GenealogyLibraryAlbumItem> {
    const token = getAccessToken();
    const form = new FormData();
    form.append('file', file);
    const res = await fetch(`/api/genealogies/${genealogyId}/library/albums/${albumId}/cover`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      body: form,
    });
    if (!res.ok) {
      let msg = 'Upload failed.';
      try {
        const err = (await res.json()) as { message?: string };
        if (err.message) msg = err.message;
      } catch { /* ignore */ }
      throw new Error(localizeApiMessage(msg));
    }
    return (await res.json()) as GenealogyLibraryAlbumItem;
  },
  deleteLibraryAlbum(genealogyId: number, albumId: number) {
    return apiFetch<{ message: string }>(`/api/genealogies/${genealogyId}/library/albums/${albumId}`, {
      method: 'DELETE',
    });
  },
  listLibrary(genealogyId: number, albumId?: number) {
    const qs = albumId ? `?albumId=${albumId}` : '';
    return apiFetch<GenealogyLibraryItem[]>(`/api/genealogies/${genealogyId}/library${qs}`);
  },
  async uploadLibraryItem(
    genealogyId: number,
    file: File,
    meta?: { albumId?: number; title?: string; caption?: string; takenDate?: string }
  ): Promise<GenealogyLibraryItem> {
    const token = getAccessToken();
    const form = new FormData();
    form.append('file', file);
    if (meta?.albumId) form.append('albumId', String(meta.albumId));
    if (meta?.title) form.append('title', meta.title);
    if (meta?.caption) form.append('caption', meta.caption);
    if (meta?.takenDate) form.append('takenDate', meta.takenDate);
    const res = await fetch(`/api/genealogies/${genealogyId}/library`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      body: form,
    });
    if (!res.ok) {
      let msg = 'Upload failed.';
      try {
        const err = (await res.json()) as { message?: string };
        if (err.message) msg = err.message;
      } catch { /* ignore */ }
      throw new Error(localizeApiMessage(msg));
    }
    return (await res.json()) as GenealogyLibraryItem;
  },
  addLibraryItemByUrl(
    genealogyId: number,
    payload: { albumId?: number; title: string; caption?: string; mediaUrl: string; mediaType?: 'IMAGE' | 'VIDEO'; takenDate?: string }
  ) {
    return apiFetch<GenealogyLibraryItem>(`/api/genealogies/${genealogyId}/library/url`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  setPersonAvatarByUrl(genealogyId: number, personId: number, imageUrl: string) {
    return apiFetch<PersonItem>(`/api/genealogies/${genealogyId}/persons/${personId}/avatar-url`, {
      method: 'PATCH',
      body: JSON.stringify({ imageUrl }),
    });
  },
  updateLibraryItem(
    genealogyId: number,
    itemId: number,
    payload: { title?: string; caption?: string; takenDate?: string }
  ) {
    return apiFetch<GenealogyLibraryItem>(`/api/genealogies/${genealogyId}/library/${itemId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },
  deleteLibraryItem(genealogyId: number, itemId: number) {
    return apiFetch<{ message: string }>(`/api/genealogies/${genealogyId}/library/${itemId}`, {
      method: 'DELETE',
    });
  },
  listMembers(genealogyId: number) {
    return apiFetch<GenealogyAccountMemberItem[]>(`/api/genealogies/${genealogyId}/members`);
  },
};

export interface AdminMonthlyMetric {
  month: string;
  newUsers: number;
  newFamilies: number;
  newTransactions: number;
}

export interface AdminOverview {
  totalUsers: number;
  activeUsers: number;
  lockedUsers: number;
  superAdminCount: number;
  subAdminCount: number;
  totalFamilies: number;
  totalGenealogies: number;
  totalMemories: number;
  totalTransactions: number;
  activeSessions: number;
  monthlySeries: AdminMonthlyMetric[];
}

export interface AdminUserItem {
  id: number;
  email: string;
  username: string | null;
  fullName: string;
  status: string;
  systemAdmin: boolean;
  systemRole: 'SUPER_ADMIN' | 'SUB_ADMIN' | 'USER';
  emailVerified: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  canLock: boolean;
  canPromote: boolean;
  canDemote: boolean;
}

export interface AdminFamilyItem {
  id: number;
  name: string;
  status: string;
  memberCount: number;
  createdAt: string;
}

export interface AdminGenealogyItem {
  id: number;
  name: string;
  status: string;
  linkedFamilyCount: number;
  createdAt: string;
}

export interface AdminAuditItem {
  id: number;
  actorUserId: number | null;
  actorName?: string | null;
  scopeType: string;
  scopeId: number;
  action: string;
  targetType: string | null;
  targetId: number | null;
  targetLabel?: string | null;
  outcome: string;
  detail: string | null;
  createdAt: string;
}

export interface AdminPagedResult<T> {
  items: T[];
  page: number;
  size: number;
  totalItems: number;
  totalPages: number;
}

export const adminApi = {
  login(payload: { email: string; password: string; rememberMe: boolean }) {
    return apiFetch<{
      accessToken?: string;
      refreshToken?: string;
      user?: { id: number; email: string; fullName: string; avatarUrl?: string | null };
      message?: string;
    }>('/api/admin/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  getOverview() {
    return apiFetch<AdminOverview>('/api/admin/overview');
  },
  listUsers(params?: { search?: string; status?: string; role?: string; sortBy?: string; page?: number; size?: number }) {
    const qs = new URLSearchParams();
    if (params?.search) qs.set('search', params.search);
    if (params?.status) qs.set('status', params.status);
    if (params?.role) qs.set('role', params.role);
    if (params?.sortBy) qs.set('sortBy', params.sortBy);
    qs.set('page', String(params?.page ?? 0));
    qs.set('size', String(params?.size ?? 15));
    return apiFetch<AdminPagedResult<AdminUserItem>>(`/api/admin/users?${qs.toString()}`);
  },
  updateUserStatus(userId: number, status: 'ACTIVE' | 'LOCKED') {
    return apiFetch<AdminUserItem>(`/api/admin/users/${userId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  },
  updateUserAdminRole(userId: number, systemAdmin: boolean) {
    return apiFetch<AdminUserItem>(`/api/admin/users/${userId}/admin-role`, {
      method: 'PATCH',
      body: JSON.stringify({ systemAdmin }),
    });
  },
  listFamilies(params?: { search?: string; sortBy?: string; page?: number; size?: number }) {
    const qs = new URLSearchParams();
    if (params?.search) qs.set('search', params.search);
    if (params?.sortBy) qs.set('sortBy', params.sortBy);
    qs.set('page', String(params?.page ?? 0));
    qs.set('size', String(params?.size ?? 15));
    return apiFetch<AdminPagedResult<AdminFamilyItem>>(`/api/admin/families?${qs.toString()}`);
  },
  listGenealogies(params?: { search?: string; sortBy?: string; page?: number; size?: number }) {
    const qs = new URLSearchParams();
    if (params?.search) qs.set('search', params.search);
    if (params?.sortBy) qs.set('sortBy', params.sortBy);
    qs.set('page', String(params?.page ?? 0));
    qs.set('size', String(params?.size ?? 15));
    return apiFetch<AdminPagedResult<AdminGenealogyItem>>(`/api/admin/genealogies?${qs.toString()}`);
  },
  listAuditLogs(params?: { search?: string; scopeType?: string; page?: number; size?: number }) {
    const qs = new URLSearchParams();
    if (params?.search) qs.set('search', params.search);
    if (params?.scopeType) qs.set('scopeType', params.scopeType);
    qs.set('page', String(params?.page ?? 0));
    qs.set('size', String(params?.size ?? 20));
    return apiFetch<AdminPagedResult<AdminAuditItem>>(`/api/admin/audit-logs?${qs.toString()}`);
  },
};

export interface AiChatResponse {
  reply: string;
  mode: 'GUEST' | 'AUTHENTICATED_READONLY';
  scopedFamilyName: string | null;
  suggestions: string[];
}

export const aiAssistantApi = {
  chat(payload: { message: string; familyId?: number | null; lang?: string }) {
    return apiFetch<AiChatResponse>('/api/ai/chat', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};

export const auditApi = {
  listFamilyLogs(familyId: number, page = 0, size = 15, category?: string) {
    const qs = new URLSearchParams({ page: String(page), size: String(size) });
    if (category) qs.set('category', category);
    return apiFetch<PageResponse<AuditLogItem>>(`/api/families/${familyId}/audit-logs?${qs.toString()}`);
  },
  listGenealogyLogs(genealogyId: number, page = 0, size = 15) {
    return apiFetch<PageResponse<AuditLogItem>>(`/api/genealogies/${genealogyId}/audit-logs?page=${page}&size=${size}`);
  },
};
