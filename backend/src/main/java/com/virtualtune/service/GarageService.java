package com.virtualtune.service;

import com.virtualtune.dto.GarageProfileResponse;
import com.virtualtune.dto.GarageProfileUpdateRequest;
import com.virtualtune.dto.PlanDTO;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

/**
 * Workshop profile (GP-01) and White-label branding (WL-01..03) management service.
 */
public interface GarageService {

    record LogoResource(byte[] data, String contentType) {}

    GarageProfileResponse getCurrentGarageProfile(Integer requestedGarageId);

    GarageProfileResponse updateCurrentGarageProfile(Integer requestedGarageId, GarageProfileUpdateRequest request);

    GarageProfileResponse uploadGarageLogo(Integer requestedGarageId, MultipartFile file);

    GarageProfileResponse removeGarageLogo(Integer requestedGarageId);

    LogoResource getGarageLogoBinary(Integer garageId);

    List<PlanDTO> getAvailablePlans();
}
