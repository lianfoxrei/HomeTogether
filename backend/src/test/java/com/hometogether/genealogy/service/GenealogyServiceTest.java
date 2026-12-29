package com.hometogether.genealogy.service;

import com.hometogether.audit.service.AuditService;
import com.hometogether.auth.repository.UserRepository;
import com.hometogether.auth.security.CurrentUser;
import com.hometogether.family.entity.FamilyMember;
import com.hometogether.family.repository.FamilyMemberRepository;
import com.hometogether.family.repository.FamilyRepository;
import com.hometogether.genealogy.dto.GenealogyDtos.*;
import com.hometogether.genealogy.entity.Genealogy;
import com.hometogether.genealogy.entity.GenealogyFamily;
import com.hometogether.genealogy.entity.GenealogyPerson;
import com.hometogether.genealogy.entity.GenealogyRelationship;
import com.hometogether.genealogy.entity.GenealogyVote;
import com.hometogether.genealogy.entity.GenealogyVoteElectorate;
import com.hometogether.genealogy.repository.GenealogyFamilyRepository;
import com.hometogether.genealogy.repository.GenealogyLinkRequestRepository;
import com.hometogether.genealogy.repository.GenealogyPersonRepository;
import com.hometogether.genealogy.repository.GenealogyRelationshipRepository;
import com.hometogether.genealogy.repository.GenealogyRepository;
import com.hometogether.genealogy.repository.GenealogyTrashItemRepository;
import com.hometogether.genealogy.repository.GenealogyVoteBallotRepository;
import com.hometogether.genealogy.repository.GenealogyVoteElectorateRepository;
import com.hometogether.genealogy.repository.GenealogyVoteRepository;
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

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class GenealogyServiceTest {

    @Mock private GenealogyRepository genealogyRepository;
    @Mock private GenealogyFamilyRepository genealogyFamilyRepository;
    @Mock private GenealogyFamilyMemberRepository genealogyMemberRepository;
    @Mock private GenealogyLinkRequestRepository linkRequestRepository;
    @Mock private GenealogyPersonRepository personRepository;
    @Mock private GenealogyRelationshipRepository relationshipRepository;
    @Mock private GenealogyTrashItemRepository trashRepository;
    @Mock private GenealogyVoteRepository voteRepository;
    @Mock private GenealogyVoteElectorateRepository electorateRepository;
    @Mock private GenealogyVoteBallotRepository ballotRepository;
    @Mock private FamilyRepository familyRepository;
    @Mock private FamilyMemberRepository familyMemberRepository;
    @Mock private UserRepository userRepository;
    @Mock private AuditService auditService;

    private GenealogyService service;
    private Genealogy genealogy;
    private GenealogyFamily link;

    @BeforeEach
    void setUp() {
        service = new GenealogyService(
            genealogyRepository, genealogyFamilyRepository, genealogyMemberRepository,
            linkRequestRepository, personRepository, relationshipRepository, trashRepository,
            voteRepository, electorateRepository, ballotRepository, familyRepository,
            familyMemberRepository, userRepository, auditService
        );
        genealogy = new Genealogy();
        ReflectionTestUtils.setField(genealogy, "id", 10L);
        genealogy.setOwnerUserId(1L);
        genealogy.setStatus("ACTIVE");

        link = new GenealogyFamily();
        ReflectionTestUtils.setField(link, "id", 100L);
        link.setGenealogyId(10L);
        link.setFamilyId(50L);
        link.setRepresentativeUserId(1L);
        link.setStatus("ACTIVE");
    }

    @Test
    void addParentChild_preventsAncestryCycleAtoBtoCtoA() {
        when(genealogyRepository.findByIdAndStatusAndDeletedAtIsNull(10L, "ACTIVE")).thenReturn(Optional.of(genealogy));
        when(genealogyFamilyRepository.findAllByGenealogyIdAndStatus(10L, "ACTIVE")).thenReturn(List.of(link));
        when(personRepository.findByIdAndGenealogyIdAndDeletedAtIsNull(3L, 10L)).thenReturn(Optional.of(new GenealogyPerson()));
        when(personRepository.findByIdAndGenealogyIdAndDeletedAtIsNull(1L, 10L)).thenReturn(Optional.of(new GenealogyPerson()));

        GenealogyRelationship ab = new GenealogyRelationship();
        ab.setPersonId(1L);
        ab.setRelatedPersonId(2L);
        ab.setRelationshipType("PARENT");

        GenealogyRelationship bc = new GenealogyRelationship();
        bc.setPersonId(2L);
        bc.setRelatedPersonId(3L);
        bc.setRelationshipType("PARENT");

        when(relationshipRepository.findAllByGenealogyIdAndDeletedAtIsNull(10L)).thenReturn(List.of(ab, bc));

        assertThatThrownBy(() -> service.addParentChild(
            new CurrentUser(1L, "o@example.com", 1L), 10L, new CreateParentChildRequest(3L, 1L, "BIOLOGICAL")
        ))
            .isInstanceOf(ResponseStatusException.class)
            .extracting(e -> ((ResponseStatusException) e).getStatusCode())
            .isEqualTo(HttpStatus.BAD_REQUEST);
    }

    @Test
    void softDeletePerson_forbidsEditorRolePerPolicyP3() {
        GenealogyFamilyMember editor = new GenealogyFamilyMember();
        editor.setGenealogyFamilyId(100L);
        editor.setUserId(2L);
        editor.setRole("EDITOR");
        editor.setStatus("ACTIVE");

        when(genealogyRepository.findByIdAndStatusAndDeletedAtIsNull(10L, "ACTIVE")).thenReturn(Optional.of(genealogy));
        when(genealogyFamilyRepository.findAllByGenealogyIdAndStatus(10L, "ACTIVE")).thenReturn(List.of(link));
        when(genealogyMemberRepository.findAllByGenealogyFamilyIdInAndUserIdAndStatus(List.of(100L), 2L, "ACTIVE"))
            .thenReturn(List.of(editor));

        assertThatThrownBy(() -> service.softDeletePerson(new CurrentUser(2L, "ed@example.com", 1L), 10L, 99L, null))
            .isInstanceOf(ResponseStatusException.class)
            .extracting(e -> ((ResponseStatusException) e).getStatusCode())
            .isEqualTo(HttpStatus.FORBIDDEN);
    }

    @Test
    void addPerson_forbidsUnder18Viewer() {
        GenealogyFamilyMember viewer = new GenealogyFamilyMember();
        viewer.setGenealogyFamilyId(100L);
        viewer.setUserId(3L);
        viewer.setRole("VIEWER");
        viewer.setStatus("ACTIVE");

        when(genealogyRepository.findByIdAndStatusAndDeletedAtIsNull(10L, "ACTIVE")).thenReturn(Optional.of(genealogy));
        when(genealogyFamilyRepository.findAllByGenealogyIdAndStatus(10L, "ACTIVE")).thenReturn(List.of(link));
        when(genealogyMemberRepository.findAllByGenealogyFamilyIdInAndUserIdAndStatus(List.of(100L), 3L, "ACTIVE"))
            .thenReturn(List.of(viewer));

        assertThatThrownBy(() -> service.addPerson(
            new CurrentUser(3L, "v@example.com", 1L), 10L,
            new CreatePersonRequest(
                "Nguyễn Văn A", null, "MALE", null, null, null, null, null,
                null, null, null, null, null, null, null, true
            )
        ))
            .isInstanceOf(ResponseStatusException.class)
            .extracting(e -> ((ResponseStatusException) e).getStatusCode())
            .isEqualTo(HttpStatus.FORBIDDEN);
    }

    @Test
    void castBallot_rejectsSecondBallotFromSameFamilyWith409() {
        GenealogyVote vote = new GenealogyVote();
        ReflectionTestUtils.setField(vote, "id", 5L);
        vote.setGenealogyId(10L);
        vote.setVoteType("DELETE_BRANCH");
        vote.setStatus("OPEN");
        vote.setEndsAt(Instant.now().plus(2, ChronoUnit.DAYS));
        vote.setTotalFamiliesSnapshot(3);
        vote.setRequiredParticipation(2);

        GenealogyVoteElectorate elec = new GenealogyVoteElectorate();
        elec.setVoteId(5L);
        elec.setFamilyId(50L);
        elec.setRepresentativeUserId(1L);
        elec.setLinkStatus("ACTIVE");

        when(voteRepository.findByIdAndGenealogyIdForUpdate(5L, 10L)).thenReturn(Optional.of(vote));
        when(electorateRepository.findAllByVoteIdAndRepresentativeUserIdAndLinkStatus(5L, 1L, "ACTIVE"))
            .thenReturn(List.of(elec));
        when(ballotRepository.existsByVoteIdAndFamilyIdAndRepresentativeUserId(5L, 50L, 1L)).thenReturn(true);

        assertThatThrownBy(() -> service.castBallot(new CurrentUser(1L, "o@example.com", 1L), 10L, 5L, new CastBallotRequest("YES", null)))
            .isInstanceOf(ResponseStatusException.class)
            .extracting(e -> ((ResponseStatusException) e).getStatusCode())
            .isEqualTo(HttpStatus.CONFLICT);
    }

    @Test
    void castBallot_autoFinalizesEarlyWhenIrreversiblePass() {
        GenealogyVote vote = new GenealogyVote();
        ReflectionTestUtils.setField(vote, "id", 5L);
        vote.setGenealogyId(10L);
        vote.setVoteType("DELETE_BRANCH");
        vote.setStatus("OPEN");
        vote.setEndsAt(Instant.now().plus(2, ChronoUnit.DAYS));
        vote.setTotalFamiliesSnapshot(3);
        vote.setRequiredParticipation(2);
        vote.setYesCount(1);
        vote.setNoCount(0);

        GenealogyVoteElectorate elec = new GenealogyVoteElectorate();
        elec.setVoteId(5L);
        elec.setFamilyId(51L);
        elec.setRepresentativeUserId(2L);
        elec.setLinkStatus("ACTIVE");

        when(voteRepository.findByIdAndGenealogyIdForUpdate(5L, 10L)).thenReturn(Optional.of(vote));
        when(electorateRepository.findAllByVoteIdAndRepresentativeUserIdAndLinkStatus(5L, 2L, "ACTIVE"))
            .thenReturn(List.of(elec));
        when(ballotRepository.existsByVoteIdAndFamilyIdAndRepresentativeUserId(5L, 51L, 2L)).thenReturn(false);
        when(voteRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        VoteItem result = service.castBallot(new CurrentUser(2L, "r@example.com", 1L), 10L, 5L, new CastBallotRequest("YES", null));

        assertThat(result.status()).isEqualTo("PASSED");
        assertThat(result.closedEarly()).isTrue();
        assertThat(result.closeReason()).isEqualTo("EARLY_IRREVERSIBLE_PASS");
        assertThat(result.autoFinalized()).isTrue();
    }

    @Test
    void listMyGenealogies_scopedToActiveFamily_hidesOtherFamiliesGenealogies() {
        FamilyMember memberOfB = new FamilyMember();
        memberOfB.setFamilyId(6L);
        memberOfB.setUserId(11L);
        memberOfB.setStatus("ACTIVE");

        when(familyMemberRepository.findByFamilyIdAndUserIdAndStatus(6L, 11L, "ACTIVE"))
            .thenReturn(Optional.of(memberOfB));
        when(genealogyFamilyRepository.findAllByFamilyIdInAndStatus(List.of(6L), "ACTIVE"))
            .thenReturn(List.of());

        List<GenealogySummary> result = service.listMyGenealogies(new CurrentUser(11L, "u@example.com", 1L), 6L);
        assertThat(result).isEmpty();
    }

    @Test
    void addParentChild_rejectsDuplicateBirthOrderWithExactNumber() {
        when(genealogyRepository.findByIdAndStatusAndDeletedAtIsNull(10L, "ACTIVE")).thenReturn(Optional.of(genealogy));
        when(genealogyFamilyRepository.findAllByGenealogyIdAndStatus(10L, "ACTIVE")).thenReturn(List.of(link));

        GenealogyPerson parent = new GenealogyPerson();
        ReflectionTestUtils.setField(parent, "id", 1L);
        parent.setGender("MALE");

        GenealogyPerson existingChild = new GenealogyPerson();
        ReflectionTestUtils.setField(existingChild, "id", 2L);
        existingChild.setBirthOrder(1);

        GenealogyPerson newChild = new GenealogyPerson();
        ReflectionTestUtils.setField(newChild, "id", 3L);
        newChild.setBirthOrder(1);

        GenealogyRelationship existingRel = new GenealogyRelationship();
        existingRel.setPersonId(1L);
        existingRel.setRelatedPersonId(2L);
        existingRel.setRelationshipType("PARENT");

        when(personRepository.findByIdAndGenealogyIdAndDeletedAtIsNull(1L, 10L)).thenReturn(Optional.of(parent));
        when(personRepository.findByIdAndGenealogyIdAndDeletedAtIsNull(3L, 10L)).thenReturn(Optional.of(newChild));
        when(relationshipRepository.findAllByGenealogyIdAndDeletedAtIsNull(10L)).thenReturn(List.of(existingRel));
        when(personRepository.findAllById(List.of(2L))).thenReturn(List.of(existingChild));

        assertThatThrownBy(() -> service.addParentChild(
            new CurrentUser(1L, "o@example.com", 1L), 10L, new CreateParentChildRequest(1L, 3L, "OUT_OF_WEDLOCK")
        ))
            .isInstanceOf(ResponseStatusException.class)
            .satisfies(e -> {
                ResponseStatusException rse = (ResponseStatusException) e;
                assertThat(rse.getStatusCode()).isEqualTo(HttpStatus.CONFLICT);
                assertThat(rse.getReason()).isEqualTo("BIRTH_ORDER_DUPLICATE:1");
            });
    }

    @Test
    void addSpouse_rejectsTwoAlreadyLinkedPersons() {
        when(genealogyRepository.findByIdAndStatusAndDeletedAtIsNull(10L, "ACTIVE")).thenReturn(Optional.of(genealogy));
        when(genealogyFamilyRepository.findAllByGenealogyIdAndStatus(10L, "ACTIVE")).thenReturn(List.of(link));
        when(personRepository.findByIdAndGenealogyIdAndDeletedAtIsNull(2L, 10L)).thenReturn(Optional.of(new GenealogyPerson()));
        when(personRepository.findByIdAndGenealogyIdAndDeletedAtIsNull(3L, 10L)).thenReturn(Optional.of(new GenealogyPerson()));

        GenealogyRelationship r1 = new GenealogyRelationship();
        r1.setPersonId(1L);
        r1.setRelatedPersonId(2L);
        r1.setRelationshipType("PARENT");
        GenealogyRelationship r2 = new GenealogyRelationship();
        r2.setPersonId(1L);
        r2.setRelatedPersonId(3L);
        r2.setRelationshipType("PARENT");

        when(relationshipRepository.findAllByGenealogyIdAndDeletedAtIsNull(10L)).thenReturn(List.of(r1, r2));

        assertThatThrownBy(() -> service.addSpouse(
            new CurrentUser(1L, "o@example.com", 1L), 10L, new CreateSpouseRequest(2L, 3L)
        ))
            .isInstanceOf(ResponseStatusException.class)
            .satisfies(e -> {
                ResponseStatusException rse = (ResponseStatusException) e;
                assertThat(rse.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
                assertThat(rse.getReason()).isEqualTo("ONLY_NEW_UNLINKED_MEMBER");
            });
    }
}
