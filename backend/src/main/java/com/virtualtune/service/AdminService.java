package com.virtualtune.service;

import com.virtualtune.dto.*;
import com.virtualtune.model.Car;
import com.virtualtune.model.Part;

import java.util.List;

public interface AdminService {

    // Garages & Subscriptions (ADM-01, ADM-03, ADM-04)
    List<AdminGarageDTO> getAllGarages();
    AdminGarageDTO createGarage(AdminGarageRequest request);
    AdminGarageDTO updateGarage(Integer garageId, AdminGarageRequest request);
    AdminGarageDTO setGarageLockStatus(Integer garageId, boolean locked);
    void deleteGarage(Integer garageId);
    AdminGarageDTO activateSubscription(Integer garageId, ActivateSubscriptionRequest request);

    // Plans (ADM-02)
    List<AdminPlanDTO> getAllPlans();
    AdminPlanDTO createPlan(AdminPlanRequest request);
    AdminPlanDTO updatePlan(Integer planId, AdminPlanRequest request);

    // Global Cars Catalog (ADM-05)
    List<Car> getAllCars();
    Car createCar(AdminCarRequest request);
    Car updateCar(Long carId, AdminCarRequest request);
    void deleteCar(Long carId);

    // Global Parts Catalog (ADM-06)
    List<Part> getAllParts();
    Part createPart(AdminPartRequest request);
    Part updatePart(Long partId, AdminPartRequest request);
    void deletePart(Long partId);

    // Platform Metrics (ADM-07) & Audit Log (ADM-08)
    AdminPlatformMetricsDTO getPlatformMetrics();
    List<AuditLogDTO> getAuditLogs(String entityType);
}

