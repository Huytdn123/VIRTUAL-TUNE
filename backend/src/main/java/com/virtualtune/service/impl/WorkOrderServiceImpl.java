package com.virtualtune.service.impl;

import com.virtualtune.dto.CreateWorkOrderRequest;
import com.virtualtune.dto.WorkOrderResponse;
import com.virtualtune.exception.BadRequestException;
import com.virtualtune.exception.ConflictException;
import com.virtualtune.exception.ForbiddenException;
import com.virtualtune.exception.ResourceNotFoundException;
import com.virtualtune.model.Quotation;
import com.virtualtune.model.User;
import com.virtualtune.model.WorkOrder;
import com.virtualtune.repository.QuotationRepository;
import com.virtualtune.repository.UserRepository;
import com.virtualtune.repository.WorkOrderRepository;
import com.virtualtune.security.UserPrincipal;
import com.virtualtune.service.WorkOrderService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;

@Service
@Transactional
public class WorkOrderServiceImpl implements WorkOrderService {

    private static final String WO_NOT_FOUND_PREFIX = "Work order not found with id: ";
    private static final String STATUS_PENDING = "PENDING";
    private static final String STATUS_IN_PROGRESS = "IN_PROGRESS";
    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    private final WorkOrderRepository workOrderRepository;
    private final QuotationRepository quotationRepository;
    private final UserRepository userRepository;

    public WorkOrderServiceImpl(WorkOrderRepository workOrderRepository,
                                QuotationRepository quotationRepository,
                                UserRepository userRepository) {
        this.workOrderRepository = workOrderRepository;
        this.quotationRepository = quotationRepository;
        this.userRepository = userRepository;
    }

    @Override
    public WorkOrderResponse createWorkOrder(CreateWorkOrderRequest request, UserPrincipal principal) {
        if (request.getQuotationId() == null) {
            throw new BadRequestException("quotationId is required to create a Work Order");
        }

        Quotation quotation = quotationRepository.findById(request.getQuotationId())
                .orElseThrow(() -> new ResourceNotFoundException("Quotation not found with id: " + request.getQuotationId()));

        if (!"APPROVED".equalsIgnoreCase(quotation.getStatus())) {
            throw new BadRequestException("Cannot create work order from quotation that is not APPROVED. Current quotation status: " + quotation.getStatus());
        }

        if (workOrderRepository.existsByQuotation_QuotationId(quotation.getQuotationId())) {
            throw new ConflictException("A work order has already been dispatched for quotation: " + quotation.getQuotationNumber());
        }

        verifyQuotationOwnershipForWo(quotation, principal);

        User technician = null;
        if (request.getTechnicianId() != null) {
            technician = userRepository.findById(request.getTechnicianId())
                    .orElseThrow(() -> new ResourceNotFoundException("Technician not found with id: " + request.getTechnicianId()));
        }

        WorkOrder wo = new WorkOrder();
        wo.setWorkOrderNumber("WO-2026-" + String.format("%03d", workOrderRepository.count() + 101));
        wo.setQuotation(quotation);
        wo.setCustomer(quotation.getCustomer());
        wo.setTechnician(technician);
        wo.setCarBuild(quotation.getCarBuild());
        wo.setVehicleModel(quotation.getCarModel());
        wo.setGarage(quotation.getGarage());
        wo.setBayNumber(request.getBayNumber() != null ? request.getBayNumber() : "Bay 01 - Dyno & Performance Alignment");
        wo.setStatus(technician != null ? STATUS_IN_PROGRESS : STATUS_PENDING);
        wo.setProgress(technician != null ? 15 : 0);
        wo.setPriority(request.getPriority() != null ? request.getPriority() : "NORMAL");
        wo.setNotes(request.getNotes() != null ? request.getNotes() : quotation.getNotes());

        if (STATUS_IN_PROGRESS.equalsIgnoreCase(wo.getStatus())) {
            wo.setStartedAt(LocalDateTime.now(VN_ZONE));
        }

        return mapToResponse(workOrderRepository.save(wo));
    }

