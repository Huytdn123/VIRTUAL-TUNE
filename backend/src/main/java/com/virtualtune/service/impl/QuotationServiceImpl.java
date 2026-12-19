package com.virtualtune.service.impl;

import com.virtualtune.dto.CreateQuotationRequest;
import com.virtualtune.dto.GarageBrandingDTO;
import com.virtualtune.dto.QuotationResponse;
import com.virtualtune.dto.SubscriptionInfoDTO;
import com.virtualtune.exception.BadRequestException;
import com.virtualtune.exception.ForbiddenException;
import com.virtualtune.exception.ResourceNotFoundException;
import com.virtualtune.model.*;
import com.virtualtune.repository.*;
import com.virtualtune.security.UserPrincipal;
import com.virtualtune.service.QuotationService;
import com.virtualtune.service.SubscriptionService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

@Service
@Transactional
public class QuotationServiceImpl implements QuotationService {

    private static final long DEFAULT_BASELINE_PARTS_VND = 345000000L;
    private static final long DEFAULT_LABOR_FEE_VND = 15000000L;
    private static final String DEFAULT_GARAGE_NAME = "AutoTune Saigon Performance Hub";
    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    private final QuotationRepository quotationRepository;
    private final UserRepository userRepository;
    private final CarBuildRepository carBuildRepository;
    private final PartRepository partRepository;
    private final GarageRepository garageRepository;
    private final WorkOrderRepository workOrderRepository;
    private final SubscriptionService subscriptionService;

    public QuotationServiceImpl(QuotationRepository quotationRepository,
                                UserRepository userRepository,
                                CarBuildRepository carBuildRepository,
                                PartRepository partRepository,
                                GarageRepository garageRepository,
                                WorkOrderRepository workOrderRepository,
                                SubscriptionService subscriptionService) {
        this.quotationRepository = quotationRepository;
        this.userRepository = userRepository;
        this.carBuildRepository = carBuildRepository;
        this.partRepository = partRepository;
        this.garageRepository = garageRepository;
        this.workOrderRepository = workOrderRepository;
        this.subscriptionService = subscriptionService;
    }

