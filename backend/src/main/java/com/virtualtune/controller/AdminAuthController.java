package com.virtualtune.controller;

import com.virtualtune.dto.GarageBrandingDTO;
import com.virtualtune.dto.UserDTO;
import com.virtualtune.repository.GarageRepository;
import com.virtualtune.service.EmailVerificationService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Platform Admin endpoints for Flow 1: manual owner email verification (ADM-09) and garage filter list.
 */
@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminAuthController {

    private final EmailVerificationService emailVerificationService;
    private final GarageRepository garageRepository;

    public AdminAuthController(EmailVerificationService emailVerificationService,
                               GarageRepository garageRepository) {
        this.emailVerificationService = emailVerificationService;
        this.garageRepository = garageRepository;
    }

    @PostMapping("/users/{id}/verify-email")
    public ResponseEntity<UserDTO> verifyOwnerManually(@PathVariable Long id) {
        return ResponseEntity.ok(emailVerificationService.adminVerifyUserManually(id));
    }

    @GetMapping("/garages/filter-options")
    public ResponseEntity<List<GarageBrandingDTO>> listGaragesForFilter() {
        List<GarageBrandingDTO> garages = garageRepository.findAll().stream()
                .map(GarageBrandingDTO::fromEntity)
                .toList();
        return ResponseEntity.ok(garages);
    }
}
