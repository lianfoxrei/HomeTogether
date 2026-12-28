package com.hometogether.auth.repository;

import com.hometogether.auth.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmailIgnoreCaseAndDeletedAtIsNull(String email);
    boolean existsByEmailIgnoreCase(String email);
    Optional<User> findByUsernameIgnoreCaseAndDeletedAtIsNull(String username);
    boolean existsByUsernameIgnoreCase(String username);

    @Query("""
        select u from User u
        where u.deletedAt is null
          and u.showBirthdayToFamily = true
          and u.dateOfBirth is not null
          and month(u.dateOfBirth) = :month
          and day(u.dateOfBirth) = :day
        """)
    List<User> findBirthdaysOnMonthDay(@Param("month") int month, @Param("day") int day);
}
