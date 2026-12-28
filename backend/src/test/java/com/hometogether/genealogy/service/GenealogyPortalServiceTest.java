package com.hometogether.genealogy.service;

import com.hometogether.audit.service.AuditService;
import com.hometogether.auth.repository.UserRepository;
import com.hometogether.auth.security.CurrentUser;
import com.hometogether.family.repository.FamilyRepository;
import com.hometogether.genealogy.entity.Genealogy;
import com.hometogether.genealogy.entity.GenealogyFamily;
import com.hometogether.genealogy.entity.GenealogyPost;
import com.hometogether.genealogy.repository.GenealogyCategoryRepository;
import com.hometogether.genealogy.repository.GenealogyEventRepository;
import com.hometogether.genealogy.repository.GenealogyFamilyRepository;
import com.hometogether.genealogy.repository.GenealogyLibraryItemRepository;
import com.hometogether.genealogy.repository.GenealogyPersonRepository;
import com.hometogether.genealogy.repository.GenealogyPostRepository;
import com.hometogether.genealogy.repository.GenealogyRepository;
import com.hometogether.genealogy.service.GenealogyPortalService.CategoryRequest;
import com.hometogether.genealogy.service.GenealogyPortalService.PostRequest;
import com.hometogether.memory.service.MediaStorageService;
import com.hometogether.user.entity.GenealogyFamilyMember;
import com.hometogether.user.repository.GenealogyFamilyMemberRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class GenealogyPortalServiceTest {

    @Mock private GenealogyRepository genealogyRepository;
    @Mock private GenealogyFamilyRepository genealogyFamilyRepository;
    @Mock private GenealogyFamilyMemberRepository genealogyFamilyMemberRepository;
    @Mock private GenealogyCategoryRepository categoryRepository;
    @Mock private GenealogyPostRepository postRepository;
    @Mock private GenealogyLibraryItemRepository libraryRepository;
    @Mock private GenealogyEventRepository eventRepository;
    @Mock private GenealogyPersonRepository personRepository;
    @Mock private UserRepository userRepository;
    @Mock private FamilyRepository familyRepository;
    @Mock private MediaStorageService mediaStorageService;
    @Mock private AuditService auditService;

    private GenealogyPortalService service;
    private CurrentUser owner;
    private CurrentUser editor;
    private CurrentUser viewer;

    @BeforeEach
    void setUp() {
        service = new GenealogyPortalService(
            genealogyRepository, genealogyFamilyRepository, genealogyFamilyMemberRepository,
            categoryRepository, postRepository, libraryRepository, eventRepository, personRepository,
            userRepository, familyRepository, mediaStorageService, auditService
        );
        owner = new CurrentUser(11L, "owner@test.com", 1L);
        editor = new CurrentUser(12L, "editor@test.com", 2L);
        viewer = new CurrentUser(13L, "viewer@test.com", 3L);

        Genealogy g = new Genealogy();
        ReflectionTestUtils.setField(g, "id", 2L);
        g.setOwnerUserId(11L);
        g.setStatus("ACTIVE");
        lenient().when(genealogyRepository.findByIdAndStatusAndDeletedAtIsNull(2L, "ACTIVE")).thenReturn(Optional.of(g));

        GenealogyFamily link = new GenealogyFamily();
        ReflectionTestUtils.setField(link, "id", 20L);
        link.setGenealogyId(2L);
        link.setFamilyId(5L);
        link.setRepresentativeUserId(11L);
        link.setStatus("ACTIVE");
        lenient().when(genealogyFamilyRepository.findAllByGenealogyIdAndStatus(2L, "ACTIVE")).thenReturn(List.of(link));

        GenealogyFamilyMember editorMem = new GenealogyFamilyMember();
        editorMem.setUserId(12L);
        editorMem.setRole("EDITOR");
        editorMem.setStatus("ACTIVE");
        lenient().when(genealogyFamilyMemberRepository.findAllByGenealogyFamilyIdInAndUserIdAndStatus(List.of(20L), 12L, "ACTIVE"))
            .thenReturn(List.of(editorMem));

        GenealogyFamilyMember viewerMem = new GenealogyFamilyMember();
        viewerMem.setUserId(13L);
        viewerMem.setRole("VIEWER");
        viewerMem.setStatus("ACTIVE");
        lenient().when(genealogyFamilyMemberRepository.findAllByGenealogyFamilyIdInAndUserIdAndStatus(List.of(20L), 13L, "ACTIVE"))
            .thenReturn(List.of(viewerMem));
    }

    @Test
    void editorCannotManageCategoriesOrDeletePosts() {
        assertThatThrownBy(() -> service.createCategory(editor, 2L, new CategoryRequest("Phả ký", null, 1)))
            .isInstanceOf(ResponseStatusException.class)
            .extracting(e -> ((ResponseStatusException) e).getStatusCode())
            .isEqualTo(HttpStatus.FORBIDDEN);

        assertThatThrownBy(() -> service.deletePost(editor, 2L, 1L))
            .isInstanceOf(ResponseStatusException.class)
            .extracting(e -> ((ResponseStatusException) e).getStatusCode())
            .isEqualTo(HttpStatus.FORBIDDEN);
    }

    @Test
    void viewerIsReadOnlyOnPostsAndCannotSeeDrafts() {
        assertThatThrownBy(() -> service.createPost(viewer, 2L, new PostRequest(null, "T", null, "Body", "PUBLISHED", false)))
            .isInstanceOf(ResponseStatusException.class)
            .extracting(e -> ((ResponseStatusException) e).getStatusCode())
            .isEqualTo(HttpStatus.FORBIDDEN);

        GenealogyPost pub = new GenealogyPost();
        ReflectionTestUtils.setField(pub, "id", 1L);
        pub.setTitle("Pub");
        pub.setContent("C");
        pub.setStatus("PUBLISHED");
        pub.setCreatedBy(11L);
        GenealogyPost draft = new GenealogyPost();
        ReflectionTestUtils.setField(draft, "id", 2L);
        draft.setTitle("Draft");
        draft.setContent("D");
        draft.setStatus("DRAFT");
        draft.setCreatedBy(11L);

        when(postRepository.findAllByGenealogyIdAndDeletedAtIsNullOrderByPinnedDescCreatedAtDescIdDesc(2L))
            .thenReturn(List.of(pub, draft));
        when(categoryRepository.findAllByGenealogyIdAndDeletedAtIsNullOrderBySortOrderAscIdAsc(2L)).thenReturn(List.of());
        when(userRepository.findAllById(any())).thenReturn(List.of());

        var visibleToViewer = service.listPosts(viewer, 2L, null);
        var visibleToOwner = service.listPosts(owner, 2L, null);
        assertThat(visibleToViewer).hasSize(1);
        assertThat(visibleToViewer.get(0).title()).isEqualTo("Pub");
        assertThat(visibleToOwner).hasSize(2);
    }

    @Test
    void editorCanCreatePostAndOwnerCanDelete() {
        when(postRepository.save(any(GenealogyPost.class))).thenAnswer(inv -> {
            GenealogyPost p = inv.getArgument(0);
            ReflectionTestUtils.setField(p, "id", 99L);
            return p;
        });
        when(userRepository.findById(12L)).thenReturn(Optional.empty());

        var created = service.createPost(editor, 2L, new PostRequest(null, "Tin mới", "Tóm tắt", "Nội dung", "PUBLISHED", false));
        assertThat(created.id()).isEqualTo(99L);
        assertThat(created.title()).isEqualTo("Tin mới");

        GenealogyPost existing = new GenealogyPost();
        ReflectionTestUtils.setField(existing, "id", 99L);
        existing.setTitle("Tin mới");
        when(postRepository.findByIdAndGenealogyIdAndDeletedAtIsNull(99L, 2L)).thenReturn(Optional.of(existing));

        var deleted = service.deletePost(owner, 2L, 99L);
        assertThat(deleted.message()).contains("deleted");
        assertThat(existing.getDeletedAt()).isNotNull();
    }
}
