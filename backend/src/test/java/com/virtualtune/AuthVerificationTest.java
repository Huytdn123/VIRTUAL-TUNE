package com.virtualtune;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.virtualtune.dto.LoginRequest;
import com.virtualtune.service.RateLimitService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
public class AuthVerificationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private RateLimitService rateLimitService;

    @BeforeEach
    void resetRateLimits() {
        rateLimitService.clearAllForTests();
    }

    @Test
    @DisplayName("1. GARAGE_OWNER login successfully and returns valid JWT and role")
    void testGarageOwnerLogin() throws Exception {
        LoginRequest req = new LoginRequest("admin_garage", "password123");

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success", is(true)))
                .andExpect(jsonPath("$.token", notNullValue()))
                .andExpect(jsonPath("$.user.username", is("admin_garage")))
                .andExpect(jsonPath("$.user.role", is("GARAGE_OWNER")))
                .andExpect(jsonPath("$.user.emailVerified", is(true)));
    }

    @Test
    @DisplayName("2. LEAD_TECHNICIAN login successfully and returns valid JWT and role")
    void testLeadTechnicianLogin() throws Exception {
        LoginRequest req = new LoginRequest("tech_lead", "password123");

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success", is(true)))
                .andExpect(jsonPath("$.token", notNullValue()))
                .andExpect(jsonPath("$.user.username", is("tech_lead")))
                .andExpect(jsonPath("$.user.role", is("LEAD_TECHNICIAN")));
    }

    @Test
    @DisplayName("3. End-customer demo account customer_vip is removed per SRS A3")
    void testCustomerVipRemoved() throws Exception {
        LoginRequest req = new LoginRequest("customer_vip", "password123");

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message", is("Email hoặc mật khẩu không đúng")));
    }

    @Test
    @DisplayName("3b. STAFF (Technician & Sales work groups) login successfully")
    void testStaffLogin() throws Exception {
        LoginRequest techReq = new LoginRequest("tech_junior", "password123");
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(techReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success", is(true)))
                .andExpect(jsonPath("$.token", notNullValue()))
                .andExpect(jsonPath("$.user.username", is("tech_junior")))
                .andExpect(jsonPath("$.user.role", is("STAFF")))
                .andExpect(jsonPath("$.user.workGroup", is("TECHNICIAN")));

        LoginRequest salesReq = new LoginRequest("sales_staff", "password123");
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(salesReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.username", is("sales_staff")))
                .andExpect(jsonPath("$.user.role", is("STAFF")))
                .andExpect(jsonPath("$.user.workGroup", is("SALES")));
    }

    @Test
    @DisplayName("4. Failed login with wrong password returns 401 with generic Vietnamese error")
    void testWrongPassword() throws Exception {
        LoginRequest req = new LoginRequest("tech_lead", "wrongpassword");

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message", is("Email hoặc mật khẩu không đúng")));
    }

    @Test
    @DisplayName("5. Failed login with unknown username returns 401 with same generic error")
    void testUnknownUser() throws Exception {
        LoginRequest req = new LoginRequest("unknown_user_999", "password123");

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message", is("Email hoặc mật khẩu không đúng")));
    }

    @Test
    @DisplayName("6. GET /api/auth/me without token returns 401 Unauthorized")
    void testGetMeWithoutToken() throws Exception {
        mockMvc.perform(get("/api/auth/me"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("7. GET /api/auth/me with valid Bearer token returns UserDTO")
    void testGetMeWithToken() throws Exception {
        LoginRequest req = new LoginRequest("admin_garage", "password123");
        MvcResult loginResult = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isOk())
                .andReturn();

        String token = com.jayway.jsonpath.JsonPath.read(loginResult.getResponse().getContentAsString(), "$.token");

        mockMvc.perform(get("/api/auth/me")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.username", is("admin_garage")))
                .andExpect(jsonPath("$.fullName", is("Tuan Tran")))
                .andExpect(jsonPath("$.role", is("GARAGE_OWNER")));
    }

    @Test
    @DisplayName("8. RBAC enforcement: STAFF cannot access /api/auth/users (403 Forbidden)")
    void testStaffCannotAccessTeamUsers() throws Exception {
        LoginRequest req = new LoginRequest("sales_staff", "password123");
        MvcResult loginResult = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isOk())
                .andReturn();

        String token = com.jayway.jsonpath.JsonPath.read(loginResult.getResponse().getContentAsString(), "$.token");

        mockMvc.perform(get("/api/auth/users")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("9. RBAC enforcement: GARAGE_OWNER can access /api/auth/users (200 OK)")
    void testGarageOwnerCanAccessTeamUsers() throws Exception {
        LoginRequest req = new LoginRequest("admin_garage", "password123");
        MvcResult loginResult = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isOk())
                .andReturn();

        String token = com.jayway.jsonpath.JsonPath.read(loginResult.getResponse().getContentAsString(), "$.token");

        mockMvc.perform(get("/api/auth/users")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", is(not(empty()))));
    }

    @Test
    @DisplayName("10. Invalid token is rejected with 401 Unauthorized")
    void testInvalidToken() throws Exception {
        mockMvc.perform(get("/api/auth/me")
                        .header("Authorization", "Bearer invalid.fake.token.here"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("11. GET /api/cars returns official seeded 3D fleet")
    void testGetAllCarsIncludesOfficial3DFleet() throws Exception {
        mockMvc.perform(get("/api/cars"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", not(empty())))
                .andExpect(jsonPath("$[?(@.slug == 'ferrari-458')].brand").value(hasItem("Ferrari")))
                .andExpect(jsonPath("$[?(@.slug == 'porsche-gt3')].brand").value(hasItem("Porsche")));
    }
}
