package com.hometogether.genealogy.controller;

import com.hometogether.auth.dto.AuthDtos.MessageResponse;
import com.hometogether.auth.security.CurrentUser;
import com.hometogether.genealogy.dto.GenealogyDtos.PersonItem;
import com.hometogether.genealogy.service.GenealogyGovernanceExtraService.GenealogyEventItem;
import com.hometogether.genealogy.service.GenealogyPortalService;
import com.hometogether.genealogy.service.GenealogyPortalService.*;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/genealogies/{genealogyId}")
public class GenealogyPortalController {

    private final GenealogyPortalService portalService;

    public GenealogyPortalController(GenealogyPortalService portalService) {
        this.portalService = portalService;
    }

    @GetMapping("/categories")
    public List<CategoryItem> listCategories(@AuthenticationPrincipal CurrentUser user, @PathVariable Long genealogyId) {
        return portalService.listCategories(user, genealogyId);
    }

    @PostMapping("/categories")
    @ResponseStatus(HttpStatus.CREATED)
    public CategoryItem createCategory(
        @AuthenticationPrincipal CurrentUser user,
        @PathVariable Long genealogyId,
        @Valid @RequestBody CategoryRequest request
    ) {
        return portalService.createCategory(user, genealogyId, request);
    }

    @PatchMapping("/categories/{categoryId}")
    public CategoryItem updateCategory(
        @AuthenticationPrincipal CurrentUser user,
        @PathVariable Long genealogyId,
        @PathVariable Long categoryId,
        @Valid @RequestBody CategoryRequest request
    ) {
        return portalService.updateCategory(user, genealogyId, categoryId, request);
    }

    @DeleteMapping("/categories/{categoryId}")
    public MessageResponse deleteCategory(
        @AuthenticationPrincipal CurrentUser user,
        @PathVariable Long genealogyId,
        @PathVariable Long categoryId
    ) {
        return portalService.deleteCategory(user, genealogyId, categoryId);
    }

    @GetMapping("/posts")
    public List<PostItem> listPosts(
        @AuthenticationPrincipal CurrentUser user,
        @PathVariable Long genealogyId,
        @RequestParam(required = false) Long categoryId
    ) {
        return portalService.listPosts(user, genealogyId, categoryId);
    }

    @PostMapping("/posts")
    @ResponseStatus(HttpStatus.CREATED)
    public PostItem createPost(
        @AuthenticationPrincipal CurrentUser user,
        @PathVariable Long genealogyId,
        @Valid @RequestBody PostRequest request
    ) {
        return portalService.createPost(user, genealogyId, request);
    }

    @PatchMapping("/posts/{postId}")
    public PostItem updatePost(
        @AuthenticationPrincipal CurrentUser user,
        @PathVariable Long genealogyId,
        @PathVariable Long postId,
        @Valid @RequestBody PostRequest request
    ) {
        return portalService.updatePost(user, genealogyId, postId, request);
    }

