package com.hometogether.memory.repository;

import com.hometogether.memory.entity.Memory;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface MemoryRepository extends JpaRepository<Memory, Long> {
    Optional<Memory> findByIdAndDeletedAtIsNull(Long id);
    List<Memory> findAllByDeletedAtIsNullAndStatusOrderByMemoryDateDescCreatedAtDesc(String status);
}
