package com.hometogether.finance.repository;

import com.hometogether.finance.entity.SavingsGoalContribution;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface SavingsGoalContributionRepository extends JpaRepository<SavingsGoalContribution, Long> {
    List<SavingsGoalContribution> findAllBySavingsGoalIdAndFamilyIdAndDeletedAtIsNullOrderByContributedAtDescCreatedAtDesc(
        Long savingsGoalId,
        Long familyId
    );
    List<SavingsGoalContribution> findAllBySavingsGoalIdAndFamilyIdAndDeletedAtIsNotNullOrderByDeletedAtDesc(
        Long savingsGoalId,
        Long familyId
    );
    Optional<SavingsGoalContribution> findByIdAndSavingsGoalIdAndFamilyIdAndDeletedAtIsNull(
        Long id,
        Long savingsGoalId,
        Long familyId
    );
    Optional<SavingsGoalContribution> findByIdAndSavingsGoalIdAndFamilyIdAndDeletedAtIsNotNull(
        Long id,
        Long savingsGoalId,
        Long familyId
    );
}
