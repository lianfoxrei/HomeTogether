package com.hometogether.auth.repository;

import com.hometogether.auth.entity.AuthIdentity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface AuthIdentityRepository extends JpaRepository<AuthIdentity, Long> {
    Optional<AuthIdentity> findByProviderAndProviderSubject(String provider, String providerSubject);
    Optional<AuthIdentity> findByUserIdAndProvider(Long userId, String provider);
    List<AuthIdentity> findAllByUserId(Long userId);
}
