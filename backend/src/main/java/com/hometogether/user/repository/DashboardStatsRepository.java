package com.hometogether.user.repository;

import com.hometogether.auth.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface DashboardStatsRepository extends JpaRepository<User, Long> {

    @Query(
        value = "select count(*) from family_members where user_id = :userId and status = 'ACTIVE'",
        nativeQuery = true
    )
    long countActiveFamiliesByUserId(@Param("userId") Long userId);

    @Query(
        value = "select count(*) from notifications where user_id = :userId and is_read = false",
        nativeQuery = true
    )
    long countUnreadNotificationsByUserId(@Param("userId") Long userId);
}