    @Override
    public QuotationResponse createQuotation(CreateQuotationRequest request, UserPrincipal principal) {
        User customer = userRepository.findById(principal.getUserId())
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + principal.getUserId()));

        CarBuild carBuild = resolveCarBuild(request.getShareCode());
        String carModel = resolveCarModelName(request.getCarModel(), carBuild);
        Garage garage = resolveGarage(customer, carBuild);

        Quotation quotation = new Quotation();
        quotation.setCustomer(customer);
        quotation.setCarBuild(carBuild);
        quotation.setCarModel(carModel);
        quotation.setCustomerName(request.getCustomerName() != null ? request.getCustomerName() : customer.getFullName());
        quotation.setCustomerPhone(request.getCustomerPhone() != null ? request.getCustomerPhone() : customer.getPhone());
        quotation.setGarage(garage);
        quotation.setGarageName(garage != null ? garage.getDisplayName() : DEFAULT_GARAGE_NAME);
        quotation.setNotes(request.getNotes());
        quotation.setStatus("SENT");
        quotation.setLegalStatus("PASS");
        quotation.setQuotationNumber("VT-QTE-2026-" + String.format("%03d", quotationRepository.count() + 101));

        List<QuotationItem> items = new ArrayList<>();
        long partsTotal = populateQuotationItems(request, quotation, carBuild, items);
        long labor = request.getLaborFee() != null ? request.getLaborFee() : DEFAULT_LABOR_FEE_VND;
        long discount = request.getDiscountAmount() != null ? request.getDiscountAmount() : 0L;
        long tax = request.getTaxAmount() != null ? request.getTaxAmount() : 0L;

        quotation.setPartsTotal(partsTotal);
        quotation.setLaborTotal(labor);
        quotation.setDiscountAmount(discount);
        quotation.setTaxAmount(tax);
        quotation.setFinalTotal(Math.max(0L, partsTotal + labor - discount + tax));
        quotation.setItems(items);

        return mapToResponse(quotationRepository.save(quotation));
    }

    @Override
    public QuotationResponse calculateEstimate(CreateQuotationRequest request, UserPrincipal principal) {
        long partsTotal = estimatePartsTotal(request);
        long labor = request.getLaborFee() != null ? request.getLaborFee() : DEFAULT_LABOR_FEE_VND;
        long discount = request.getDiscountAmount() != null ? request.getDiscountAmount() : 0L;
        long tax = request.getTaxAmount() != null ? request.getTaxAmount() : 0L;

        QuotationResponse res = new QuotationResponse();
        res.setQuotationNumber("VT-QTE-ESTIMATE");
        res.setCarModel(request.getCarModel() != null ? request.getCarModel() : "Vehicle Configuration");
        res.setPartsTotal(partsTotal);
        res.setLaborTotal(labor);
        res.setDiscountAmount(discount);
        res.setTaxAmount(tax);
        res.setFinalTotal(Math.max(0L, partsTotal + labor - discount + tax));
        res.setStatus("DRAFT");
        res.setLegalStatus("PASS");
        return res;
    }

    @Override
    @Transactional(readOnly = true)
    public List<QuotationResponse> getAllQuotations(UserPrincipal principal) {
        if (isAdmin(principal)) {
            return quotationRepository.findAllByOrderByCreatedAtDesc().stream()
                    .map(this::mapToResponse)
                    .toList();
        }
        if (isGuestOnly(principal)) {
            return quotationRepository.findByCustomer_UserIdOrderByCreatedAtDesc(principal.getUserId()).stream()
                    .map(this::mapToResponse)
                    .toList();
        }
        Integer garageId = principal.getGarageId();
        if (garageId == null) {
            return List.of();
        }
        return quotationRepository.findByGarage_GarageIdOrderByCreatedAtDesc(garageId).stream()
                .map(this::mapToResponse)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<QuotationResponse> getMyQuotations(UserPrincipal principal) {
        return quotationRepository.findByCustomer_UserIdOrderByCreatedAtDesc(principal.getUserId()).stream()
                .map(this::mapToResponse)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public QuotationResponse getQuotationById(Long id, UserPrincipal principal) {
        Quotation quotation = quotationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Quotation not found with id: " + id));
        verifyQuotationAccess(quotation, principal);
        return mapToResponse(quotation);
    }

    @Override
    public QuotationResponse updateQuotationStatus(Long id, String status, UserPrincipal principal) {
        Quotation quotation = quotationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Quotation not found with id: " + id));

        String targetStatus = status != null ? status.trim().toUpperCase() : "";
        if (!List.of("DRAFT", "SENT", "APPROVED", "REJECTED", "EXPIRED").contains(targetStatus)) {
            throw new BadRequestException("Invalid quotation status: " + status + ". Allowed: DRAFT, SENT, APPROVED, REJECTED, EXPIRED");
        }

        verifyQuotationAccess(quotation, principal);

        if (isGuestOnly(principal) && !List.of("APPROVED", "REJECTED").contains(targetStatus)) {
            throw new ForbiddenException("Guests can only APPROVE or REJECT a quotation");
        }

        quotation.setStatus(targetStatus);
        quotation.setUpdatedAt(LocalDateTime.now(VN_ZONE));
        return mapToResponse(quotationRepository.save(quotation));
    }

    private CarBuild resolveCarBuild(String shareCode) {
        if (shareCode == null || shareCode.trim().isEmpty()) {
            return null;
        }
        return carBuildRepository.findByShareCode(shareCode.trim()).orElse(null);
    }

    private String resolveCarModelName(String requestedModel, CarBuild carBuild) {
        if (requestedModel != null && !requestedModel.trim().isEmpty()) {
            return requestedModel;
        }
        if (carBuild != null && carBuild.getCar() != null) {
            return carBuild.getCar().getBrand() + " " + carBuild.getCar().getModel();
        }
        return "Custom Supercar Staging";
    }

    private Garage resolveGarage(User customer, CarBuild carBuild) {
        if (customer.getGarage() != null) {
            return customer.getGarage();
        }
        if (carBuild != null && carBuild.getGarage() != null) {
            return carBuild.getGarage();
        }
        return garageRepository.findAll().stream().findFirst().orElse(null);
    }

    private long populateQuotationItems(CreateQuotationRequest request, Quotation quotation,
                                        CarBuild carBuild, List<QuotationItem> items) {
        if (request.getItems() != null && !request.getItems().isEmpty()) {
            return addCustomDtoItems(request.getItems(), quotation, items);
        }
        if (request.getPartIds() != null && !request.getPartIds().isEmpty()) {
            return addCatalogPartItems(request.getPartIds(), quotation, items);
        }
        return addFallbackPackageItem(quotation, carBuild, items);
    }

    private long addCustomDtoItems(List<CreateQuotationRequest.QuotationItemDto> itemDtos,
                                   Quotation quotation, List<QuotationItem> items) {
        long sum = 0L;
        for (CreateQuotationRequest.QuotationItemDto dto : itemDtos) {
            QuotationItem item = new QuotationItem();
            item.setQuotation(quotation);
            item.setPartName(dto.getPartName() != null ? dto.getPartName() : "Performance Component");
            item.setPartSku(dto.getPartSku());
            item.setCategory(dto.getCategory() != null ? dto.getCategory() : "Component");
            item.setQuantity(dto.getQuantity() != null ? dto.getQuantity() : 1);
            item.setUnitPriceVnd(dto.getUnitPriceVnd() != null ? dto.getUnitPriceVnd() : 0L);
            item.setTotalPriceVnd(item.getUnitPriceVnd() * item.getQuantity());
            if (dto.getPartId() != null) {
                partRepository.findById(dto.getPartId()).ifPresent(item::setPart);
            }
            items.add(item);
            sum += item.getTotalPriceVnd();
        }
        return sum;
    }

    private long addCatalogPartItems(List<Long> partIds, Quotation quotation, List<QuotationItem> items) {
        long sum = 0L;
        for (Part part : partRepository.findAllById(partIds)) {
            QuotationItem item = new QuotationItem();
            item.setQuotation(quotation);
            item.setPart(part);
            item.setPartName(part.getPartName());
            item.setPartSku(part.getSku());
            item.setCategory(part.getCategory());
            item.setQuantity(1);
            item.setUnitPriceVnd(part.getPriceVnd() != null ? part.getPriceVnd() : 0L);
            item.setTotalPriceVnd(item.getUnitPriceVnd());
            items.add(item);
            sum += item.getTotalPriceVnd();
        }
        return sum;
    }

    private long addFallbackPackageItem(Quotation quotation, CarBuild carBuild, List<QuotationItem> items) {
        boolean hasBuildCost = carBuild != null && carBuild.getTotalEstimatedCost() != null
                && carBuild.getTotalEstimatedCost() > 0;
        long total = hasBuildCost ? carBuild.getTotalEstimatedCost() : DEFAULT_BASELINE_PARTS_VND;
        String name = hasBuildCost ? carBuild.getBuildName() + " Parts Package" : "OEM Performance Spec Package";
        String sku = hasBuildCost ? "BUILD-" + carBuild.getShareCode() : "VT-OEM-SPEC";

        QuotationItem item = new QuotationItem();
        item.setQuotation(quotation);
        item.setPartName(name);
        item.setPartSku(sku);
        item.setCategory("Package");
        item.setQuantity(1);
        item.setUnitPriceVnd(total);
        item.setTotalPriceVnd(total);
        items.add(item);
        return total;
    }

    private long estimatePartsTotal(CreateQuotationRequest request) {
        long total = 0L;
        if (request.getItems() != null && !request.getItems().isEmpty()) {
            for (CreateQuotationRequest.QuotationItemDto dto : request.getItems()) {
                long unitPrice = dto.getUnitPriceVnd() != null ? dto.getUnitPriceVnd() : 0L;
                int qty = dto.getQuantity() != null ? dto.getQuantity() : 1;
                total += unitPrice * qty;
            }
        } else if (request.getPartIds() != null && !request.getPartIds().isEmpty()) {
            for (Part part : partRepository.findAllById(request.getPartIds())) {
                total += part.getPriceVnd() != null ? part.getPriceVnd() : 0L;
            }
        } else if (request.getShareCode() != null) {
            total = carBuildRepository.findByShareCode(request.getShareCode().trim())
                    .map(CarBuild::getTotalEstimatedCost)
                    .orElse(0L);
        }
        return total == 0L ? DEFAULT_BASELINE_PARTS_VND : total;
    }

    private void verifyQuotationAccess(Quotation quotation, UserPrincipal principal) {
        if (isAdmin(principal)) {
            return;
        }
        if (isGuestOnly(principal)) {
            if (quotation.getCustomer() == null || !quotation.getCustomer().getUserId().equals(principal.getUserId())) {
                throw new ForbiddenException("You do not have permission to access another user's quotation");
            }
            return;
        }
        Integer userGarageId = principal.getGarageId();
        Integer quoteGarageId = quotation.getGarage() != null ? quotation.getGarage().getGarageId() : null;
        if (userGarageId == null || !userGarageId.equals(quoteGarageId)) {
            throw new ForbiddenException("Cannot access quotations outside your garage");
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

    private QuotationResponse mapToResponse(Quotation q) {
        QuotationResponse dto = new QuotationResponse();
        dto.setId(q.getQuotationId());
        dto.setQuotationNumber(q.getQuotationNumber());
        if (q.getCustomer() != null) {
            dto.setCustomerId(q.getCustomer().getUserId());
            dto.setCustomerName(q.getCustomerName() != null ? q.getCustomerName() : q.getCustomer().getFullName());
            dto.setCustomerPhone(q.getCustomerPhone() != null ? q.getCustomerPhone() : q.getCustomer().getPhone());
            dto.setCustomerEmail(q.getCustomer().getEmail());
        }
        if (q.getCarBuild() != null) {
            dto.setCarBuildId(q.getCarBuild().getBuildId());
            dto.setCarBuildShareCode(q.getCarBuild().getShareCode());
        }
        dto.setCarModel(q.getCarModel());
        if (q.getGarage() != null) {
            Integer gId = q.getGarage().getGarageId();
            dto.setGarageId(gId);
            SubscriptionInfoDTO sub = gId != null ? subscriptionService.getSubscriptionInfo(gId) : null;
            dto.setGarageBranding(GarageBrandingDTO.fromEntity(q.getGarage(), sub));
            dto.setGarageName(q.getGarage().getDisplayName());
        } else {
            dto.setGarageName(q.getGarageName());
        }
        dto.setPartsTotal(q.getPartsTotal());
        dto.setLaborTotal(q.getLaborTotal());
        dto.setDiscountAmount(q.getDiscountAmount());
        dto.setTaxAmount(q.getTaxAmount());
        dto.setFinalTotal(q.getFinalTotal());
        dto.setStatus(q.getStatus());
        dto.setLegalStatus(q.getLegalStatus());
        dto.setNotes(q.getNotes());
        dto.setCreatedAt(q.getCreatedAt());
        dto.setUpdatedAt(q.getUpdatedAt());

        Optional<WorkOrder> woOpt = workOrderRepository.findByQuotation_QuotationId(q.getQuotationId());
        dto.setHasWorkOrder(woOpt.isPresent());
        woOpt.ifPresent(wo -> {
            dto.setWorkOrderNumber(wo.getWorkOrderNumber());
            dto.setWorkOrderId(wo.getWorkOrderId());
        });

        if (q.getItems() != null) {
            dto.setItems(q.getItems().stream().map(it -> new QuotationResponse.ItemDto(
                    it.getItemId(),
                    it.getPart() != null ? it.getPart().getPartId() : null,
                    it.getPartName(),
                    it.getPartSku(),
                    it.getCategory(),
                    it.getQuantity(),
                    it.getUnitPriceVnd(),
                    it.getTotalPriceVnd()
            )).toList());
        }

        return dto;
    }
}
