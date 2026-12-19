package com.virtualtune.repository;

import com.virtualtune.model.EmailVerificationToken;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface EmailVerificationTokenRepository extends JpaRepository<EmailVerificationToken, Long> {
    Optional<EmailVerificationToken> findByTokenHash(String tokenHash);
    List<EmailVerificationToken> findByUser_UserIdAndUsedFalse(Long userId);
    Optional<EmailVerificationToken> findTopByUser_UserIdOrderByCreatedAtDesc(Long userId);
    void deleteByUser_UserId(Long userId);
}
