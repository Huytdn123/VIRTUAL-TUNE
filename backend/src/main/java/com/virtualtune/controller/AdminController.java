package com.virtualtune.controller;

import com.virtualtune.dto.*;
import com.virtualtune.model.Car;
import com.virtualtune.model.Part;
import com.virtualtune.service.AdminService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    private final AdminService adminService;

    public AdminController(AdminService adminService) {
        this.adminService = adminService;
    }

    // ==================== GARAGES & SUBSCRIPTIONS ====================

    @GetMapping("/garages")
    public ResponseEntity<List<AdminGarageDTO>> getAllGarages() {
        return ResponseEntity.ok(adminService.getAllGarages());
    }

    @PostMapping("/garages")
    public ResponseEntity<AdminGarageDTO> createGarage(@Valid @RequestBody AdminGarageRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(adminService.createGarage(request));
    }

    @PutMapping("/garages/{id}")
    public ResponseEntity<AdminGarageDTO> updateGarage(@PathVariable Integer id,
                                                       @Valid @RequestBody AdminGarageRequest request) {
        return ResponseEntity.ok(adminService.updateGarage(id, request));
    }

    @PutMapping("/garages/{id}/lock")
    public ResponseEntity<AdminGarageDTO> lockGarage(@PathVariable Integer id) {
        return ResponseEntity.ok(adminService.setGarageLockStatus(id, true));
    }

    @PutMapping("/garages/{id}/unlock")
    public ResponseEntity<AdminGarageDTO> unlockGarage(@PathVariable Integer id) {
        return ResponseEntity.ok(adminService.setGarageLockStatus(id, false));
    }

    @DeleteMapping("/garages/{id}")
    public ResponseEntity<Map<String, Object>> deleteGarage(@PathVariable Integer id) {
        adminService.deleteGarage(id);
        return ResponseEntity.ok(Map.of("success", true, "message", "Garage deleted successfully"));
    }

    @PostMapping("/garages/{id}/activate-subscription")
    public ResponseEntity<AdminGarageDTO> activateSubscription(@PathVariable Integer id,
                                                                 @Valid @RequestBody ActivateSubscriptionRequest request) {
        return ResponseEntity.ok(adminService.activateSubscription(id, request));
    }

    // ==================== SUBSCRIPTION PLANS ====================

    @GetMapping("/plans")
    public ResponseEntity<List<AdminPlanDTO>> getAllPlans() {
        return ResponseEntity.ok(adminService.getAllPlans());
    }

    @PostMapping("/plans")
    public ResponseEntity<AdminPlanDTO> createPlan(@Valid @RequestBody AdminPlanRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(adminService.createPlan(request));
    }

    @PutMapping("/plans/{id}")
    public ResponseEntity<AdminPlanDTO> updatePlan(@PathVariable Integer id,
                                                   @Valid @RequestBody AdminPlanRequest request) {
        return ResponseEntity.ok(adminService.updatePlan(id, request));
    }

    // ==================== GLOBAL CARS CATALOG ====================

    @GetMapping("/cars")
    public ResponseEntity<List<Car>> getAllCars() {
        return ResponseEntity.ok(adminService.getAllCars());
    }

    @PostMapping("/cars")
    public ResponseEntity<Car> createCar(@Valid @RequestBody AdminCarRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(adminService.createCar(request));
    }

    @PutMapping("/cars/{id}")
    public ResponseEntity<Car> updateCar(@PathVariable Long id,
                                         @Valid @RequestBody AdminCarRequest request) {
        return ResponseEntity.ok(adminService.updateCar(id, request));
    }

    @DeleteMapping("/cars/{id}")
    public ResponseEntity<Map<String, Object>> deleteCar(@PathVariable Long id) {
        adminService.deleteCar(id);
        return ResponseEntity.ok(Map.of("success", true, "message", "Vehicle deleted from global catalog"));
    }

    // ==================== GLOBAL PARTS CATALOG ====================

    @GetMapping("/parts")
    public ResponseEntity<List<Part>> getAllParts() {
        return ResponseEntity.ok(adminService.getAllParts());
    }

    @PostMapping("/parts")
    public ResponseEntity<Part> createPart(@Valid @RequestBody AdminPartRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(adminService.createPart(request));
    }

    @PutMapping("/parts/{id}")
    public ResponseEntity<Part> updatePart(@PathVariable Long id,
                                           @Valid @RequestBody AdminPartRequest request) {
        return ResponseEntity.ok(adminService.updatePart(id, request));
    }

    @DeleteMapping("/parts/{id}")
    public ResponseEntity<Map<String, Object>> deletePart(@PathVariable Long id) {
        adminService.deletePart(id);
        return ResponseEntity.ok(Map.of("success", true, "message", "Part deleted from global catalog"));
    }

    // ==================== PLATFORM METRICS & AUDIT LOGS ====================

    @GetMapping("/metrics")
    public ResponseEntity<AdminPlatformMetricsDTO> getPlatformMetrics() {
        return ResponseEntity.ok(adminService.getPlatformMetrics());
    }

    @GetMapping("/audit-logs")
    public ResponseEntity<List<AuditLogDTO>> getAuditLogs(@RequestParam(required = false) String entityType) {
        return ResponseEntity.ok(adminService.getAuditLogs(entityType));
    }
}