    @PostMapping(value = "/posts/{postId}/cover", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public PostItem uploadPostCover(
        @AuthenticationPrincipal CurrentUser user,
        @PathVariable Long genealogyId,
        @PathVariable Long postId,
        @RequestPart("file") MultipartFile file
    ) {
        return portalService.uploadPostCover(user, genealogyId, postId, file);
    }

    @DeleteMapping("/posts/{postId}")
    public MessageResponse deletePost(
        @AuthenticationPrincipal CurrentUser user,
        @PathVariable Long genealogyId,
        @PathVariable Long postId
    ) {
        return portalService.deletePost(user, genealogyId, postId);
    }

    @PatchMapping("/events/{eventId}")
    public GenealogyEventItem updateEvent(
        @AuthenticationPrincipal CurrentUser user,
        @PathVariable Long genealogyId,
        @PathVariable Long eventId,
        @Valid @RequestBody UpdateEventRequest request
    ) {
        return portalService.updateEvent(user, genealogyId, eventId, request);
    }

    @DeleteMapping("/events/{eventId}")
    public MessageResponse deleteEvent(
        @AuthenticationPrincipal CurrentUser user,
        @PathVariable Long genealogyId,
        @PathVariable Long eventId
    ) {
        return portalService.deleteEvent(user, genealogyId, eventId);
    }

    @GetMapping("/library/albums")
    public List<LibraryAlbumDto> listLibraryAlbums(@AuthenticationPrincipal CurrentUser user, @PathVariable Long genealogyId) {
        return portalService.listLibraryAlbums(user, genealogyId);
    }

    @PostMapping("/library/albums")
    @ResponseStatus(HttpStatus.CREATED)
    public LibraryAlbumDto createLibraryAlbum(
        @AuthenticationPrincipal CurrentUser user,
        @PathVariable Long genealogyId,
        @Valid @RequestBody LibraryAlbumRequest request
    ) {
        return portalService.createLibraryAlbum(user, genealogyId, request);
    }

    @PatchMapping("/library/albums/{albumId}")
    public LibraryAlbumDto updateLibraryAlbum(
        @AuthenticationPrincipal CurrentUser user,
        @PathVariable Long genealogyId,
        @PathVariable Long albumId,
        @Valid @RequestBody LibraryAlbumRequest request
    ) {
        return portalService.updateLibraryAlbum(user, genealogyId, albumId, request);
    }

    @PostMapping(value = "/library/albums/{albumId}/cover", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public LibraryAlbumDto uploadLibraryAlbumCover(
        @AuthenticationPrincipal CurrentUser user,
        @PathVariable Long genealogyId,
        @PathVariable Long albumId,
        @RequestPart("file") MultipartFile file
    ) {
        return portalService.uploadLibraryAlbumCover(user, genealogyId, albumId, file);
    }

    @DeleteMapping("/library/albums/{albumId}")
    public MessageResponse deleteLibraryAlbum(
        @AuthenticationPrincipal CurrentUser user,
        @PathVariable Long genealogyId,
        @PathVariable Long albumId
    ) {
        return portalService.deleteLibraryAlbum(user, genealogyId, albumId);
    }

    @GetMapping("/library")
    public List<LibraryItemDto> listLibrary(
        @AuthenticationPrincipal CurrentUser user,
        @PathVariable Long genealogyId,
        @RequestParam(required = false) Long albumId
    ) {
        return portalService.listLibrary(user, genealogyId, albumId);
    }

    @PostMapping(value = "/library", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public LibraryItemDto uploadLibraryItem(
        @AuthenticationPrincipal CurrentUser user,
        @PathVariable Long genealogyId,
        @RequestPart("file") MultipartFile file,
        @RequestParam(required = false) Long albumId,
        @RequestParam(required = false) String title,
        @RequestParam(required = false) String caption,
        @RequestParam(required = false) LocalDate takenDate
    ) {
        return portalService.uploadLibraryItem(user, genealogyId, file, albumId, title, caption, takenDate);
    }

    @PostMapping("/library/url")
    @ResponseStatus(HttpStatus.CREATED)
    public LibraryItemDto addLibraryItemByUrl(
        @AuthenticationPrincipal CurrentUser user,
        @PathVariable Long genealogyId,
        @Valid @RequestBody AddLibraryUrlRequest request
    ) {
        return portalService.addLibraryItemByUrl(user, genealogyId, request);
    }

    @PatchMapping("/persons/{personId}/avatar-url")
    public PersonItem setPersonAvatarByUrl(
        @AuthenticationPrincipal CurrentUser user,
        @PathVariable Long genealogyId,
        @PathVariable Long personId,
        @Valid @RequestBody SetAvatarUrlRequest request
    ) {
        return portalService.setPersonAvatarByUrl(user, genealogyId, personId, request);
    }

    @PatchMapping("/library/{itemId}")
    public LibraryItemDto updateLibraryItem(
        @AuthenticationPrincipal CurrentUser user,
        @PathVariable Long genealogyId,
        @PathVariable Long itemId,
        @Valid @RequestBody UpdateLibraryItemRequest request
    ) {
        return portalService.updateLibraryItem(user, genealogyId, itemId, request);
    }

    @DeleteMapping("/library/{itemId}")
    public MessageResponse deleteLibraryItem(
        @AuthenticationPrincipal CurrentUser user,
        @PathVariable Long genealogyId,
        @PathVariable Long itemId
    ) {
        return portalService.deleteLibraryItem(user, genealogyId, itemId);
    }

    @GetMapping("/members")
    public List<GenealogyMemberAccountItem> listMembers(
        @AuthenticationPrincipal CurrentUser user,
        @PathVariable Long genealogyId
    ) {
        return portalService.listAccountMembers(user, genealogyId);
    }

    @PostMapping(value = "/persons/{personId}/avatar", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public PersonItem uploadPersonAvatar(
        @AuthenticationPrincipal CurrentUser user,
        @PathVariable Long genealogyId,
        @PathVariable Long personId,
        @RequestPart("file") MultipartFile file
    ) {
        return portalService.uploadPersonAvatar(user, genealogyId, personId, file);
    }
}
