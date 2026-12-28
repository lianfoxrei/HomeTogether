package com.hometogether.memory.repository;

import com.hometogether.memory.entity.MemoryCustomViewer;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface MemoryCustomViewerRepository extends JpaRepository<MemoryCustomViewer, Long> {
    boolean existsByMemoryIdAndUserId(Long memoryId, Long userId);
    List<MemoryCustomViewer> findAllByMemoryId(Long memoryId);
    List<MemoryCustomViewer> findAllByUserId(Long userId);
    void deleteAllByMemoryId(Long memoryId);
}
