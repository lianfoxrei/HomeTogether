package com.hometogether.genealogy.repository;

import com.hometogether.genealogy.entity.GenealogyVote;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

public interface GenealogyVoteRepository extends JpaRepository<GenealogyVote, Long> {
    List<GenealogyVote> findAllByGenealogyIdOrderByCreatedAtDesc(Long genealogyId);
    List<GenealogyVote> findAllByGenealogyIdAndStatus(Long genealogyId, String status);
    List<GenealogyVote> findAllByStatusAndEndsAtBetween(String status, Instant from, Instant to);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select v from GenealogyVote v where v.id = :id and v.genealogyId = :genealogyId")
    Optional<GenealogyVote> findByIdAndGenealogyIdForUpdate(@Param("id") Long id, @Param("genealogyId") Long genealogyId);
}
