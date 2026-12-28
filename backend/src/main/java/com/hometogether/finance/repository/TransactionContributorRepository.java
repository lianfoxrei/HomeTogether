package com.hometogether.finance.repository;

import com.hometogether.finance.entity.TransactionContributor;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface TransactionContributorRepository extends JpaRepository<TransactionContributor, Long> {
    List<TransactionContributor> findAllByTransactionIdIn(List<Long> transactionIds);
    void deleteAllByTransactionId(Long transactionId);
}
