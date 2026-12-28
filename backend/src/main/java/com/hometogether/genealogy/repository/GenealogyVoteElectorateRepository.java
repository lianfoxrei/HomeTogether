package com.hometogether.genealogy.repository;

import com.hometogether.genealogy.entity.GenealogyVoteElectorate;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface GenealogyVoteElectorateRepository extends JpaRepository<GenealogyVoteElectorate, Long> {
    List<GenealogyVoteElectorate> findAllByVoteId(Long voteId);
    Optional<GenealogyVoteElectorate> findByVoteIdAndRepresentativeUserIdAndLinkStatus(Long voteId, Long repUserId, String linkStatus);
    List<GenealogyVoteElectorate> findAllByVoteIdAndRepresentativeUserIdAndLinkStatus(Long voteId, Long repUserId, String linkStatus);
    List<GenealogyVoteElectorate> findAllByVoteIdInAndFamilyId(List<Long> voteIds, Long familyId);
}
