package com.hometogether.memory.service;

import com.hometogether.audit.service.AuditService;
import com.hometogether.auth.dto.AuthDtos.MessageResponse;
import com.hometogether.auth.entity.User;
import com.hometogether.auth.repository.UserRepository;
import com.hometogether.auth.security.CurrentUser;
import com.hometogether.family.entity.FamilyMember;
import com.hometogether.family.repository.FamilyMemberRepository;
import com.hometogether.memory.dto.MemoryDtos.*;
import com.hometogether.memory.entity.AlbumMedia;
import com.hometogether.memory.entity.MediaFile;
import com.hometogether.memory.entity.Memory;
import com.hometogether.memory.entity.MemoryAlbum;
import com.hometogether.memory.repository.AlbumMediaRepository;
import com.hometogether.memory.repository.MediaFileRepository;
import com.hometogether.memory.repository.MemoryAlbumRepository;
import com.hometogether.memory.repository.MemoryCustomViewerRepository;
import com.hometogether.memory.repository.MemoryRepository;
import com.hometogether.notification.service.NotificationService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Lazy;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.time.LocalDate;
import java.util.Arrays;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class MemoryService {

    // MEM-BR-06: Strictly 2 privacy modes (FAMILY and PRIVATE)
    private static final Set<String> VALID_VISIBILITIES = Set.of("PRIVATE", "FAMILY");

    private final MemoryRepository memoryRepository;
    private final MemoryCustomViewerRepository customViewerRepository;
    private final MemoryAlbumRepository albumRepository;
    private final FamilyMemberRepository familyMemberRepository;
    private final UserRepository userRepository;
    private final AuditService auditService;

    @Autowired(required = false)
    private AlbumMediaRepository albumMediaRepository;

    @Autowired(required = false)
    private MediaFileRepository mediaFileRepository;

    @Autowired(required = false)
    @Lazy
    private MediaStorageService mediaStorageService;

    @Autowired(required = false)
    private NotificationService notificationService;

    public MemoryService(
        MemoryRepository memoryRepository,
        MemoryCustomViewerRepository customViewerRepository,
        MemoryAlbumRepository albumRepository,
        FamilyMemberRepository familyMemberRepository,
        UserRepository userRepository,
        AuditService auditService
    ) {
        this.memoryRepository = memoryRepository;
        this.customViewerRepository = customViewerRepository;
        this.albumRepository = albumRepository;
        this.familyMemberRepository = familyMemberRepository;
        this.userRepository = userRepository;
        this.auditService = auditService;
    }

    // ==================== STORIES (MEMORIES) ====================

    @Transactional(readOnly = true)
    public List<MemoryItem> listMemories(
        CurrentUser currentUser,
        String visibility,
        Long familyId,
        boolean mineOnly
    ) {
        Map<Long, FamilyMember> myMemberships = loadActiveMemberships(currentUser.userId());
        if (familyId != null && !myMemberships.containsKey(familyId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You are not a member of this family.");
        }

        String cleanVis = (visibility == null || visibility.isBlank()) ? null : normalizeVisibility(visibility);

        List<Memory> visible = memoryRepository.findAllByDeletedAtIsNullAndStatusOrderByMemoryDateDescCreatedAtDesc("ACTIVE")
            .stream()
            .filter(m -> VALID_VISIBILITIES.contains(m.getVisibility()))
            .filter(m -> !mineOnly || Objects.equals(m.getCreatedBy(), currentUser.userId()))
            .filter(m -> cleanVis == null || cleanVis.equals(m.getVisibility()))
            .filter(m -> familyId == null || Objects.equals(m.getFamilyId(), familyId))
            .filter(m -> canReadStory(m, currentUser.userId(), myMemberships.keySet()))
            .toList();

        if (visible.isEmpty()) return List.of();
        Map<Long, String> names = userRepository.findAllById(
            visible.stream().map(Memory::getCreatedBy).collect(Collectors.toSet())
        ).stream().collect(Collectors.toMap(User::getId, User::getFullName));

        return visible.stream().map(m -> toStoryItem(m, currentUser.userId(), myMemberships, names)).toList();
    }

    @Transactional(readOnly = true)
    public MemoryItem getMemory(CurrentUser currentUser, Long memoryId) {
        Memory m = memoryRepository.findByIdAndDeletedAtIsNull(memoryId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Memory not found."));
        Map<Long, FamilyMember> myMemberships = loadActiveMemberships(currentUser.userId());
        if (!canReadStory(m, currentUser.userId(), myMemberships.keySet())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You do not have permission to view this memory.");
        }
        String creatorName = userRepository.findById(m.getCreatedBy()).map(User::getFullName).orElse("");
        return toStoryItem(m, currentUser.userId(), myMemberships, Map.of(m.getCreatedBy(), creatorName));
    }

    @Transactional
    public MemoryItem createMemory(CurrentUser currentUser, CreateMemoryRequest req) {
        String vis = normalizeVisibility(req.visibility());
        if (req.familyId() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "familyId is required.");
        }
        FamilyMember me = requireActiveFamilyMember(req.familyId(), currentUser.userId());

        List<Long> safeTagged = filterFamilyMemberIds(req.familyId(), req.taggedUserIds());

        Memory m = new Memory();
        m.setCreatedBy(currentUser.userId());
        m.setFamilyId(req.familyId());
        m.setGenealogyId(null);
        m.setAlbumId(req.albumId());
        m.setEventId(req.eventId());
        m.setTitle(req.title().trim());
        m.setContent(req.content());
        m.setMemoryDate(req.memoryDate());
        m.setLocationName(trimToNull(req.locationName()));
        m.setTaggedUserIdsJson(serializeIdList(safeTagged));
        m.setVisibility(vis);
        m.setStatus("ACTIVE");
        m = memoryRepository.save(m);

        String creatorName = userRepository.findById(currentUser.userId()).map(User::getFullName).orElse("");
        String createAction = "PRIVATE".equals(vis) ? "MEMORY_PRIVATE_CREATED" : "MEMORY_CREATED";
        auditService.log(currentUser.userId(), "FAMILY", req.familyId(), createAction, "MEMORY", m.getId(), null, null, "SUCCESS", m.getTitle());

        if (notificationService != null && "FAMILY".equals(vis)) {
            String author = creatorName.isBlank() ? "Một thành viên" : creatorName;
            for (FamilyMember fm : familyMemberRepository.findAllByFamilyIdAndStatusOrderByJoinedAtAsc(req.familyId(), "ACTIVE")) {
                if (Objects.equals(fm.getUserId(), currentUser.userId())) continue;
                notificationService.create(
                    fm.getUserId(),
                    "MEMORY_CREATED",
                    "Câu chuyện kỷ niệm mới",
                    author + " vừa đăng câu chuyện \"" + m.getTitle() + "\".",
                    "MEMORY",
                    m.getId()
                );
            }
        }
        return toStoryItem(m, currentUser.userId(), Map.of(req.familyId(), me), Map.of(currentUser.userId(), creatorName));
    }

    @Transactional
    public MemoryItem updateMemory(CurrentUser currentUser, Long memoryId, UpdateMemoryRequest req) {
        Memory m = memoryRepository.findByIdAndDeletedAtIsNull(memoryId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Memory not found."));

        Map<Long, FamilyMember> myMemberships = loadActiveMemberships(currentUser.userId());
        if (!canEditStory(m, currentUser.userId(), myMemberships)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You do not have permission to edit this story.");
        }

        if (req.title() != null && !req.title().isBlank()) m.setTitle(req.title().trim());
        if (req.content() != null) m.setContent(req.content());
        if (req.memoryDate() != null) m.setMemoryDate(req.memoryDate());
        if (req.albumId() != null) m.setAlbumId(req.albumId() > 0 ? req.albumId() : null);
        if (req.eventId() != null) m.setEventId(req.eventId() > 0 ? req.eventId() : null);
        if (req.locationName() != null) m.setLocationName(trimToNull(req.locationName()));
        if (req.taggedUserIds() != null && m.getFamilyId() != null) {
            m.setTaggedUserIdsJson(serializeIdList(filterFamilyMemberIds(m.getFamilyId(), req.taggedUserIds())));
        }
        if (req.visibility() != null && !req.visibility().isBlank()) {
            // Only the original creator may switch visibility between FAMILY and PRIVATE
            if (Objects.equals(m.getCreatedBy(), currentUser.userId())) {
                m.setVisibility(normalizeVisibility(req.visibility()));
            }
        }
        m = memoryRepository.save(m);

        String creatorName = userRepository.findById(m.getCreatedBy()).map(User::getFullName).orElse("");
        String updateAction = "PRIVATE".equals(m.getVisibility()) ? "MEMORY_PRIVATE_UPDATED" : "MEMORY_UPDATED";
        if (m.getFamilyId() != null) {
            auditService.log(currentUser.userId(), "FAMILY", m.getFamilyId(), updateAction, "MEMORY", m.getId(), null, null, "SUCCESS", m.getTitle());
        } else {
            auditService.logUserEvent(currentUser.userId(), updateAction, "MEMORY", m.getId(), "SUCCESS", m.getTitle());
        }
        return toStoryItem(m, currentUser.userId(), myMemberships, Map.of(m.getCreatedBy(), creatorName));
    }

    @Transactional
    public MessageResponse deleteMemory(CurrentUser currentUser, Long memoryId) {
        Memory m = memoryRepository.findByIdAndDeletedAtIsNull(memoryId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Memory not found."));

        // MEM-BR-15: Delete permission checked independently
        Map<Long, FamilyMember> myMemberships = loadActiveMemberships(currentUser.userId());
        if (!canDeleteStory(m, currentUser.userId(), myMemberships)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You do not have permission to delete this story.");
        }

        m.setDeletedAt(Instant.now());
        memoryRepository.save(m);
        String deleteAction = "PRIVATE".equals(m.getVisibility()) ? "MEMORY_PRIVATE_DELETED" : "MEMORY_DELETED";
        if (m.getFamilyId() != null) {
            auditService.log(currentUser.userId(), "FAMILY", m.getFamilyId(), deleteAction, "MEMORY", m.getId(), null, null, "SUCCESS", m.getTitle());
        } else {
            auditService.logUserEvent(currentUser.userId(), deleteAction, "MEMORY", m.getId(), "SUCCESS", m.getTitle());
        }
        return new MessageResponse("Memory deleted.");
    }

    // ==================== ALBUMS (§4) ====================

    @Transactional(readOnly = true)
    public List<AlbumItem> listAlbums(CurrentUser currentUser, Long familyId) {
        Map<Long, FamilyMember> myMemberships = loadActiveMemberships(currentUser.userId());
        if (familyId != null && !myMemberships.containsKey(familyId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You are not a member of this family.");
        }

        List<MemoryAlbum> albums = albumRepository.findAllByDeletedAtIsNullAndStatusOrderByCreatedAtDesc("ACTIVE")
            .stream()
            .filter(a -> VALID_VISIBILITIES.contains(a.getVisibility()))
            .filter(a -> familyId == null || Objects.equals(a.getFamilyId(), familyId))
            .filter(a -> canReadAlbum(a, currentUser.userId(), myMemberships.keySet()))
            .toList();

        if (albums.isEmpty()) return List.of();
        Map<Long, String> names = userRepository.findAllById(
            albums.stream().map(MemoryAlbum::getCreatedBy).collect(Collectors.toSet())
        ).stream().collect(Collectors.toMap(User::getId, User::getFullName));

        Map<Long, List<AlbumMedia>> mediaByAlbum = loadMediaByAlbumIds(albums.stream().map(MemoryAlbum::getId).toList());
        Map<Long, MediaFile> filesById = loadMediaFilesForAlbumMedia(mediaByAlbum, albums);

        return albums.stream()
            .map(a -> toAlbumItem(a, currentUser.userId(), myMemberships, names, mediaByAlbum.getOrDefault(a.getId(), List.of()), filesById))
            .toList();
    }

    @Transactional(readOnly = true)
    public AlbumItem getAlbum(CurrentUser currentUser, Long albumId) {
        MemoryAlbum a = albumRepository.findByIdAndDeletedAtIsNull(albumId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Album not found."));
        Map<Long, FamilyMember> myMemberships = loadActiveMemberships(currentUser.userId());
        if (!canReadAlbum(a, currentUser.userId(), myMemberships.keySet())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You do not have permission to view this album.");
        }
        String creatorName = userRepository.findById(a.getCreatedBy()).map(User::getFullName).orElse("");
        List<AlbumMedia> list = albumMediaRepository == null ? List.of() : albumMediaRepository.findAllByAlbumIdOrderByTakenDateDescCreatedAtDesc(albumId);
        Map<Long, MediaFile> filesById = loadMediaFilesForAlbumMedia(Map.of(albumId, list), List.of(a));
        return toAlbumItem(a, currentUser.userId(), myMemberships, Map.of(a.getCreatedBy(), creatorName), list, filesById);
    }

    @Transactional
    public AlbumItem createAlbum(CurrentUser currentUser, CreateAlbumRequest req) {
        String vis = normalizeVisibility(req.visibility());
        if (req.familyId() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "familyId is required for album.");
        }
        FamilyMember me = requireActiveFamilyMember(req.familyId(), currentUser.userId());

        MemoryAlbum a = new MemoryAlbum();
        a.setCreatedBy(currentUser.userId());
        a.setFamilyId(req.familyId());
        a.setGenealogyId(null);
        a.setTitle(req.title().trim());
        a.setDescription(trimToNull(req.description()));
        a.setVisibility(vis);
        a.setStatus("ACTIVE");
        a = albumRepository.save(a);

        String creatorName = userRepository.findById(currentUser.userId()).map(User::getFullName).orElse("");
        String albumCreateAction = "PRIVATE".equals(vis) ? "MEMORY_PRIVATE_CREATED" : "MEMORY_CREATED";
        auditService.log(currentUser.userId(), "FAMILY", req.familyId(), albumCreateAction, "MEMORY_ALBUM", a.getId(), null, null, "SUCCESS", a.getTitle());

        if (notificationService != null && "FAMILY".equals(vis)) {
            String author = creatorName.isBlank() ? "Một thành viên" : creatorName;
            for (FamilyMember fm : familyMemberRepository.findAllByFamilyIdAndStatusOrderByJoinedAtAsc(req.familyId(), "ACTIVE")) {
                if (Objects.equals(fm.getUserId(), currentUser.userId())) continue;
                notificationService.create(
                    fm.getUserId(),
                    "MEMORY_ALBUM_CREATED",
                    "Album ảnh/video kỷ niệm mới",
                    author + " vừa tạo album \"" + a.getTitle() + "\".",
                    "MEMORY",
                    a.getId()
                );
            }
        }
        return toAlbumItem(a, currentUser.userId(), Map.of(req.familyId(), me), Map.of(currentUser.userId(), creatorName), List.of(), Map.of());
    }

    @Transactional
    public AlbumItem updateAlbum(CurrentUser currentUser, Long albumId, UpdateAlbumRequest req) {
        MemoryAlbum a = albumRepository.findByIdAndDeletedAtIsNull(albumId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Album not found."));
        Map<Long, FamilyMember> myMemberships = loadActiveMemberships(currentUser.userId());
        if (!canManageAlbum(a, currentUser.userId(), myMemberships)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You do not have permission to edit this album.");
        }

        if (req.title() != null && !req.title().isBlank()) a.setTitle(req.title().trim());
        if (req.description() != null) a.setDescription(trimToNull(req.description()));
        if (req.coverMediaId() != null) a.setCoverMediaId(req.coverMediaId() > 0 ? req.coverMediaId() : null);
        if (req.visibility() != null && !req.visibility().isBlank() && Objects.equals(a.getCreatedBy(), currentUser.userId())) {
            a.setVisibility(normalizeVisibility(req.visibility()));
        }
        a = albumRepository.save(a);
        if (a.getFamilyId() != null) {
            String albumUpdateAction = "PRIVATE".equals(a.getVisibility()) ? "MEMORY_PRIVATE_UPDATED" : "MEMORY_UPDATED";
            auditService.log(currentUser.userId(), "FAMILY", a.getFamilyId(), albumUpdateAction, "MEMORY_ALBUM", a.getId(), null, null, "SUCCESS", a.getTitle());
        }
        return getAlbum(currentUser, a.getId());
    }

    @Transactional
    public AlbumItem uploadAlbumCover(CurrentUser currentUser, Long albumId, MultipartFile file) {
        MemoryAlbum a = albumRepository.findByIdAndDeletedAtIsNull(albumId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Album not found."));
        Map<Long, FamilyMember> myMemberships = loadActiveMemberships(currentUser.userId());
        if (!canManageAlbum(a, currentUser.userId(), myMemberships)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You do not have permission to edit this album.");
        }
        if (mediaStorageService == null) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Media storage unavailable.");
        }
        MediaStorageService.MediaItem uploaded = mediaStorageService.uploadAvatarImage(currentUser.userId(), albumId, file);
        a.setCoverMediaId(uploaded.id());
        albumRepository.save(a);
        return getAlbum(currentUser, a.getId());
    }

    /**
     * MEM-BR-04 & MEM-BR-05: Deleting an album deletes ALL album_media & media_files owned by that album.
     * Never affects media in any other album.
     */
    @Transactional
    public MessageResponse deleteAlbum(CurrentUser currentUser, Long albumId) {
        MemoryAlbum a = albumRepository.findByIdAndDeletedAtIsNull(albumId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Album not found."));
        Map<Long, FamilyMember> myMemberships = loadActiveMemberships(currentUser.userId());
        if (!canManageAlbum(a, currentUser.userId(), myMemberships)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You do not have permission to delete this album.");
        }

        if (albumMediaRepository != null) {
            List<AlbumMedia> items = albumMediaRepository.findAllByAlbumIdOrderByTakenDateDescCreatedAtDesc(albumId);
            for (AlbumMedia am : items) {
                if (mediaStorageService != null) {
                    mediaStorageService.markMediaFileDeleted(am.getMediaFileId());
                }
            }
            albumMediaRepository.deleteAllByAlbumId(albumId);
        }
        if (a.getCoverMediaId() != null && mediaStorageService != null) {
            mediaStorageService.markMediaFileDeleted(a.getCoverMediaId());
        }
        a.setDeletedAt(Instant.now());
        albumRepository.save(a);
        if (a.getFamilyId() != null) {
            String albumDeleteAction = "PRIVATE".equals(a.getVisibility()) ? "MEMORY_PRIVATE_DELETED" : "MEMORY_DELETED";
            auditService.log(currentUser.userId(), "FAMILY", a.getFamilyId(), albumDeleteAction, "MEMORY_ALBUM", a.getId(), null, null, "SUCCESS", a.getTitle());
        }
        return new MessageResponse("Album and all its media deleted.");
    }

    // ==================== ALBUM MEDIA (§5) ====================

    @Transactional(readOnly = true)
    public List<AlbumMediaItem> listAlbumMedia(CurrentUser currentUser, Long albumId) {
        MemoryAlbum a = albumRepository.findByIdAndDeletedAtIsNull(albumId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Album not found."));
        Map<Long, FamilyMember> myMemberships = loadActiveMemberships(currentUser.userId());
        if (!canReadAlbum(a, currentUser.userId(), myMemberships.keySet())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You do not have permission to view this album.");
        }
        if (albumMediaRepository == null) return List.of();
        List<AlbumMedia> list = albumMediaRepository.findAllByAlbumIdOrderByTakenDateDescCreatedAtDesc(albumId);
        return mapAlbumMediaItems(list, Map.of(albumId, a), currentUser.userId(), myMemberships);
    }

    @Transactional(readOnly = true)
    public List<AlbumMediaItem> listFamilyMedia(CurrentUser currentUser, Long familyId) {
        Map<Long, FamilyMember> myMemberships = loadActiveMemberships(currentUser.userId());
        if (!myMemberships.containsKey(familyId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You are not a member of this family.");
        }
        if (albumMediaRepository == null) return List.of();

        List<MemoryAlbum> readableAlbums = albumRepository.findAllByDeletedAtIsNullAndStatusOrderByCreatedAtDesc("ACTIVE")
            .stream()
            .filter(a -> Objects.equals(a.getFamilyId(), familyId))
            .filter(a -> VALID_VISIBILITIES.contains(a.getVisibility()))
            .filter(a -> canReadAlbum(a, currentUser.userId(), myMemberships.keySet()))
            .toList();
        if (readableAlbums.isEmpty()) return List.of();

        Map<Long, MemoryAlbum> albumMap = readableAlbums.stream().collect(Collectors.toMap(MemoryAlbum::getId, Function.identity()));
        List<AlbumMedia> all = albumMediaRepository.findAllByAlbumIdInOrderByTakenDateDescCreatedAtDesc(
            readableAlbums.stream().map(MemoryAlbum::getId).toList()
        );
        return mapAlbumMediaItems(all, albumMap, currentUser.userId(), myMemberships);
    }

    @Transactional
    public AlbumMediaItem uploadAlbumMedia(
        CurrentUser currentUser,
        Long albumId,
        MultipartFile file,
        String title,
        String caption,
        LocalDate takenDate,
        String locationName,
        Long eventId,
        List<Long> taggedUserIds
    ) {
        MemoryAlbum a = albumRepository.findByIdAndDeletedAtIsNull(albumId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Album not found."));
        Map<Long, FamilyMember> myMemberships = loadActiveMemberships(currentUser.userId());
        if (!canReadAlbum(a, currentUser.userId(), myMemberships.keySet())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You do not have permission to upload to this album.");
        }
        if ("PRIVATE".equals(a.getVisibility()) && !Objects.equals(a.getCreatedBy(), currentUser.userId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only the owner can upload to a private album.");
        }
        if (mediaStorageService == null || albumMediaRepository == null) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Media storage unavailable.");
        }

        // MEM-BR-02 & MEM-BR-03: Create an independent MediaFile & AlbumMedia owned by this album
        MediaStorageService.MediaItem stored = mediaStorageService.uploadAlbumFile(currentUser.userId(), albumId, file);

        AlbumMedia am = new AlbumMedia();
        am.setAlbumId(albumId);
        am.setFamilyId(a.getFamilyId());
        am.setMediaFileId(stored.id());
        am.setUploadedBy(currentUser.userId());
        am.setTitle(trimToNull(title));
        am.setCaption(trimToNull(caption));
        am.setTakenDate(takenDate != null ? takenDate : LocalDate.now());
        am.setLocationName(trimToNull(locationName));
        am.setEventId(eventId);
        am.setTaggedUserIdsJson(serializeIdList(filterFamilyMemberIds(a.getFamilyId(), taggedUserIds)));
        am = albumMediaRepository.save(am);

        // Set first uploaded image as album cover if album doesn't have one yet
        if (a.getCoverMediaId() == null && "IMAGE".equals(stored.mediaType())) {
            a.setCoverMediaId(stored.id());
            albumRepository.save(a);
        }

        return mapAlbumMediaItems(List.of(am), Map.of(albumId, a), currentUser.userId(), myMemberships).get(0);
    }

    @Transactional
    public AlbumMediaItem updateAlbumMedia(
        CurrentUser currentUser,
        Long albumId,
        Long albumMediaId,
        UpdateAlbumMediaRequest req
    ) {
        MemoryAlbum a = albumRepository.findByIdAndDeletedAtIsNull(albumId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Album not found."));
        Map<Long, FamilyMember> myMemberships = loadActiveMemberships(currentUser.userId());
        if (albumMediaRepository == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Media not found.");
        }
        AlbumMedia am = albumMediaRepository.findByIdAndAlbumId(albumMediaId, albumId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Media not found in this album."));

        if (!canManageMediaItem(a, am, currentUser.userId(), myMemberships)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You do not have permission to edit this media.");
        }

        if (req.title() != null) am.setTitle(trimToNull(req.title()));
        if (req.caption() != null) am.setCaption(trimToNull(req.caption()));
        if (req.takenDate() != null) am.setTakenDate(req.takenDate());
        if (req.locationName() != null) am.setLocationName(trimToNull(req.locationName()));
        if (req.eventId() != null) am.setEventId(req.eventId() > 0 ? req.eventId() : null);
        if (req.taggedUserIds() != null && a.getFamilyId() != null) {
            am.setTaggedUserIdsJson(serializeIdList(filterFamilyMemberIds(a.getFamilyId(), req.taggedUserIds())));
        }
        am = albumMediaRepository.save(am);
        return mapAlbumMediaItems(List.of(am), Map.of(albumId, a), currentUser.userId(), myMemberships).get(0);
    }

    @Transactional
    public MessageResponse deleteAlbumMedia(CurrentUser currentUser, Long albumId, Long albumMediaId) {
        MemoryAlbum a = albumRepository.findByIdAndDeletedAtIsNull(albumId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Album not found."));
        Map<Long, FamilyMember> myMemberships = loadActiveMemberships(currentUser.userId());
        if (albumMediaRepository == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Media not found.");
        }
        AlbumMedia am = albumMediaRepository.findByIdAndAlbumId(albumMediaId, albumId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Media not found in this album."));

        if (!canManageMediaItem(a, am, currentUser.userId(), myMemberships)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You do not have permission to delete this media.");
        }

        Long mfId = am.getMediaFileId();
        albumMediaRepository.delete(am);
        if (mediaStorageService != null) {
            mediaStorageService.markMediaFileDeleted(mfId);
        }
        if (Objects.equals(a.getCoverMediaId(), mfId)) {
            a.setCoverMediaId(null);
            albumRepository.save(a);
        }
        return new MessageResponse("Media deleted from album.");
    }

    // ==================== HELPERS & PERMISSIONS ====================

    private Map<Long, FamilyMember> loadActiveMemberships(Long userId) {
        return familyMemberRepository.findAllByUserIdAndStatus(userId, "ACTIVE").stream()
            .collect(Collectors.toMap(FamilyMember::getFamilyId, Function.identity(), (a, b) -> a));
    }

    private boolean isFamilyOwnerOrHead(Long familyId, Map<Long, FamilyMember> memberships) {
        if (familyId == null) return false;
        FamilyMember fm = memberships.get(familyId);
        return fm != null && (fm.isOwner() || fm.hasAdminPrivilege());
    }

    private boolean canReadStory(Memory m, Long userId, Set<Long> myFamilyIds) {
        if (Objects.equals(m.getCreatedBy(), userId)) return true;
        if ("FAMILY".equals(m.getVisibility())) {
            return m.getFamilyId() != null && myFamilyIds.contains(m.getFamilyId());
        }
        return false; // PRIVATE is strictly creator-only
    }

    // MEM-BR-13 & MEM-BR-14: FAMILY story editable by Creator, Family OWNER, or Family Head (ADMIN); PRIVATE strictly creator-only
    private boolean canEditStory(Memory m, Long userId, Map<Long, FamilyMember> memberships) {
        if (Objects.equals(m.getCreatedBy(), userId)) return true;
        if ("PRIVATE".equals(m.getVisibility())) return false;
        return "FAMILY".equals(m.getVisibility()) && isFamilyOwnerOrHead(m.getFamilyId(), memberships);
    }

    // MEM-BR-15: Delete permission verified separately
    private boolean canDeleteStory(Memory m, Long userId, Map<Long, FamilyMember> memberships) {
        if (Objects.equals(m.getCreatedBy(), userId)) return true;
        if ("PRIVATE".equals(m.getVisibility())) return false;
        return "FAMILY".equals(m.getVisibility()) && isFamilyOwnerOrHead(m.getFamilyId(), memberships);
    }

    private boolean canReadAlbum(MemoryAlbum a, Long userId, Set<Long> myFamilyIds) {
        if (Objects.equals(a.getCreatedBy(), userId)) return true;
        if ("FAMILY".equals(a.getVisibility())) {
            return a.getFamilyId() != null && myFamilyIds.contains(a.getFamilyId());
        }
        return false;
    }

    private boolean canManageAlbum(MemoryAlbum a, Long userId, Map<Long, FamilyMember> memberships) {
        if (Objects.equals(a.getCreatedBy(), userId)) return true;
        if ("PRIVATE".equals(a.getVisibility())) return false;
        return "FAMILY".equals(a.getVisibility()) && isFamilyOwnerOrHead(a.getFamilyId(), memberships);
    }

    private boolean canManageMediaItem(MemoryAlbum a, AlbumMedia am, Long userId, Map<Long, FamilyMember> memberships) {
        if (Objects.equals(am.getUploadedBy(), userId) || Objects.equals(a.getCreatedBy(), userId)) return true;
        if ("PRIVATE".equals(a.getVisibility())) return false;
        return "FAMILY".equals(a.getVisibility()) && isFamilyOwnerOrHead(a.getFamilyId(), memberships);
    }

    private List<Long> filterFamilyMemberIds(Long familyId, List<Long> requested) {
        if (familyId == null || requested == null || requested.isEmpty()) return List.of();
        Set<Long> activeIds = familyMemberRepository.findAllByFamilyIdAndStatusOrderByJoinedAtAsc(familyId, "ACTIVE")
            .stream().map(FamilyMember::getUserId).collect(Collectors.toSet());
        return requested.stream().filter(Objects::nonNull).filter(activeIds::contains).distinct().toList();
    }

    private String serializeIdList(List<Long> ids) {
        if (ids == null || ids.isEmpty()) return null;
        return ids.stream().map(String::valueOf).collect(Collectors.joining(","));
    }

    private List<Long> parseIdList(String raw) {
        if (raw == null || raw.isBlank()) return List.of();
        return Arrays.stream(raw.split(","))
            .map(String::trim)
            .filter(s -> !s.isEmpty())
            .map(s -> {
                try { return Long.parseLong(s); } catch (NumberFormatException e) { return null; }
            })
            .filter(Objects::nonNull)
            .toList();
    }

    private Map<Long, List<AlbumMedia>> loadMediaByAlbumIds(List<Long> albumIds) {
        if (albumMediaRepository == null || albumIds.isEmpty()) return Map.of();
        return albumMediaRepository.findAllByAlbumIdInOrderByTakenDateDescCreatedAtDesc(albumIds).stream()
            .collect(Collectors.groupingBy(AlbumMedia::getAlbumId));
    }

    private Map<Long, MediaFile> loadMediaFilesForAlbumMedia(Map<Long, List<AlbumMedia>> mediaByAlbum, List<MemoryAlbum> albums) {
        if (mediaFileRepository == null) return Map.of();
        Set<Long> fileIds = new HashSet<>();
        mediaByAlbum.values().forEach(list -> list.forEach(am -> fileIds.add(am.getMediaFileId())));
        albums.forEach(a -> { if (a.getCoverMediaId() != null) fileIds.add(a.getCoverMediaId()); });
        if (fileIds.isEmpty()) return Map.of();
        Map<Long, MediaFile> map = new HashMap<>();
        mediaFileRepository.findAllById(fileIds).forEach(mf -> {
            if (mf.getDeletedAt() == null) map.put(mf.getId(), mf);
        });
        return map;
    }

    private AlbumItem toAlbumItem(
        MemoryAlbum a,
        Long viewerId,
        Map<Long, FamilyMember> memberships,
        Map<Long, String> names,
        List<AlbumMedia> items,
        Map<Long, MediaFile> filesById
    ) {
        int photoCount = 0;
        int videoCount = 0;
        Long fallbackCoverId = null;
        for (AlbumMedia am : items) {
            MediaFile mf = filesById.get(am.getMediaFileId());
            if (mf == null) continue;
            if ("VIDEO".equals(mf.getMediaType())) {
                videoCount++;
            } else {
                photoCount++;
                if (fallbackCoverId == null) fallbackCoverId = mf.getId();
            }
        }
        Long coverId = a.getCoverMediaId() != null && filesById.containsKey(a.getCoverMediaId())
            ? a.getCoverMediaId()
            : fallbackCoverId;
        String coverUrl = null;
        if (coverId != null && mediaStorageService != null && filesById.containsKey(coverId)) {
            coverUrl = mediaStorageService.buildSignedItemForMedia(filesById.get(coverId)).signedUrl();
        }
        boolean manage = canManageAlbum(a, viewerId, memberships);
        return new AlbumItem(
            a.getId(),
            a.getCreatedBy(),
            names.getOrDefault(a.getCreatedBy(), ""),
            a.getFamilyId(),
            null,
            a.getTitle(),
            a.getDescription(),
            coverId,
            coverUrl,
            a.getVisibility(),
            photoCount,
            videoCount,
            manage,
            manage,
            a.getCreatedAt()
        );
    }

    private List<AlbumMediaItem> mapAlbumMediaItems(
        List<AlbumMedia> list,
        Map<Long, MemoryAlbum> albumMap,
        Long viewerId,
        Map<Long, FamilyMember> memberships
    ) {
        if (list.isEmpty() || mediaFileRepository == null || mediaStorageService == null) return List.of();
        Set<Long> fileIds = list.stream().map(AlbumMedia::getMediaFileId).collect(Collectors.toSet());
        Map<Long, MediaFile> filesById = new HashMap<>();
        mediaFileRepository.findAllById(fileIds).forEach(mf -> {
            if (mf.getDeletedAt() == null) filesById.put(mf.getId(), mf);
        });
        Map<Long, String> names = userRepository.findAllById(
            list.stream().map(AlbumMedia::getUploadedBy).collect(Collectors.toSet())
        ).stream().collect(Collectors.toMap(User::getId, User::getFullName));

        return list.stream().map(am -> {
            MediaFile mf = filesById.get(am.getMediaFileId());
            MemoryAlbum alb = albumMap.get(am.getAlbumId());
            if (mf == null || alb == null) return null;
            MediaStorageService.MediaItem signed = mediaStorageService.buildSignedItemForMedia(mf);
            boolean manage = canManageMediaItem(alb, am, viewerId, memberships);
            return new AlbumMediaItem(
                am.getId(),
                am.getAlbumId(),
                alb.getTitle(),
                alb.getVisibility(),
                am.getFamilyId(),
                mf.getId(),
                am.getUploadedBy(),
                names.getOrDefault(am.getUploadedBy(), ""),
                mf.getOriginalName(),
                mf.getMimeType(),
                mf.getFileSize(),
                mf.getMediaType(),
                signed.signedUrl(),
                signed.expiresAt(),
                am.getTitle(),
                am.getCaption(),
                am.getTakenDate(),
                am.getLocationName(),
                am.getEventId(),
                parseIdList(am.getTaggedUserIdsJson()),
                manage,
                manage,
                am.getCreatedAt()
            );
        }).filter(Objects::nonNull).toList();
    }

    private MemoryItem toStoryItem(
        Memory m,
        Long viewerId,
        Map<Long, FamilyMember> memberships,
        Map<Long, String> names
    ) {
        return new MemoryItem(
            m.getId(),
            m.getCreatedBy(),
            names.getOrDefault(m.getCreatedBy(), ""),
            m.getFamilyId(),
            null,
            m.getAlbumId(),
            m.getEventId(),
            m.getTitle(),
            m.getContent(),
            m.getMemoryDate(),
            m.getLocationName(),
            parseIdList(m.getTaggedUserIdsJson()),
            m.getVisibility(),
            List.of(),
            canEditStory(m, viewerId, memberships),
            canDeleteStory(m, viewerId, memberships),
            m.getCreatedAt(),
            m.getUpdatedAt()
        );
    }

    private FamilyMember requireActiveFamilyMember(Long familyId, Long userId) {
        return familyMemberRepository.findByFamilyIdAndUserIdAndStatus(familyId, userId, "ACTIVE")
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN, "You are not a member of this family."));
    }

    private String normalizeVisibility(String raw) {
        if (raw == null || raw.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Visibility is required.");
        }
        String v = raw.trim().toUpperCase();
        if (!VALID_VISIBILITIES.contains(v)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Only FAMILY and PRIVATE privacy modes are supported.");
        }
        return v;
    }

    private String trimToNull(String value) {
        if (value == null) return null;
        String t = value.trim();
        return t.isEmpty() ? null : t;
    }
}
