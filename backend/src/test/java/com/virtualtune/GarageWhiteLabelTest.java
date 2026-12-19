package com.virtualtune;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.virtualtune.dto.CreateBuildRequest;
import com.virtualtune.dto.GarageProfileUpdateRequest;
import com.virtualtune.dto.LoginRequest;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.nio.charset.StandardCharsets;
import java.util.List;

import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
public class GarageWhiteLabelTest {

    private static final byte[] MINIMAL_VALID_PNG = new byte[]{
            (byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A,
            0x00, 0x00, 0x00, 0x0D, 0x49, 0x48, 0x44, 0x52,
            0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
            0x08, 0x06, 0x00, 0x00, 0x00, 0x1F, 0x15, (byte) 0xC4, (byte) 0x89
    };

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    private String loginAndGetToken(String username) throws Exception {
        LoginRequest req = new LoginRequest(username, "password123");
        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode json = objectMapper.readTree(result.getResponse().getContentAsString());
        return json.get("token").asText();
    }

    @Test
    @DisplayName("1. GET /api/garage/profile requires authentication and GET /api/garage/plans lists 3 tiers")
    void testAuthAndPlansEndpoint() throws Exception {
        mockMvc.perform(get("/api/garage/profile"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/garage/plans"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(3)))
                .andExpect(jsonPath("$[0].code", is("STARTER")))
                .andExpect(jsonPath("$[0].whiteLabelColor", is(false)))
                .andExpect(jsonPath("$[1].code", is("PRO")))
                .andExpect(jsonPath("$[1].whiteLabelColor", is(true)))
                .andExpect(jsonPath("$[1].hidePlatformBrand", is(false)))
                .andExpect(jsonPath("$[2].code", is("BUSINESS")))
                .andExpect(jsonPath("$[2].hidePlatformBrand", is(true)));
    }

    @Test
    @DisplayName("2. Starter owner updates GP-01 profile/services but is blocked from custom color & hide-brand")
    void testStarterPlanGatingAndProfileUpdate() throws Exception {
        String starterToken = loginAndGetToken("owner_starter");

        mockMvc.perform(get("/api/garage/profile")
                        .header("Authorization", "Bearer " + starterToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.canEdit", is(true)))
                .andExpect(jsonPath("$.subscription.planCode", is("STARTER")))
                .andExpect(jsonPath("$.primaryColor", is("#0213B2")))
                .andExpect(jsonPath("$.hidePlatformBrand", is(false)));

        GarageProfileUpdateRequest validUpdate = new GarageProfileUpdateRequest();
        validUpdate.setDisplayName("Hanoi Apex Motorsport Studio");
        validUpdate.setAddress("88 Le Van Luong Ext, Thanh Xuan");
        validUpdate.setServices(List.of("Exhaust Tuning", "Forged Fitment", "PPF Wrapping"));
        validUpdate.setPrimaryColor("#0213B2");
        validUpdate.setHidePlatformBrand(false);

        mockMvc.perform(put("/api/garage/profile")
                        .header("Authorization", "Bearer " + starterToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(validUpdate)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.displayName", is("Hanoi Apex Motorsport Studio")))
                .andExpect(jsonPath("$.services", hasSize(3)));

        GarageProfileUpdateRequest lockedColorReq = new GarageProfileUpdateRequest();
        lockedColorReq.setPrimaryColor("#DC2626");
        mockMvc.perform(put("/api/garage/profile")
                        .header("Authorization", "Bearer " + starterToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(lockedColorReq)))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.error", is("PLAN_UPGRADE_REQUIRED")));

        GarageProfileUpdateRequest lockedHideReq = new GarageProfileUpdateRequest();
        lockedHideReq.setHidePlatformBrand(true);
        mockMvc.perform(put("/api/garage/profile")
                        .header("Authorization", "Bearer " + starterToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(lockedHideReq)))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.error", is("PLAN_UPGRADE_REQUIRED")));
    }

    @Test
    @DisplayName("3. Pro trial owner can customize primaryColor but cannot hide VIRTUAL TUNE; Business owner can do both")
    void testProAndBusinessTierGating() throws Exception {
        String proToken = loginAndGetToken("admin_garage");

        GarageProfileUpdateRequest proColorReq = new GarageProfileUpdateRequest();
        proColorReq.setPrimaryColor("#EA580C");
        proColorReq.setHidePlatformBrand(false);
        mockMvc.perform(put("/api/garage/profile")
                        .header("Authorization", "Bearer " + proToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(proColorReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.primaryColor", is("#EA580C")))
                .andExpect(jsonPath("$.hidePlatformBrand", is(false)));

        GarageProfileUpdateRequest proHideReq = new GarageProfileUpdateRequest();
        proHideReq.setHidePlatformBrand(true);
        mockMvc.perform(put("/api/garage/profile")
                        .header("Authorization", "Bearer " + proToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(proHideReq)))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.error", is("PLAN_UPGRADE_REQUIRED")));

        String bizToken = loginAndGetToken("owner_business");
        GarageProfileUpdateRequest bizReq = new GarageProfileUpdateRequest();
        bizReq.setDisplayName("Danang Carbon Lab Official");
        bizReq.setPrimaryColor("#DC2626");
        bizReq.setHidePlatformBrand(true);
        mockMvc.perform(put("/api/garage/profile")
                        .header("Authorization", "Bearer " + bizToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(bizReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.displayName", is("Danang Carbon Lab Official")))
                .andExpect(jsonPath("$.primaryColor", is("#DC2626")))
                .andExpect(jsonPath("$.hidePlatformBrand", is(true)));
    }

    @Test
    @DisplayName("4. STAFF user can view garage profile as read-only but gets 403 on profile update or logo upload")
    void testStaffReadOnlyEnforcement() throws Exception {
        String staffToken = loginAndGetToken("tech_junior");

        mockMvc.perform(get("/api/garage/profile")
                        .header("Authorization", "Bearer " + staffToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.canEdit", is(false)));

        GarageProfileUpdateRequest req = new GarageProfileUpdateRequest();
        req.setDisplayName("Unauthorized Edit");
        mockMvc.perform(put("/api/garage/profile")
                        .header("Authorization", "Bearer " + staffToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isForbidden());

        MockMultipartFile png = new MockMultipartFile("file", "logo.png", "image/png", MINIMAL_VALID_PNG);
        mockMvc.perform(multipart("/api/garage/logo")
                        .file(png)
                        .header("Authorization", "Bearer " + staffToken))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("5. Logo upload validates magic bytes, SVG XSS safety, max size, and serves publicly")
    void testLogoUploadValidationAndServing() throws Exception {
        String ownerToken = loginAndGetToken("owner_business");

        // Spoofed PNG (actually plain text) -> rejected 400
        MockMultipartFile fakePng = new MockMultipartFile(
                "file", "fake.png", "image/png", "not-actually-a-png".getBytes(StandardCharsets.UTF_8)
        );
        mockMvc.perform(multipart("/api/garage/logo")
                        .file(fakePng)
                        .header("Authorization", "Bearer " + ownerToken))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message", containsString("Unsupported file format")));

        // Unsafe SVG with <script> -> rejected 400
        MockMultipartFile badSvg = new MockMultipartFile(
                "file", "xss.svg", "image/svg+xml",
                "<svg xmlns='http://www.w3.org/2000/svg'><script>alert(1)</script></svg>".getBytes(StandardCharsets.UTF_8)
        );
        mockMvc.perform(multipart("/api/garage/logo")
                        .file(badSvg)
                        .header("Authorization", "Bearer " + ownerToken))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message", containsString("disallowed")));

        // Oversized > 2MB -> rejected 400
        byte[] huge = new byte[2 * 1024 * 1024 + 128];
        System.arraycopy(MINIMAL_VALID_PNG, 0, huge, 0, MINIMAL_VALID_PNG.length);
        MockMultipartFile tooLarge = new MockMultipartFile("file", "big.png", "image/png", huge);
        mockMvc.perform(multipart("/api/garage/logo")
                        .file(tooLarge)
                        .header("Authorization", "Bearer " + ownerToken))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message", containsString("maximum allowed size")));

        // Unsafe SVG with xlink:href javascript -> rejected 400
        MockMultipartFile badHrefSvg = new MockMultipartFile(
                "file", "href-xss.svg", "image/svg+xml",
                "<svg xmlns='http://www.w3.org/2000/svg'><a xlink:href='javascript:alert(1)'><rect/></a></svg>".getBytes(StandardCharsets.UTF_8)
        );
        mockMvc.perform(multipart("/api/garage/logo")
                        .file(badHrefSvg)
                        .header("Authorization", "Bearer " + ownerToken))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message", containsString("disallowed")));

        // Valid SVG -> served with strict sandboxed CSP + Vary: Origin
        MockMultipartFile validSvg = new MockMultipartFile(
                "file", "clean.svg", "image/svg+xml",
                "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'><circle cx='12' cy='12' r='10'/></svg>".getBytes(StandardCharsets.UTF_8)
        );
        MvcResult svgUploadRes = mockMvc.perform(multipart("/api/garage/logo")
                        .file(validSvg)
                        .header("Authorization", "Bearer " + ownerToken))
                .andExpect(status().isOk())
                .andReturn();
        String svgLogoPath = objectMapper.readTree(svgUploadRes.getResponse().getContentAsString())
                .get("logoUrl").asText().split("\\?")[0];
        mockMvc.perform(get(svgLogoPath))
                .andExpect(status().isOk())
                .andExpect(content().contentType("image/svg+xml"))
                .andExpect(header().string("Vary", "Origin"))
                .andExpect(header().string("Content-Security-Policy", containsString("sandbox")));

        // Valid > 100KB PNG -> verifies no VARBINARY(255) truncation & publicly accessible
        byte[] largeValidPng = new byte[120 * 1024];
        System.arraycopy(MINIMAL_VALID_PNG, 0, largeValidPng, 0, MINIMAL_VALID_PNG.length);
        MockMultipartFile validPng = new MockMultipartFile("file", "brand-hd.png", "image/png", largeValidPng);
        MvcResult uploadRes = mockMvc.perform(multipart("/api/garage/logo")
                        .file(validPng)
                        .header("Authorization", "Bearer " + ownerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.hasCustomLogo", is(true)))
                .andExpect(jsonPath("$.logoUrl", containsString("/api/garage/")))
                .andReturn();

        JsonNode uploadedJson = objectMapper.readTree(uploadRes.getResponse().getContentAsString());
        String logoPath = uploadedJson.get("logoUrl").asText().split("\\?")[0];

        mockMvc.perform(get(logoPath))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.IMAGE_PNG))
                .andExpect(header().string("Vary", "Origin"))
                .andExpect(header().string("X-Content-Type-Options", "nosniff"))
                .andExpect(content().bytes(largeValidPng));
    }

    @Test
    @DisplayName("6. Public shared 3D build link isolates Garage A vs Garage B branding cleanly")
    void testCrossGarageShareBrandingIsolation() throws Exception {
        String starterToken = loginAndGetToken("owner_starter");
        String bizToken = loginAndGetToken("owner_business");

        CreateBuildRequest buildReqA = new CreateBuildRequest();
        buildReqA.setCarSlug("ferrari-458");
        buildReqA.setBuildName("Starter Workshop Build");
        buildReqA.setForceNew(true);

        MvcResult resA = mockMvc.perform(post("/api/builds")
                        .header("Authorization", "Bearer " + starterToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(buildReqA)))
                .andExpect(status().isOk())
                .andReturn();
        String shareCodeA = objectMapper.readTree(resA.getResponse().getContentAsString()).get("shareCode").asText();

        CreateBuildRequest buildReqB = new CreateBuildRequest();
        buildReqB.setCarSlug("ferrari-458");
        buildReqB.setBuildName("Business Workshop Build");
        buildReqB.setForceNew(true);

        MvcResult resB = mockMvc.perform(post("/api/builds")
                        .header("Authorization", "Bearer " + bizToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(buildReqB)))
                .andExpect(status().isOk())
                .andReturn();
        String shareCodeB = objectMapper.readTree(resB.getResponse().getContentAsString()).get("shareCode").asText();

        // Guest opens Garage A build -> sees only Garage A branding & never leaks passwordHash
        mockMvc.perform(get("/api/builds/" + shareCodeA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.passwordHash").doesNotExist())
                .andExpect(jsonPath("$.garageBranding.garageCode", is("GARAGE-HN-02")))
                .andExpect(jsonPath("$.garageBranding.hidePlatformBrand", is(false)))
                .andExpect(jsonPath("$.garageBranding.whiteLabelColorAllowed", is(false)));

        // Guest opens Garage B build -> sees only Garage B branding with hidePlatformBrand=true
        mockMvc.perform(get("/api/builds/" + shareCodeB))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.passwordHash").doesNotExist())
                .andExpect(jsonPath("$.garageBranding.garageCode", is("GARAGE-DN-03")))
                .andExpect(jsonPath("$.garageBranding.hidePlatformBrand", is(true)))
                .andExpect(jsonPath("$.garageBranding.whiteLabelColorAllowed", is(true)));
    }
}
