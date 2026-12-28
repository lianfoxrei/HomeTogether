package com.hometogether.memory.repository;

import com.hometogether.memory.entity.MediaFile;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface MediaFileRepository extends JpaRepository<MediaFile, Long> {
    Optional<MediaFile> findByIdAndDeletedAtIsNull(Long id);
}