    @Override
    @Transactional(readOnly = true)
    public List<WorkOrderResponse> getAllWorkOrders(UserPrincipal principal) {
        if (isAdmin(principal)) {
            return workOrderRepository.findAllByOrderByCreatedAtDesc().stream()
                    .map(this::mapToResponse)
                    .toList();
        }
        if (isGuestOnly(principal)) {
            return workOrderRepository.findByCustomer_UserIdOrderByCreatedAtDesc(principal.getUserId()).stream()
                    .map(this::mapToResponse)
                    .toList();
        }
        Integer garageId = principal.getGarageId();
        if (garageId == null) {
            return List.of();
        }
        return workOrderRepository.findByGarage_GarageIdOrderByCreatedAtDesc(garageId).stream()
                .map(this::mapToResponse)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<WorkOrderResponse> getMyWorkOrders(UserPrincipal principal) {
        if (isAdmin(principal)) {
            return workOrderRepository.findAllByOrderByCreatedAtDesc().stream()
                    .map(this::mapToResponse)
                    .toList();
        }
        if (isGuestOnly(principal)) {
            return workOrderRepository.findByCustomer_UserIdOrderByCreatedAtDesc(principal.getUserId()).stream()
                    .map(this::mapToResponse)
                    .toList();
        }
        if (isStaffOrLead(principal)) {
            return workOrderRepository.findByTechnician_UserIdOrderByCreatedAtDesc(principal.getUserId()).stream()
                    .map(this::mapToResponse)
                    .toList();
        }
        Integer garageId = principal.getGarageId();
        if (garageId == null) {
            return List.of();
        }
        return workOrderRepository.findByGarage_GarageIdOrderByCreatedAtDesc(garageId).stream()
                .map(this::mapToResponse)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public WorkOrderResponse getWorkOrderById(Long id, UserPrincipal principal) {
        WorkOrder wo = workOrderRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(WO_NOT_FOUND_PREFIX + id));

        verifyWorkOrderAccess(wo, principal);
        return mapToResponse(wo);
    }

    @Override
    public WorkOrderResponse assignTechnician(Long id, Long technicianId, String bayNumber, UserPrincipal principal) {
        if (!isGarageOwnerOrLeadOrAdmin(principal)) {
            throw new ForbiddenException("Only Garage Owner, Lead Technician, or Admin can assign technicians to work orders");
        }

        WorkOrder wo = workOrderRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(WO_NOT_FOUND_PREFIX + id));

        verifyWorkOrderAccess(wo, principal);

        User technician = userRepository.findById(technicianId)
                .orElseThrow(() -> new ResourceNotFoundException("Technician not found with id: " + technicianId));

        if (!isAdmin(principal)) {
            Integer techGarageId = technician.getGarage() != null ? technician.getGarage().getGarageId() : null;
            if (principal.getGarageId() == null || !principal.getGarageId().equals(techGarageId)) {
                throw new ForbiddenException("Cannot assign technician from another garage");
            }
        }

        wo.setTechnician(technician);
        if (bayNumber != null && !bayNumber.trim().isEmpty()) {
            wo.setBayNumber(bayNumber.trim());
        }
        if (STATUS_PENDING.equalsIgnoreCase(wo.getStatus())) {
            wo.setStatus(STATUS_IN_PROGRESS);
            if (wo.getProgress() == 0) {
                wo.setProgress(20);
            }
            if (wo.getStartedAt() == null) {
                wo.setStartedAt(LocalDateTime.now(VN_ZONE));
            }
        }
        wo.setUpdatedAt(LocalDateTime.now(VN_ZONE));

        return mapToResponse(workOrderRepository.save(wo));
    }

    @Override
    public WorkOrderResponse updateStatus(Long id, String status, Integer progress, String notes, UserPrincipal principal) {
        WorkOrder wo = workOrderRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(WO_NOT_FOUND_PREFIX + id));

        verifyWorkOrderAccess(wo, principal);

        if (isGuestOnly(principal)) {
            throw new ForbiddenException("Guests cannot modify work order operational execution status");
        }

        String targetStatus = status != null ? status.trim().toUpperCase() : wo.getStatus();
        if (!List.of(STATUS_PENDING, STATUS_IN_PROGRESS, "COMPLETED", "CANCELLED").contains(targetStatus)) {
            throw new BadRequestException("Invalid work order status: " + status + ". Allowed: PENDING, IN_PROGRESS, COMPLETED, CANCELLED");
        }

        wo.setStatus(targetStatus);
        if (progress != null) {
            wo.setProgress(progress);
        } else if ("COMPLETED".equalsIgnoreCase(targetStatus)) {
            wo.setProgress(100);
        }
        if (notes != null) {
            wo.setNotes(notes);
        }
        wo.setUpdatedAt(LocalDateTime.now(VN_ZONE));

