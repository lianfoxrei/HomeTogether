package com.hometogether.memory.service;

import com.hometogether.audit.service.AuditService;
import com.hometogether.auth.repository.UserRepository;
import com.hometogether.auth.security.CurrentUser;
import com.hometogether.family.entity.FamilyMember;
import com.hometogether.family.repository.FamilyMemberRepository;
import com.hometogether.memory.dto.MemoryDtos.CreateMemoryRequest;
import com.hometogether.memory.dto.MemoryDtos.UpdateMemoryRequest;
import com.hometogether.memory.entity.Memory;
import com.hometogether.memory.repository.MemoryAlbumRepository;
import com.hometogether.memory.repository.MemoryCustomViewerRepository;
import com.hometogether.memory.repository.MemoryRepository;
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

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class MemoryServiceTest {

    @Mock private MemoryRepository memoryRepository;
    @Mock private MemoryCustomViewerRepository customViewerRepository;
    @Mock private MemoryAlbumRepository albumRepository;
    @Mock private FamilyMemberRepository familyMemberRepository;
    @Mock private UserRepository userRepository;
    @Mock private AuditService auditService;

    private MemoryService service;

    @BeforeEach
    void setUp() {
        service = new MemoryService(
            memoryRepository, customViewerRepository, albumRepository,
            familyMemberRepository, userRepository, auditService
        );
    }

    @Test
    void getMemory_blocksFamilyOwnerFromReadingAnotherUsersPrivateMemory() {
        Memory priv = new Memory();
        ReflectionTestUtils.setField(priv, "id", 1L);
        priv.setCreatedBy(2L);
        priv.setFamilyId(10L);
        priv.setVisibility("PRIVATE");

        FamilyMember ownerMembership = new FamilyMember();
        ownerMembership.setFamilyId(10L);
        ownerMembership.setRole("OWNER");

        when(memoryRepository.findByIdAndDeletedAtIsNull(1L)).thenReturn(Optional.of(priv));
        when(familyMemberRepository.findAllByUserIdAndStatus(1L, "ACTIVE")).thenReturn(List.of(ownerMembership));

        assertThatThrownBy(() -> service.getMemory(new CurrentUser(1L, "owner@example.com", 1L), 1L))
            .isInstanceOf(ResponseStatusException.class)
            .extracting(e -> ((ResponseStatusException) e).getStatusCode())
            .isEqualTo(HttpStatus.FORBIDDEN);
    }

    @Test
    void updateMemory_blocksRegularMemberFromEditingAnotherUsersFamilyStory() {
        Memory famMem = new Memory();
        ReflectionTestUtils.setField(famMem, "id", 2L);
        famMem.setCreatedBy(3L);
        famMem.setFamilyId(10L);
        famMem.setVisibility("FAMILY");

        FamilyMember regularMember = new FamilyMember();
        regularMember.setFamilyId(10L);
        regularMember.setRole("MEMBER");

        when(memoryRepository.findByIdAndDeletedAtIsNull(2L)).thenReturn(Optional.of(famMem));
        when(familyMemberRepository.findAllByUserIdAndStatus(4L, "ACTIVE")).thenReturn(List.of(regularMember));

        assertThatThrownBy(() -> service.updateMemory(
            new CurrentUser(4L, "member@example.com", 1L), 2L,
            new UpdateMemoryRequest("Hacked", null, null, null, null, null, null, null, null)
        ))
            .isInstanceOf(ResponseStatusException.class)
            .extracting(e -> ((ResponseStatusException) e).getStatusCode())
            .isEqualTo(HttpStatus.FORBIDDEN);
    }

    @Test
    void createMemory_rejectsUnsupportedPrivacyMode() {
        assertThatThrownBy(() -> service.createMemory(
            new CurrentUser(1L, "user@example.com", 1L),
            new CreateMemoryRequest("Test", "Body", null, "GENEALOGY", 10L, null, null, null, null, null, null)
        ))
            .isInstanceOf(ResponseStatusException.class)
            .extracting(e -> ((ResponseStatusException) e).getStatusCode())
            .isEqualTo(HttpStatus.BAD_REQUEST);
    }
}
