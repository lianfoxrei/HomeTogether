package com.hometogether.memory.repository;

import com.hometogether.memory.entity.MemoryAlbum;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface MemoryAlbumRepository extends JpaRepository<MemoryAlbum, Long> {
    Optional<MemoryAlbum> findByIdAndDeletedAtIsNull(Long id);
    List<MemoryAlbum> findAllByDeletedAtIsNullAndStatusOrderByCreatedAtDesc(String status);
}