        return mapToResponse(workOrderRepository.save(wo));
    }

    private void verifyQuotationOwnershipForWo(Quotation quotation, UserPrincipal principal) {
        if (isGuestOnly(principal) && !quotation.getCustomer().getUserId().equals(principal.getUserId())) {
            throw new ForbiddenException("You cannot create a work order for another customer's quotation");
        }
        if (!isAdmin(principal) && !isGuestOnly(principal)) {
            Integer userGarageId = principal.getGarageId();
            Integer quoteGarageId = quotation.getGarage() != null ? quotation.getGarage().getGarageId() : null;
            if (userGarageId == null || !userGarageId.equals(quoteGarageId)) {
                throw new ForbiddenException("Cannot create work order for a quotation outside your garage");
            }
        }
    }

    private void verifyWorkOrderAccess(WorkOrder wo, UserPrincipal principal) {
        if (isAdmin(principal)) {
            return;
        }
        if (isGuestOnly(principal)) {
            if (wo.getCustomer() == null || !wo.getCustomer().getUserId().equals(principal.getUserId())) {
                throw new ForbiddenException("You do not have permission to access another user's work order");
            }
            return;
        }
        Integer userGarageId = principal.getGarageId();
        Integer woGarageId = wo.getGarage() != null ? wo.getGarage().getGarageId() : null;
        if (userGarageId == null || !userGarageId.equals(woGarageId)) {
            throw new ForbiddenException("Cannot access work orders outside your garage");
        }
    }

    private boolean isAdmin(UserPrincipal principal) {
        return principal != null && "ADMIN".equalsIgnoreCase(principal.getRole());
    }

    private boolean isGuestOnly(UserPrincipal principal) {
        if (principal == null) return true;
        String role = principal.getRole() != null ? principal.getRole().toUpperCase() : "";
        return "GUEST".equals(role);
    }

    private boolean isStaffOrLead(UserPrincipal principal) {
        if (principal == null) return false;
        String role = principal.getRole() != null ? principal.getRole().toUpperCase() : "";
        return "STAFF".equals(role) || "LEAD_TECHNICIAN".equals(role);
    }

    private boolean isGarageOwnerOrLeadOrAdmin(UserPrincipal principal) {
        if (principal == null) return false;
        String role = principal.getRole() != null ? principal.getRole().toUpperCase() : "";
        return "GARAGE_OWNER".equals(role) || "LEAD_TECHNICIAN".equals(role) || "ADMIN".equals(role);
    }

    private WorkOrderResponse mapToResponse(WorkOrder wo) {
        WorkOrderResponse dto = new WorkOrderResponse();
        dto.setId(wo.getWorkOrderId());
        dto.setWorkOrderNumber(wo.getWorkOrderNumber());
        populateQuotationFields(wo.getQuotation(), dto);
        populateCustomerAndTechFields(wo, dto);
        populateBuildAndGarageFields(wo, dto);
        dto.setVehicleModel(wo.getVehicleModel());
        dto.setBayNumber(wo.getBayNumber());
        dto.setStatus(wo.getStatus());
        dto.setProgress(wo.getProgress());
        dto.setPriority(wo.getPriority());
        dto.setNotes(wo.getNotes());
        dto.setStartedAt(wo.getStartedAt());
        dto.setCompletedAt(wo.getCompletedAt());
        dto.setCreatedAt(wo.getCreatedAt());
        dto.setUpdatedAt(wo.getUpdatedAt());
        return dto;
    }

    private void populateQuotationFields(Quotation q, WorkOrderResponse dto) {
        if (q == null) return;
        dto.setQuotationId(q.getQuotationId());
        dto.setQuotationNumber(q.getQuotationNumber());
        dto.setPartsTotal(q.getPartsTotal());
        dto.setLaborTotal(q.getLaborTotal());
        dto.setFinalTotal(q.getFinalTotal());
    }

    private void populateCustomerAndTechFields(WorkOrder wo, WorkOrderResponse dto) {
        if (wo.getCustomer() != null) {
            dto.setCustomerId(wo.getCustomer().getUserId());
            dto.setCustomerName(wo.getCustomer().getFullName());
            dto.setCustomerPhone(wo.getCustomer().getPhone());
        }
        if (wo.getTechnician() != null) {
            dto.setTechnicianId(wo.getTechnician().getUserId());
            dto.setTechnicianName(wo.getTechnician().getFullName());
            if (wo.getTechnician().getRole() != null) {
                dto.setTechnicianRole(wo.getTechnician().getRole().getRoleName());
            }
        }
    }

    private void populateBuildAndGarageFields(WorkOrder wo, WorkOrderResponse dto) {
        if (wo.getCarBuild() != null) {
            dto.setCarBuildId(wo.getCarBuild().getBuildId());
            dto.setCarBuildShareCode(wo.getCarBuild().getShareCode());
        }
        if (wo.getGarage() != null) {
            dto.setGarageId(wo.getGarage().getGarageId());
            dto.setGarageName(wo.getGarage().getGarageName());
        }
    }
}
