package com.hometogether.finance.repository;

import com.hometogether.finance.entity.SavingsGoal;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

public interface SavingsGoalRepository extends JpaRepository<SavingsGoal, Long> {
    List<SavingsGoal> findAllByFamilyIdAndDeletedAtIsNullOrderByCreatedAtDesc(Long familyId);
    List<SavingsGoal> findAllByFamilyIdAndDeletedAtIsNotNullOrderByDeletedAtDesc(Long familyId);
    Optional<SavingsGoal> findByIdAndFamilyIdAndDeletedAtIsNull(Long id, Long familyId);
    Optional<SavingsGoal> findByIdAndFamilyIdAndDeletedAtIsNotNull(Long id, Long familyId);
    List<SavingsGoal> findAllByDeletedAtBetween(Instant from, Instant to);
    void deleteAllByDeletedAtBefore(Instant cutoff);
}
