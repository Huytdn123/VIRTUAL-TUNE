package com.virtualtune.repository;

import com.virtualtune.model.StaffInvitation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface StaffInvitationRepository extends JpaRepository<StaffInvitation, Long> {
    Optional<StaffInvitation> findByTokenHash(String tokenHash);
    List<StaffInvitation> findByGarage_GarageIdOrderByCreatedAtDesc(Integer garageId);
    List<StaffInvitation> findByUser_UserIdAndStatus(Long userId, String status);
    Optional<StaffInvitation> findTopByUser_UserIdOrderByCreatedAtDesc(Long userId);
    void deleteByUser_UserId(Long userId);
}
