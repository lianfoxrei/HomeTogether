package com.hometogether.genealogy.repository;

import com.hometogether.genealogy.entity.GenealogyVoteBallot;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface GenealogyVoteBallotRepository extends JpaRepository<GenealogyVoteBallot, Long> {
    boolean existsByVoteIdAndFamilyId(Long voteId, Long familyId);
    boolean existsByVoteIdAndFamilyIdAndRepresentativeUserId(Long voteId, Long familyId, Long representativeUserId);
    List<GenealogyVoteBallot> findAllByVoteId(Long voteId);
}
