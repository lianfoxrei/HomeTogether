package com.hometogether.genealogy.service;

import com.hometogether.audit.service.AuditService;
import com.hometogether.auth.dto.AuthDtos.MessageResponse;
import com.hometogether.auth.entity.User;
import com.hometogether.auth.repository.UserRepository;
import com.hometogether.auth.security.CurrentUser;
import com.hometogether.family.entity.Family;
import com.hometogether.family.repository.FamilyRepository;
import com.hometogether.genealogy.dto.GenealogyDtos.PersonItem;
import com.hometogether.genealogy.entity.Genealogy;
import com.hometogether.genealogy.entity.GenealogyCategory;
import com.hometogether.genealogy.entity.GenealogyEvent;
import com.hometogether.genealogy.entity.GenealogyFamily;
import com.hometogether.genealogy.entity.GenealogyLibraryAlbum;
import com.hometogether.genealogy.entity.GenealogyLibraryItem;
import com.hometogether.genealogy.entity.GenealogyPerson;
import com.hometogether.genealogy.entity.GenealogyPost;
import com.hometogether.genealogy.entity.GenealogyTrashItem;
import com.hometogether.genealogy.repository.GenealogyCategoryRepository;
import com.hometogether.genealogy.repository.GenealogyEventRepository;
import com.hometogether.genealogy.repository.GenealogyFamilyRepository;
import com.hometogether.genealogy.repository.GenealogyLibraryAlbumRepository;
import com.hometogether.genealogy.repository.GenealogyLibraryItemRepository;
import com.hometogether.genealogy.repository.GenealogyPersonRepository;
import com.hometogether.genealogy.repository.GenealogyPostRepository;
import com.hometogether.genealogy.repository.GenealogyRepository;
import com.hometogether.genealogy.repository.GenealogyTrashItemRepository;
import com.hometogether.genealogy.service.GenealogyGovernanceExtraService.GenealogyEventItem;
import com.hometogether.memory.service.MediaStorageService;
import com.hometogether.user.entity.GenealogyFamilyMember;
import com.hometogether.user.repository.GenealogyFamilyMemberRepository;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class GenealogyPortalService {

    public record CategoryRequest(
        @NotBlank @Size(min = 1, max = 150) String name,
        @Size(max = 500) String description,
        Integer sortOrder
    ) {}

    public record CategoryItem(
        Long id,
        String name,
        String description,
        int sortOrder,
        long postCount,
        Long createdBy,
        Instant createdAt
    ) {}

    public record PostRequest(
        Long categoryId,
        @NotBlank @Size(min = 1, max = 255) String title,
        @Size(max = 500) String summary,
        @NotBlank String content,
        String status,
        Boolean pinned
    ) {}

    public record PostItem(
        Long id,
        Long categoryId,
        String categoryName,
        String title,
        String summary,
        String content,
        String coverUrl,
        String status,
        boolean pinned,
        Long createdBy,
        String authorName,
        Instant createdAt,
        Instant updatedAt
    ) {}

    public record UpdateEventRequest(
        @Size(min = 1, max = 200) String title,
        String description,
        @Size(max = 50) String eventType,
        LocalDate eventDate,
        @Size(max = 255) String location
    ) {}

    public record LibraryAlbumRequest(
        @NotBlank @Size(min = 1, max = 200) String title,
        @Size(max = 1000) String description,
        @Size(max = 1000) String coverUrl
    ) {}

    public record LibraryAlbumDto(
        Long id,
        String title,
        String description,
        String coverUrl,
        long itemCount,
        Long createdBy,
        Instant createdAt
    ) {}

    public record AddLibraryUrlRequest(
        Long albumId,
        @NotBlank @Size(min = 1, max = 200) String title,
        @Size(max = 500) String caption,
        @NotBlank @Size(max = 1000) String mediaUrl,
        String mediaType,
        LocalDate takenDate
    ) {}

    public record SetAvatarUrlRequest(
        @NotBlank @Size(max = 1000) String imageUrl
    ) {}

    public record UpdateLibraryItemRequest(
        @Size(min = 1, max = 200) String title,
        @Size(max = 500) String caption,
        LocalDate takenDate
    ) {}

    public record LibraryItemDto(
        Long id,
        Long albumId,
        Long mediaFileId,
        String title,
        String caption,
        String mediaType,
        String mediaUrl,
        LocalDate takenDate,
        Long uploadedBy,
        String uploaderName,
        Instant createdAt
    ) {}

    public record GenealogyMemberAccountItem(
        Long userId,
        String fullName,
        String username,
        String avatarUrl,
        Long familyId,
        String familyName,
        String role,
        boolean isOwner,
        boolean isRepresentative,
        Instant assignedAt
    ) {}

    private final GenealogyRepository genealogyRepository;
    private final GenealogyFamilyRepository genealogyFamilyRepository;
    private final GenealogyFamilyMemberRepository genealogyFamilyMemberRepository;
    private final GenealogyCategoryRepository categoryRepository;
    private final GenealogyPostRepository postRepository;
    private final GenealogyLibraryItemRepository libraryRepository;
    private final GenealogyEventRepository eventRepository;
    private final GenealogyPersonRepository personRepository;
    private final UserRepository userRepository;
    private final FamilyRepository familyRepository;
    private final MediaStorageService mediaStorageService;
    private final AuditService auditService;

    @Autowired(required = false)
    private GenealogyLibraryAlbumRepository albumRepository;

    @Autowired(required = false)
    private GenealogyTrashItemRepository trashRepository;

    private void recordTrash(Long genealogyId, String entityType, Long entityId, Long actorId, String label) {
        if (trashRepository == null) return;
        Instant now = Instant.now();
        GenealogyTrashItem trash = new GenealogyTrashItem();
        trash.setGenealogyId(genealogyId);
        trash.setEntityType(entityType);
        trash.setEntityId(entityId);
        trash.setDeletedBy(actorId);
        trash.setDeleteReason(trimToNull(label));
        trash.setDeletedAt(now);
        trash.setExpiresAt(now.plus(30, java.time.temporal.ChronoUnit.DAYS));
        trashRepository.save(trash);
    }

    public GenealogyPortalService(
        GenealogyRepository genealogyRepository,
        GenealogyFamilyRepository genealogyFamilyRepository,
        GenealogyFamilyMemberRepository genealogyFamilyMemberRepository,
        GenealogyCategoryRepository categoryRepository,
        GenealogyPostRepository postRepository,
        GenealogyLibraryItemRepository libraryRepository,
        GenealogyEventRepository eventRepository,
        GenealogyPersonRepository personRepository,
        UserRepository userRepository,
        FamilyRepository familyRepository,
        MediaStorageService mediaStorageService,
        AuditService auditService
    ) {
        this.genealogyRepository = genealogyRepository;
        this.genealogyFamilyRepository = genealogyFamilyRepository;
        this.genealogyFamilyMemberRepository = genealogyFamilyMemberRepository;
        this.categoryRepository = categoryRepository;
        this.postRepository = postRepository;
        this.libraryRepository = libraryRepository;
        this.eventRepository = eventRepository;
        this.personRepository = personRepository;
        this.userRepository = userRepository;
        this.familyRepository = familyRepository;
        this.mediaStorageService = mediaStorageService;
        this.auditService = auditService;
    }

    // ==================== CATEGORIES (OWNER / ADMIN write, all members read) ====================

    @Transactional(readOnly = true)
    public List<CategoryItem> listCategories(CurrentUser currentUser, Long genealogyId) {
        requireReadRole(currentUser.userId(), genealogyId);
        return categoryRepository.findAllByGenealogyIdAndDeletedAtIsNullOrderBySortOrderAscIdAsc(genealogyId).stream()
            .map(c -> new CategoryItem(
                c.getId(),
                c.getName(),
                c.getDescription(),
                c.getSortOrder(),
                postRepository.countByGenealogyIdAndCategoryIdAndDeletedAtIsNull(genealogyId, c.getId()),
                c.getCreatedBy(),
                c.getCreatedAt()
            ))
            .toList();
    }

    @Transactional
    public CategoryItem createCategory(CurrentUser currentUser, Long genealogyId, CategoryRequest req) {
        requireAdminOrOwner(currentUser.userId(), genealogyId, "Only Genealogy OWNER or representative ADMIN can manage categories.");
        GenealogyCategory c = new GenealogyCategory();
        c.setGenealogyId(genealogyId);
        c.setName(req.name().trim());
        c.setDescription(trimToNull(req.description()));
        c.setSortOrder(req.sortOrder() != null ? req.sortOrder() : 0);
        c.setCreatedBy(currentUser.userId());
        c = categoryRepository.save(c);
        auditService.log(currentUser.userId(), "GENEALOGY", genealogyId, "GENEALOGY_CATEGORY_CREATED", "GENEALOGY_CATEGORY", c.getId(), null, null, "SUCCESS", c.getName());
        return new CategoryItem(c.getId(), c.getName(), c.getDescription(), c.getSortOrder(), 0L, c.getCreatedBy(), c.getCreatedAt());
    }

    @Transactional
    public CategoryItem updateCategory(CurrentUser currentUser, Long genealogyId, Long categoryId, CategoryRequest req) {
        requireAdminOrOwner(currentUser.userId(), genealogyId, "Only Genealogy OWNER or representative ADMIN can manage categories.");
        GenealogyCategory c = categoryRepository.findByIdAndGenealogyIdAndDeletedAtIsNull(categoryId, genealogyId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Category not found."));
        c.setName(req.name().trim());
        c.setDescription(trimToNull(req.description()));
        if (req.sortOrder() != null) c.setSortOrder(req.sortOrder());
        c = categoryRepository.save(c);
        long count = postRepository.countByGenealogyIdAndCategoryIdAndDeletedAtIsNull(genealogyId, c.getId());
        auditService.log(currentUser.userId(), "GENEALOGY", genealogyId, "GENEALOGY_CATEGORY_UPDATED", "GENEALOGY_CATEGORY", c.getId(), null, null, "SUCCESS", c.getName());
        return new CategoryItem(c.getId(), c.getName(), c.getDescription(), c.getSortOrder(), count, c.getCreatedBy(), c.getCreatedAt());
    }

    @Transactional
    public MessageResponse deleteCategory(CurrentUser currentUser, Long genealogyId, Long categoryId) {
        requireAdminOrOwner(currentUser.userId(), genealogyId, "Only Genealogy OWNER or representative ADMIN can delete categories.");
        GenealogyCategory c = categoryRepository.findByIdAndGenealogyIdAndDeletedAtIsNull(categoryId, genealogyId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Category not found."));
        c.setDeletedAt(Instant.now());
        categoryRepository.save(c);
        recordTrash(genealogyId, "CATEGORY", c.getId(), currentUser.userId(), c.getName());
        auditService.log(currentUser.userId(), "GENEALOGY", genealogyId, "GENEALOGY_CATEGORY_DELETED", "GENEALOGY_CATEGORY", c.getId(), null, null, "SUCCESS", c.getName());
        return new MessageResponse("Category deleted and moved to trash (30 days).");
    }

    // ==================== POSTS (EDITOR+ create/edit, OWNER/ADMIN delete) ====================

    @Transactional(readOnly = true)
    public List<PostItem> listPosts(CurrentUser currentUser, Long genealogyId, Long categoryId) {
        String role = requireReadRole(currentUser.userId(), genealogyId);
        boolean canSeeDrafts = !"VIEWER".equals(role);
        List<GenealogyPost> posts = postRepository.findAllByGenealogyIdAndDeletedAtIsNullOrderByPinnedDescCreatedAtDescIdDesc(genealogyId);
        Map<Long, String> catNames = categoryRepository.findAllByGenealogyIdAndDeletedAtIsNullOrderBySortOrderAscIdAsc(genealogyId).stream()
            .collect(Collectors.toMap(GenealogyCategory::getId, GenealogyCategory::getName));
        Set<Long> authorIds = posts.stream().map(GenealogyPost::getCreatedBy).collect(Collectors.toSet());
        Map<Long, String> authorNames = userRepository.findAllById(authorIds).stream()
            .collect(Collectors.toMap(User::getId, User::getFullName));

        return posts.stream()
            .filter(p -> canSeeDrafts || "PUBLISHED".equals(p.getStatus()))
            .filter(p -> categoryId == null || Objects.equals(p.getCategoryId(), categoryId))
            .map(p -> toPostItem(p, catNames, authorNames))
            .toList();
    }

    @Transactional
    public PostItem createPost(CurrentUser currentUser, Long genealogyId, PostRequest req) {
        requireEditRole(currentUser.userId(), genealogyId);
        if (req.categoryId() != null) {
            categoryRepository.findByIdAndGenealogyIdAndDeletedAtIsNull(req.categoryId(), genealogyId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Category not found in this genealogy."));
        }
        GenealogyPost p = new GenealogyPost();
        p.setGenealogyId(genealogyId);
        p.setCategoryId(req.categoryId());
        p.setTitle(req.title().trim());
        p.setSummary(trimToNull(req.summary()));
        p.setContent(req.content().trim());
        p.setStatus("DRAFT".equalsIgnoreCase(req.status()) ? "DRAFT" : "PUBLISHED");
        p.setPinned(Boolean.TRUE.equals(req.pinned()));
        p.setCreatedBy(currentUser.userId());
        p = postRepository.save(p);
        auditService.log(currentUser.userId(), "GENEALOGY", genealogyId, "GENEALOGY_POST_CREATED", "GENEALOGY_POST", p.getId(), null, null, "SUCCESS", p.getTitle());
        return mapSinglePost(genealogyId, p);
    }

    @Transactional
    public PostItem updatePost(CurrentUser currentUser, Long genealogyId, Long postId, PostRequest req) {
        requireEditRole(currentUser.userId(), genealogyId);
        GenealogyPost p = postRepository.findByIdAndGenealogyIdAndDeletedAtIsNull(postId, genealogyId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Post not found."));
        if (req.categoryId() != null) {
            categoryRepository.findByIdAndGenealogyIdAndDeletedAtIsNull(req.categoryId(), genealogyId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Category not found in this genealogy."));
        }
        p.setCategoryId(req.categoryId());
        p.setTitle(req.title().trim());
        p.setSummary(trimToNull(req.summary()));
        p.setContent(req.content().trim());
        if (req.status() != null) {
            p.setStatus("DRAFT".equalsIgnoreCase(req.status()) ? "DRAFT" : "PUBLISHED");
        }
        if (req.pinned() != null) {
            p.setPinned(req.pinned());
        }
        p = postRepository.save(p);
        auditService.log(currentUser.userId(), "GENEALOGY", genealogyId, "GENEALOGY_POST_UPDATED", "GENEALOGY_POST", p.getId(), null, null, "SUCCESS", p.getTitle());
        return mapSinglePost(genealogyId, p);
    }

    @Transactional
    public PostItem uploadPostCover(CurrentUser currentUser, Long genealogyId, Long postId, MultipartFile file) {
        requireEditRole(currentUser.userId(), genealogyId);
        GenealogyPost p = postRepository.findByIdAndGenealogyIdAndDeletedAtIsNull(postId, genealogyId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Post not found."));
        MediaStorageService.MediaItem uploaded = mediaStorageService.uploadReceiptImage(currentUser.userId(), postId, file);
        p.setCoverMediaId(uploaded.id());
        p = postRepository.save(p);
        return mapSinglePost(genealogyId, p);
    }

    @Transactional
    public MessageResponse deletePost(CurrentUser currentUser, Long genealogyId, Long postId) {
        requireAdminOrOwner(currentUser.userId(), genealogyId, "Only Genealogy OWNER or representative ADMIN can delete posts.");
        GenealogyPost p = postRepository.findByIdAndGenealogyIdAndDeletedAtIsNull(postId, genealogyId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Post not found."));
        p.setDeletedAt(Instant.now());
        postRepository.save(p);
        recordTrash(genealogyId, "POST", p.getId(), currentUser.userId(), p.getTitle());
        auditService.log(currentUser.userId(), "GENEALOGY", genealogyId, "GENEALOGY_POST_DELETED", "GENEALOGY_POST", p.getId(), null, null, "SUCCESS", p.getTitle());
        return new MessageResponse("Post deleted and moved to trash (30 days).");
    }

    // ==================== EVENTS (EDIT / DELETE extension) ====================

    @Transactional
    public GenealogyEventItem updateEvent(CurrentUser currentUser, Long genealogyId, Long eventId, UpdateEventRequest req) {
        requireEditRole(currentUser.userId(), genealogyId);
        GenealogyEvent ev = eventRepository.findByIdAndGenealogyIdAndDeletedAtIsNull(eventId, genealogyId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Event not found."));
        if (req.title() != null && !req.title().isBlank()) ev.setTitle(req.title().trim());
        if (req.description() != null) ev.setDescription(trimToNull(req.description()));
        if (req.eventType() != null && !req.eventType().isBlank()) ev.setEventType(req.eventType().trim().toUpperCase());
        if (req.eventDate() != null) ev.setEventDate(req.eventDate());
        if (req.location() != null) ev.setLocation(trimToNull(req.location()));
        ev = eventRepository.save(ev);
        auditService.log(currentUser.userId(), "GENEALOGY", genealogyId, "GENEALOGY_EVENT_UPDATED", "GENEALOGY_EVENT", ev.getId(), null, null, "SUCCESS", ev.getTitle());
        return new GenealogyEventItem(ev.getId(), ev.getTitle(), ev.getDescription(), ev.getEventType(), ev.getEventDate(), ev.getLocation(), ev.getCreatedBy(), ev.getCreatedAt());
    }

    @Transactional
    public MessageResponse deleteEvent(CurrentUser currentUser, Long genealogyId, Long eventId) {
        requireAdminOrOwner(currentUser.userId(), genealogyId, "Only Genealogy OWNER or representative ADMIN can delete events.");
        GenealogyEvent ev = eventRepository.findByIdAndGenealogyIdAndDeletedAtIsNull(eventId, genealogyId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Event not found."));
        ev.setDeletedAt(Instant.now());
        eventRepository.save(ev);
        recordTrash(genealogyId, "EVENT", ev.getId(), currentUser.userId(), ev.getTitle());
        auditService.log(currentUser.userId(), "GENEALOGY", genealogyId, "GENEALOGY_EVENT_DELETED", "GENEALOGY_EVENT", ev.getId(), null, null, "SUCCESS", ev.getTitle());
        return new MessageResponse("Event deleted and moved to trash (30 days).");
    }

    // ==================== LIBRARY ALBUMS & MEDIA (EDITOR+ upload/edit, OWNER/ADMIN delete) ====================

    @Transactional(readOnly = true)
    public List<LibraryAlbumDto> listLibraryAlbums(CurrentUser currentUser, Long genealogyId) {
        requireReadRole(currentUser.userId(), genealogyId);
        if (albumRepository == null) return List.of();
        return albumRepository.findAllByGenealogyIdAndDeletedAtIsNullOrderByCreatedAtDescIdDesc(genealogyId).stream()
            .map(a -> toAlbumDto(a, libraryRepository.countByAlbumIdAndDeletedAtIsNull(a.getId())))
            .toList();
    }

    @Transactional
    public LibraryAlbumDto createLibraryAlbum(CurrentUser currentUser, Long genealogyId, LibraryAlbumRequest req) {
        requireEditRole(currentUser.userId(), genealogyId);
        String cleanCover = validateOptionalHttpUrl(req.coverUrl());
        GenealogyLibraryAlbum album = new GenealogyLibraryAlbum();
        album.setGenealogyId(genealogyId);
        album.setTitle(req.title().trim());
        album.setDescription(trimToNull(req.description()));
        album.setCoverUrl(cleanCover);
        album.setCreatedBy(currentUser.userId());
        album = albumRepository.save(album);
        auditService.log(currentUser.userId(), "GENEALOGY", genealogyId, "GENEALOGY_ALBUM_CREATED", "GENEALOGY_ALBUM", album.getId(), null, null, "SUCCESS", album.getTitle());
        return toAlbumDto(album, 0L);
    }

    @Transactional
    public LibraryAlbumDto updateLibraryAlbum(CurrentUser currentUser, Long genealogyId, Long albumId, LibraryAlbumRequest req) {
        requireEditRole(currentUser.userId(), genealogyId);
        GenealogyLibraryAlbum album = albumRepository.findByIdAndGenealogyIdAndDeletedAtIsNull(albumId, genealogyId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Album not found."));
        album.setTitle(req.title().trim());
        album.setDescription(trimToNull(req.description()));
        if (req.coverUrl() != null) {
            String cleanCover = validateOptionalHttpUrl(req.coverUrl());
            album.setCoverUrl(cleanCover);
            if (cleanCover != null) {
                album.setCoverMediaId(null);
            }
        }
        album = albumRepository.save(album);
        long count = libraryRepository.countByAlbumIdAndDeletedAtIsNull(album.getId());
        auditService.log(currentUser.userId(), "GENEALOGY", genealogyId, "GENEALOGY_ALBUM_UPDATED", "GENEALOGY_ALBUM", album.getId(), null, null, "SUCCESS", album.getTitle());
        return toAlbumDto(album, count);
    }

    @Transactional
    public LibraryAlbumDto uploadLibraryAlbumCover(CurrentUser currentUser, Long genealogyId, Long albumId, MultipartFile file) {
        requireEditRole(currentUser.userId(), genealogyId);
        GenealogyLibraryAlbum album = albumRepository.findByIdAndGenealogyIdAndDeletedAtIsNull(albumId, genealogyId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Album not found."));
        MediaStorageService.MediaItem uploaded = mediaStorageService.uploadReceiptImage(currentUser.userId(), albumId, file);
        album.setCoverMediaId(uploaded.id());
        album.setCoverUrl(null);
        album = albumRepository.save(album);
        long count = libraryRepository.countByAlbumIdAndDeletedAtIsNull(album.getId());
        return toAlbumDto(album, count);
    }

    @Transactional
    public MessageResponse deleteLibraryAlbum(CurrentUser currentUser, Long genealogyId, Long albumId) {
        requireAdminOrOwner(currentUser.userId(), genealogyId, "Only Genealogy OWNER or representative ADMIN can delete albums.");
        GenealogyLibraryAlbum album = albumRepository.findByIdAndGenealogyIdAndDeletedAtIsNull(albumId, genealogyId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Album not found."));
        Instant now = Instant.now();
        album.setDeletedAt(now);
        albumRepository.save(album);
        recordTrash(genealogyId, "ALBUM", album.getId(), currentUser.userId(), album.getTitle());
        List<GenealogyLibraryItem> items = libraryRepository.findAllByGenealogyIdAndAlbumIdAndDeletedAtIsNullOrderByCreatedAtDescIdDesc(genealogyId, albumId);
        for (GenealogyLibraryItem item : items) {
            item.setDeletedAt(now);
            libraryRepository.save(item);
        }
        auditService.log(currentUser.userId(), "GENEALOGY", genealogyId, "GENEALOGY_ALBUM_DELETED", "GENEALOGY_ALBUM", album.getId(), null, null, "SUCCESS", album.getTitle());
        return new MessageResponse("Album deleted and moved to trash (30 days).");
    }

    @Transactional(readOnly = true)
    public List<LibraryItemDto> listLibrary(CurrentUser currentUser, Long genealogyId, Long albumId) {
        requireReadRole(currentUser.userId(), genealogyId);
        List<GenealogyLibraryItem> items = albumId != null
            ? libraryRepository.findAllByGenealogyIdAndAlbumIdAndDeletedAtIsNullOrderByCreatedAtDescIdDesc(genealogyId, albumId)
            : libraryRepository.findAllByGenealogyIdAndDeletedAtIsNullOrderByCreatedAtDescIdDesc(genealogyId);
        Set<Long> uploaderIds = items.stream().map(GenealogyLibraryItem::getUploadedBy).collect(Collectors.toSet());
        Map<Long, String> names = userRepository.findAllById(uploaderIds).stream()
            .collect(Collectors.toMap(User::getId, User::getFullName));
        return items.stream()
            .map(i -> new LibraryItemDto(
                i.getId(),
                i.getAlbumId(),
                i.getMediaFileId(),
                i.getTitle(),
                i.getCaption(),
                i.getMediaType(),
                resolveLibraryMediaUrl(i),
                i.getTakenDate(),
                i.getUploadedBy(),
                names.getOrDefault(i.getUploadedBy(), "Member"),
                i.getCreatedAt()
            ))
            .toList();
    }

    @Transactional(readOnly = true)
    public List<LibraryItemDto> listLibrary(CurrentUser currentUser, Long genealogyId) {
        return listLibrary(currentUser, genealogyId, null);
    }

    @Transactional
    public LibraryItemDto uploadLibraryItem(
        CurrentUser currentUser,
        Long genealogyId,
        MultipartFile file,
        Long albumId,
        String title,
        String caption,
        LocalDate takenDate
    ) {
        requireEditRole(currentUser.userId(), genealogyId);
        if (albumId != null && albumRepository != null) {
            albumRepository.findByIdAndGenealogyIdAndDeletedAtIsNull(albumId, genealogyId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Album not found in this genealogy."));
        }
        MediaStorageService.MediaItem uploaded = mediaStorageService.uploadAlbumFile(currentUser.userId(), genealogyId, file);
        GenealogyLibraryItem item = new GenealogyLibraryItem();
        item.setGenealogyId(genealogyId);
        item.setAlbumId(albumId);
        item.setMediaFileId(uploaded.id());
        item.setTitle((title == null || title.isBlank()) ? uploaded.originalName() : title.trim());
        item.setCaption(trimToNull(caption));
        item.setMediaType(uploaded.mediaType());
        item.setTakenDate(takenDate);
        item.setUploadedBy(currentUser.userId());
        item = libraryRepository.save(item);
        auditService.log(currentUser.userId(), "GENEALOGY", genealogyId, "GENEALOGY_LIBRARY_UPLOADED", "GENEALOGY_LIBRARY", item.getId(), null, null, "SUCCESS", item.getTitle());
        String uploaderName = userRepository.findById(currentUser.userId()).map(User::getFullName).orElse("Member");
        return new LibraryItemDto(
            item.getId(), item.getAlbumId(), item.getMediaFileId(), item.getTitle(), item.getCaption(),
            item.getMediaType(), uploaded.signedUrl(), item.getTakenDate(),
            item.getUploadedBy(), uploaderName, item.getCreatedAt()
        );
    }

    @Transactional
    public LibraryItemDto addLibraryItemByUrl(CurrentUser currentUser, Long genealogyId, AddLibraryUrlRequest req) {
        requireEditRole(currentUser.userId(), genealogyId);
        if (req.albumId() != null && albumRepository != null) {
            albumRepository.findByIdAndGenealogyIdAndDeletedAtIsNull(req.albumId(), genealogyId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Album not found in this genealogy."));
        }
        String cleanUrl = validateRequiredHttpUrl(req.mediaUrl());
        String type = "VIDEO".equalsIgnoreCase(req.mediaType()) ? "VIDEO" : "IMAGE";
        GenealogyLibraryItem item = new GenealogyLibraryItem();
        item.setGenealogyId(genealogyId);
        item.setAlbumId(req.albumId());
        item.setExternalUrl(cleanUrl);
        item.setTitle(req.title().trim());
        item.setCaption(trimToNull(req.caption()));
        item.setMediaType(type);
        item.setTakenDate(req.takenDate());
        item.setUploadedBy(currentUser.userId());
        item = libraryRepository.save(item);
        auditService.log(currentUser.userId(), "GENEALOGY", genealogyId, "GENEALOGY_LIBRARY_UPLOADED", "GENEALOGY_LIBRARY", item.getId(), null, null, "SUCCESS", item.getTitle());
        String uploaderName = userRepository.findById(currentUser.userId()).map(User::getFullName).orElse("Member");
        return new LibraryItemDto(
            item.getId(), item.getAlbumId(), null, item.getTitle(), item.getCaption(),
            item.getMediaType(), cleanUrl, item.getTakenDate(),
            item.getUploadedBy(), uploaderName, item.getCreatedAt()
        );
    }

    @Transactional
    public LibraryItemDto updateLibraryItem(CurrentUser currentUser, Long genealogyId, Long itemId, UpdateLibraryItemRequest req) {
        requireEditRole(currentUser.userId(), genealogyId);
        GenealogyLibraryItem item = libraryRepository.findByIdAndGenealogyIdAndDeletedAtIsNull(itemId, genealogyId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Library item not found."));
        if (req.title() != null && !req.title().isBlank()) item.setTitle(req.title().trim());
        if (req.caption() != null) item.setCaption(trimToNull(req.caption()));
        if (req.takenDate() != null) item.setTakenDate(req.takenDate());
        item = libraryRepository.save(item);
        auditService.log(currentUser.userId(), "GENEALOGY", genealogyId, "GENEALOGY_LIBRARY_UPDATED", "GENEALOGY_LIBRARY", item.getId(), null, null, "SUCCESS", item.getTitle());
        String uploaderName = userRepository.findById(item.getUploadedBy()).map(User::getFullName).orElse("Member");
        return new LibraryItemDto(
            item.getId(), item.getAlbumId(), item.getMediaFileId(), item.getTitle(), item.getCaption(),
            item.getMediaType(), resolveLibraryMediaUrl(item),
            item.getTakenDate(), item.getUploadedBy(), uploaderName, item.getCreatedAt()
        );
    }

    @Transactional
    public MessageResponse deleteLibraryItem(CurrentUser currentUser, Long genealogyId, Long itemId) {
        requireAdminOrOwner(currentUser.userId(), genealogyId, "Only Genealogy OWNER or representative ADMIN can delete library items.");
        GenealogyLibraryItem item = libraryRepository.findByIdAndGenealogyIdAndDeletedAtIsNull(itemId, genealogyId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Library item not found."));
        item.setDeletedAt(Instant.now());
        libraryRepository.save(item);
        recordTrash(genealogyId, "LIBRARY_ITEM", item.getId(), currentUser.userId(), item.getTitle());
        auditService.log(currentUser.userId(), "GENEALOGY", genealogyId, "GENEALOGY_LIBRARY_DELETED", "GENEALOGY_LIBRARY", item.getId(), null, null, "SUCCESS", item.getTitle());
        return new MessageResponse("Library item deleted and moved to trash (30 days).");
    }

    @Transactional
    public PersonItem uploadPersonAvatar(CurrentUser currentUser, Long genealogyId, Long personId, MultipartFile file) {
        requireEditRole(currentUser.userId(), genealogyId);
        GenealogyPerson p = personRepository.findByIdAndGenealogyIdAndDeletedAtIsNull(personId, genealogyId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Person not found."));
        MediaStorageService.MediaItem uploaded = mediaStorageService.uploadReceiptImage(currentUser.userId(), personId, file);
        p.setAvatarMediaId(uploaded.id());
        p.setAvatarExternalUrl(null);
        p = personRepository.save(p);
        auditService.log(currentUser.userId(), "GENEALOGY", genealogyId, "GENEALOGY_PERSON_UPDATED", "GENEALOGY_PERSON", p.getId(), null, null, "SUCCESS", p.getFullName());
        return new PersonItem(
            p.getId(), p.getFullName(), p.getAlternateName(), p.getGender(), p.getBirthOrder(),
            p.getBirthDate(), p.getLunarBirthDate(), p.getDeathDate(), p.getLunarDeathDate(),
            p.getBirthPlace(), p.getDeathPlace(), p.getBurialPlace(),
            p.getOccupation(), p.getPhone(), p.getAddress(), p.getBiography(), uploaded.signedUrl(), p.isLiving()
        );
    }

    @Transactional
    public PersonItem setPersonAvatarByUrl(CurrentUser currentUser, Long genealogyId, Long personId, SetAvatarUrlRequest req) {
        requireEditRole(currentUser.userId(), genealogyId);
        GenealogyPerson p = personRepository.findByIdAndGenealogyIdAndDeletedAtIsNull(personId, genealogyId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Person not found."));
        String cleanUrl = validateRequiredHttpUrl(req.imageUrl());
        p.setAvatarExternalUrl(cleanUrl);
        p.setAvatarMediaId(null);
        p = personRepository.save(p);
        auditService.log(currentUser.userId(), "GENEALOGY", genealogyId, "GENEALOGY_PERSON_UPDATED", "GENEALOGY_PERSON", p.getId(), null, null, "SUCCESS", p.getFullName());
        return new PersonItem(
            p.getId(), p.getFullName(), p.getAlternateName(), p.getGender(), p.getBirthOrder(),
            p.getBirthDate(), p.getLunarBirthDate(), p.getDeathDate(), p.getLunarDeathDate(),
            p.getBirthPlace(), p.getDeathPlace(), p.getBurialPlace(),
            p.getOccupation(), p.getPhone(), p.getAddress(), p.getBiography(), cleanUrl, p.isLiving()
        );
    }

    private LibraryAlbumDto toAlbumDto(GenealogyLibraryAlbum a, long itemCount) {
        String cover = a.getCoverUrl();
        if ((cover == null || cover.isBlank()) && a.getCoverMediaId() != null) {
            cover = mediaStorageService.buildSignedUrlForMedia(a.getCoverMediaId());
        }
        return new LibraryAlbumDto(a.getId(), a.getTitle(), a.getDescription(), cover, itemCount, a.getCreatedBy(), a.getCreatedAt());
    }

    private String resolveLibraryMediaUrl(GenealogyLibraryItem item) {
        if (item.getExternalUrl() != null && !item.getExternalUrl().isBlank()) {
            return item.getExternalUrl();
        }
        return item.getMediaFileId() == null ? null : mediaStorageService.buildSignedUrlForMedia(item.getMediaFileId());
    }

    private static String validateOptionalHttpUrl(String raw) {
        String clean = trimToNull(raw);
        if (clean == null) return null;
        return validateRequiredHttpUrl(clean);
    }

    private static String validateRequiredHttpUrl(String raw) {
        String clean = trimToNull(raw);
        if (clean == null || (!clean.startsWith("https://") && !clean.startsWith("http://"))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Image/Video URL must start with http:// or https://");
        }
        return clean;
    }

    // ==================== GENEALOGY ACCOUNT MEMBERS ====================

    @Transactional(readOnly = true)
    public List<GenealogyMemberAccountItem> listAccountMembers(CurrentUser currentUser, Long genealogyId) {
        Genealogy g = requireActiveGenealogy(genealogyId);
        requireReadRole(currentUser.userId(), genealogyId);
        List<GenealogyFamily> links = genealogyFamilyRepository.findAllByGenealogyIdAndStatus(genealogyId, "ACTIVE");
        if (links.isEmpty()) return List.of();

        Map<Long, GenealogyFamily> linkById = links.stream().collect(Collectors.toMap(GenealogyFamily::getId, Function.identity()));
        List<Long> familyIds = links.stream().map(GenealogyFamily::getFamilyId).toList();
        Map<Long, String> familyNames = familyRepository.findAllById(familyIds).stream()
            .collect(Collectors.toMap(Family::getId, Family::getName));

        List<GenealogyFamilyMember> memberships = genealogyFamilyMemberRepository
            .findAllByGenealogyFamilyIdInAndStatusOrderByAssignedAtAscIdAsc(links.stream().map(GenealogyFamily::getId).toList(), "ACTIVE");
        Set<Long> userIds = memberships.stream().map(GenealogyFamilyMember::getUserId).collect(Collectors.toSet());
        Map<Long, User> users = userRepository.findAllById(userIds).stream()
            .collect(Collectors.toMap(User::getId, Function.identity()));

        return memberships.stream()
            .map(m -> {
                GenealogyFamily link = linkById.get(m.getGenealogyFamilyId());
                User u = users.get(m.getUserId());
                boolean isOwner = Objects.equals(g.getOwnerUserId(), m.getUserId());
                boolean isRep = link != null && Objects.equals(link.getRepresentativeUserId(), m.getUserId());
                String effectiveRole = isOwner ? "OWNER" : (isRep ? "ADMIN" : m.getRole());
                return new GenealogyMemberAccountItem(
                    m.getUserId(),
                    u != null ? u.getFullName() : "Member",
                    u != null ? u.getUsername() : null,
                    u != null ? MediaStorageService.refreshIfSignedMediaUrl(u.getAvatarUrl()) : null,
                    link != null ? link.getFamilyId() : null,
                    link != null ? familyNames.getOrDefault(link.getFamilyId(), "Family") : "",
                    effectiveRole,
                    isOwner,
                    isRep,
                    m.getAssignedAt()
                );
            })
            .toList();
    }

    // ==================== HELPERS ====================

    private PostItem mapSinglePost(Long genealogyId, GenealogyPost p) {
        Map<Long, String> catNames = p.getCategoryId() == null ? Map.of()
            : categoryRepository.findByIdAndGenealogyIdAndDeletedAtIsNull(p.getCategoryId(), genealogyId)
                .map(c -> Map.of(c.getId(), c.getName())).orElse(Map.of());
        Map<Long, String> authorNames = userRepository.findById(p.getCreatedBy())
            .map(u -> Map.of(u.getId(), u.getFullName())).orElse(Map.of());
        return toPostItem(p, catNames, authorNames);
    }

    private PostItem toPostItem(GenealogyPost p, Map<Long, String> catNames, Map<Long, String> authorNames) {
        return new PostItem(
            p.getId(),
            p.getCategoryId(),
            p.getCategoryId() != null ? catNames.get(p.getCategoryId()) : null,
            p.getTitle(),
            p.getSummary(),
            p.getContent(),
            mediaStorageService.buildSignedUrlForMedia(p.getCoverMediaId()),
            p.getStatus(),
            p.isPinned(),
            p.getCreatedBy(),
            authorNames.getOrDefault(p.getCreatedBy(), "Member"),
            p.getCreatedAt(),
            p.getUpdatedAt()
        );
    }

    private Genealogy requireActiveGenealogy(Long genealogyId) {
        return genealogyRepository.findByIdAndStatusAndDeletedAtIsNull(genealogyId, "ACTIVE")
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Genealogy not found."));
    }

    private String resolveRole(Long userId, Long genealogyId) {
        Genealogy g = requireActiveGenealogy(genealogyId);
        if (Objects.equals(g.getOwnerUserId(), userId)) return "OWNER";
        List<GenealogyFamily> links = genealogyFamilyRepository.findAllByGenealogyIdAndStatus(genealogyId, "ACTIVE");
        if (links.isEmpty()) return null;
        for (GenealogyFamily l : links) {
            if (Objects.equals(l.getRepresentativeUserId(), userId)) return "ADMIN";
        }
        List<GenealogyFamilyMember> memberships = genealogyFamilyMemberRepository
            .findAllByGenealogyFamilyIdInAndUserIdAndStatus(links.stream().map(GenealogyFamily::getId).toList(), userId, "ACTIVE");
        if (memberships.stream().anyMatch(m -> "ADMIN".equals(m.getRole()))) return "ADMIN";
        if (memberships.stream().anyMatch(m -> "EDITOR".equals(m.getRole()))) return "EDITOR";
        if (!memberships.isEmpty()) return "VIEWER";
        return null;
    }

    private String requireReadRole(Long userId, Long genealogyId) {
        String role = resolveRole(userId, genealogyId);
        if (role == null) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You do not have access to this genealogy.");
        }
        return role;
    }

    private void requireEditRole(Long userId, Long genealogyId) {
        String role = requireReadRole(userId, genealogyId);
        if ("VIEWER".equals(role)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "VIEWER members (under 18) have read-only access.");
        }
    }

    private void requireAdminOrOwner(Long userId, Long genealogyId, String message) {
        String role = requireReadRole(userId, genealogyId);
        if (!"OWNER".equals(role) && !"ADMIN".equals(role)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, message);
        }
    }

    private static String trimToNull(String s) {
        if (s == null) return null;
        String t = s.trim();
        return t.isEmpty() ? null : t;
    }
}
