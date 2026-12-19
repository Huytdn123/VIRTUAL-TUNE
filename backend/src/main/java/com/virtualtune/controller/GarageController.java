package com.virtualtune.controller;

import com.virtualtune.dto.GarageProfileResponse;
import com.virtualtune.dto.GarageProfileUpdateRequest;
import com.virtualtune.dto.PlanDTO;
import com.virtualtune.service.GarageService;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.concurrent.TimeUnit;

@RestController
@RequestMapping("/api/garage")
public class GarageController {

    private final GarageService garageService;

    public GarageController(GarageService garageService) {
        this.garageService = garageService;
    }

    @GetMapping("/profile")
    public ResponseEntity<GarageProfileResponse> getGarageProfile(
            @RequestParam(required = false) Integer garageId) {
        return ResponseEntity.ok(garageService.getCurrentGarageProfile(garageId));
    }

    @PutMapping("/profile")
    public ResponseEntity<GarageProfileResponse> updateGarageProfile(
            @RequestParam(required = false) Integer garageId,
            @RequestBody GarageProfileUpdateRequest request) {
        return ResponseEntity.ok(garageService.updateCurrentGarageProfile(garageId, request));
    }

    @PostMapping(value = "/logo", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<GarageProfileResponse> uploadGarageLogo(
            @RequestParam(required = false) Integer garageId,
            @RequestParam("file") MultipartFile file) {
        return ResponseEntity.ok(garageService.uploadGarageLogo(garageId, file));
    }

    @DeleteMapping("/logo")
    public ResponseEntity<GarageProfileResponse> removeGarageLogo(
            @RequestParam(required = false) Integer garageId) {
        return ResponseEntity.ok(garageService.removeGarageLogo(garageId));
    }

    @GetMapping("/{garageId}/logo")
    public ResponseEntity<byte[]> getGarageLogo(
            @PathVariable Integer garageId,
            @RequestParam(value = "v", required = false) String version) {
        GarageService.LogoResource logo = garageService.getGarageLogoBinary(garageId);
        MediaType mediaType = MediaType.parseMediaType(logo.contentType());
        CacheControl cacheControl = (version != null && !version.isBlank())
                ? CacheControl.maxAge(1, TimeUnit.HOURS).cachePublic()
                : CacheControl.noCache().mustRevalidate();
        ResponseEntity.BodyBuilder builder = ResponseEntity.ok()
                .contentType(mediaType)
                .cacheControl(cacheControl)
                .header("Vary", "Origin")
                .header("X-Content-Type-Options", "nosniff");
        if ("image/svg+xml".equalsIgnoreCase(logo.contentType())) {
            builder.header("Content-Security-Policy", "default-src 'none'; style-src 'unsafe-inline'; sandbox");
        }
        return builder.body(logo.data());
    }

    @GetMapping("/plans")
    public ResponseEntity<List<PlanDTO>> getAvailablePlans() {
        return ResponseEntity.ok(garageService.getAvailablePlans());
    }
}
