package com.virtualtune.repository;

import com.virtualtune.model.WorkOrder;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface WorkOrderRepository extends JpaRepository<WorkOrder, Long> {
    Optional<WorkOrder> findByWorkOrderNumber(String workOrderNumber);
    Optional<WorkOrder> findByQuotation_QuotationId(Long quotationId);
    boolean existsByQuotation_QuotationId(Long quotationId);
    List<WorkOrder> findAllByOrderByCreatedAtDesc();
    List<WorkOrder> findByGarage_GarageIdOrderByCreatedAtDesc(Integer garageId);
    long countByGarage_GarageId(Integer garageId);
    List<WorkOrder> findByCustomer_UserIdOrderByCreatedAtDesc(Long userId);
    List<WorkOrder> findByTechnician_UserIdOrderByCreatedAtDesc(Long userId);
    List<WorkOrder> findByStatusOrderByCreatedAtDesc(String status);
    List<WorkOrder> findByGarage_GarageIdAndTechnician_UserIdAndStatusIn(
            Integer garageId, Long technicianId, java.util.Collection<String> statuses);
    long countByGarage_GarageIdAndTechnician_UserIdAndStatusIn(
            Integer garageId, Long technicianId, java.util.Collection<String> statuses);
    boolean existsByTechnician_UserIdOrCustomer_UserId(Long technicianId, Long customerId);
}
