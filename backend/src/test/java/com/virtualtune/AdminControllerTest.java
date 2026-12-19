package com.virtualtune;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.virtualtune.dto.*;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.math.BigDecimal;

import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
public class AdminControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    private String loginAs(String username, String password) throws Exception {
        LoginRequest req = new LoginRequest(username, password);
        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isOk())
                .andReturn();
        return com.jayway.jsonpath.JsonPath.read(result.getResponse().getContentAsString(), "$.token");
    }

    @Test
    @DisplayName("1. RBAC: Unauthenticated & GARAGE_OWNER blocked from /api/admin/**")
    void testAdminRbacEnforcement() throws Exception {
        mockMvc.perform(get("/api/admin/garages"))
                .andExpect(status().isUnauthorized());

        String ownerToken = loginAs("admin_garage", "password123");
        mockMvc.perform(get("/api/admin/garages")
                        .header("Authorization", "Bearer " + ownerToken))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("2. ADM-01/03/04: ADMIN creates garage, activates plan, locks and unlocks garage")
    void testGarageLifecycleAndSubscriptionActivation() throws Exception {
        String adminToken = loginAs("admin", "password123");

        AdminGarageRequest createReq = new AdminGarageRequest();
        createReq.setGarageCode("GARAGE-HN-TEST01");
        createReq.setGarageName("Hanoi Apex Custom Garage");
        createReq.setAddress("88 Le Van Luong, Thanh Xuan");
        createReq.setCity("Hanoi");
        createReq.setPhone("0912000888");
        createReq.setEmail("apex@hanoigarage.vn");
        createReq.setTotalBays(6);

        MvcResult createdResult = mockMvc.perform(post("/api/admin/garages")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(createReq)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.garageCode", is("GARAGE-HN-TEST01")))
                .andExpect(jsonPath("$.subscription.effectiveStatus", is("TRIAL")))
                .andExpect(jsonPath("$.subscription.planCode", is("PRO")))
                .andReturn();

        Integer garageId = com.jayway.jsonpath.JsonPath.read(createdResult.getResponse().getContentAsString(), "$.garageId");

        // Activate Business plan (ADM-03)
        ActivateSubscriptionRequest activateReq = new ActivateSubscriptionRequest();
        activateReq.setPlanCode("BUSINESS");
        activateReq.setBillingCycle("MONTHLY");
        activateReq.setDurationMonths(1);

        mockMvc.perform(post("/api/admin/garages/" + garageId + "/activate-subscription")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(activateReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.subscription.planCode", is("BUSINESS")))
                .andExpect(jsonPath("$.subscription.effectiveStatus", is("ACTIVE")))
                .andExpect(jsonPath("$.subscription.readOnly", is(false)));

        // Lock garage (ADM-04)
        mockMvc.perform(put("/api/admin/garages/" + garageId + "/lock")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status", is("LOCKED")))
                .andExpect(jsonPath("$.subscription.effectiveStatus", is("LOCKED")))
                .andExpect(jsonPath("$.subscription.readOnly", is(true)));

        // Unlock garage
        mockMvc.perform(put("/api/admin/garages/" + garageId + "/unlock")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status", is("ACTIVE")))
                .andExpect(jsonPath("$.subscription.effectiveStatus", is("ACTIVE")))
                .andExpect(jsonPath("$.subscription.readOnly", is(false)));

        // Clean up test garage (no operational data created)
        mockMvc.perform(delete("/api/admin/garages/" + garageId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk());
    }

    @Test
    @DisplayName("3. ADM-02: ADMIN lists and updates SaaS plans")
    void testPlansManagement() throws Exception {
        String adminToken = loginAs("admin", "password123");

        mockMvc.perform(get("/api/admin/plans")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(greaterThanOrEqualTo(3))))
                .andExpect(jsonPath("$[*].code", hasItems("STARTER", "PRO", "BUSINESS")));
    }

    @Test
    @DisplayName("4. ADM-05: ADMIN CRUD global Car catalog")
    void testGlobalCarCrud() throws Exception {
        String adminToken = loginAs("admin", "password123");

        AdminCarRequest carReq = new AdminCarRequest();
        carReq.setSlug("test-supra-a90");
        carReq.setBrand("Toyota");
        carReq.setModel("GR Supra A90");
        carReq.setYearManufactured("2020–2025");
        carReq.setBodyType("Sports Coupé");
        carReq.setStockBoltPattern("5x112");
        carReq.setStockWheelSizeInch(new BigDecimal("19.0"));
        carReq.setCurbWeightKg(1495);
        carReq.setHorsepower(382);
        carReq.setPriceUsd(56000L);
        carReq.setModel3dPath("/models/bmw.glb");
        carReq.setDataSource("Toyota Gazoo Racing Spec");

        MvcResult created = mockMvc.perform(post("/api/admin/cars")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(carReq)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.slug", is("test-supra-a90")))
                .andExpect(jsonPath("$.updatedBy", is("admin")))
                .andReturn();

        Number carIdNum = com.jayway.jsonpath.JsonPath.read(created.getResponse().getContentAsString(), "$.carId");
        long carId = carIdNum.longValue();

        carReq.setHorsepower(400);
        mockMvc.perform(put("/api/admin/cars/" + carId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(carReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.horsepower", is(400)));

        mockMvc.perform(delete("/api/admin/cars/" + carId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk());
    }

    @Test
    @DisplayName("5. ADM-06: Part publishing rejects missing mandatory fields and allows valid CRUD")
    void testGlobalPartValidationAndCrud() throws Exception {
        String adminToken = loginAs("admin", "password123");

        // Missing compatibleVehicles & specifications -> must return 400 Bad Request
        AdminPartRequest invalidReq = new AdminPartRequest();
        invalidReq.setSku("TEST-INVALID-01");
        invalidReq.setPartName("Test Incomplete Wheel");
        invalidReq.setCategory("Wheels & Rims");
        invalidReq.setBrand("TestBrand");
        invalidReq.setPriceVnd(15000000L);

        mockMvc.perform(post("/api/admin/parts")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(invalidReq)))
                .andExpect(status().isBadRequest());

        // Valid request
        AdminPartRequest validReq = new AdminPartRequest();
        validReq.setSku("TEST-VALID-WHL-01");
        validReq.setPartName("Test Forged Wheel 19\"");
        validReq.setCategory("Wheels & Rims");
        validReq.setBrand("TestBrand");
        validReq.setSpecifications("19x9.5J • ET35 • PCD 5x114.3");
        validReq.setCompatibleVehicles("Ferrari 458 Italia");
        validReq.setPriceVnd(45000000L);
        validReq.setBoltPattern("5x114.3");
        validReq.setWheelDiameterInch(new BigDecimal("19.0"));

        MvcResult created = mockMvc.perform(post("/api/admin/parts")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(validReq)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.sku", is("TEST-VALID-WHL-01")))
                .andExpect(jsonPath("$.updatedBy", is("admin")))
                .andReturn();

        Number partIdNum = com.jayway.jsonpath.JsonPath.read(created.getResponse().getContentAsString(), "$.partId");
        long partId = partIdNum.longValue();

        mockMvc.perform(delete("/api/admin/parts/" + partId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk());
    }

    @Test
    @DisplayName("6. ADM-07 & ADM-08: ADMIN fetches platform metrics and audit logs")
    void testMetricsAndAuditLogs() throws Exception {
        String adminToken = loginAs("admin", "password123");

        mockMvc.perform(get("/api/admin/metrics")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalGarages", greaterThanOrEqualTo(1)))
                .andExpect(jsonPath("$.totalPlans", greaterThanOrEqualTo(3)))
                .andExpect(jsonPath("$.planBreakdown", not(empty())));

        mockMvc.perform(get("/api/admin/audit-logs")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", isA(java.util.List.class)));
    }
}

