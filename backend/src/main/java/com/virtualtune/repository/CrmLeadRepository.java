package com.virtualtune.repository;

import com.virtualtune.model.CrmLead;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;

@Repository
public interface CrmLeadRepository extends JpaRepository<CrmLead, Long> {
    List<CrmLead> findByGarage_GarageIdAndAssignedStaff_UserIdAndStatusIn(
            Integer garageId, Long staffId, Collection<String> statuses);
    long countByGarage_GarageIdAndAssignedStaff_UserIdAndStatusIn(
            Integer garageId, Long staffId, Collection<String> statuses);
    boolean existsByAssignedStaff_UserId(Long staffId);
}
