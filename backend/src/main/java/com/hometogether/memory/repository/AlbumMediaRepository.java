package com.hometogether.memory.repository;

import com.hometogether.memory.entity.AlbumMedia;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface AlbumMediaRepository extends JpaRepository<AlbumMedia, Long> {
    List<AlbumMedia> findAllByAlbumIdOrderByTakenDateDescCreatedAtDesc(Long albumId);
    List<AlbumMedia> findAllByAlbumIdInOrderByTakenDateDescCreatedAtDesc(List<Long> albumIds);
    Optional<AlbumMedia> findByIdAndAlbumId(Long id, Long albumId);
    void deleteAllByAlbumId(Long albumId);
}
