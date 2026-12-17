package com.virtualtune.repository;

import com.virtualtune.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByUsername(String username);
    Optional<User> findByEmailIgnoreCase(String email);
    List<User> findByGarage_GarageId(Integer garageId);
    List<User> findByEmailVerifiedAtIsNullAndCreatedAtBefore(LocalDateTime cutoff);
    boolean existsByUsernameIgnoreCase(String username);
    boolean existsByEmailIgnoreCase(String email);
    long countByGarage_GarageId(Integer garageId);
}
