package com.hometogether.memory.repository;

import com.hometogether.memory.entity.MemoryMedia;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface MemoryMediaRepository extends JpaRepository<MemoryMedia, Long> {
    List<MemoryMedia> findAllByMemoryIdOrderBySortOrderAscIdAsc(Long memoryId);
    Optional<MemoryMedia> findByMemoryIdAndMediaId(Long memoryId, Long mediaId);
}
