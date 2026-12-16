package com.virtualtune.dto;

import com.virtualtune.model.Garage;

public class GarageBrandingDTO {
    private Integer garageId;
    private String garageCode;
    private String garageName;
    private String displayName;
    private String logoUrl;
    private String primaryColor;
    private String status;
    private String referralCode;

    public GarageBrandingDTO() {
        // Default constructor for serialization
    }

    public static GarageBrandingDTO fromEntity(Garage garage) {
        if (garage == null) return null;
        GarageBrandingDTO dto = new GarageBrandingDTO();
        dto.setGarageId(garage.getGarageId());
        dto.setGarageCode(garage.getGarageCode());
        dto.setGarageName(garage.getGarageName());
        dto.setDisplayName(garage.getDisplayName());
        dto.setLogoUrl(garage.getLogoUrl());
        dto.setPrimaryColor(garage.getPrimaryColor());
        dto.setStatus(garage.getStatus());
        dto.setReferralCode(garage.getReferralCode());
        return dto;
    }

    public Integer getGarageId() { return garageId; }
    public void setGarageId(Integer garageId) { this.garageId = garageId; }

    public String getGarageCode() { return garageCode; }
    public void setGarageCode(String garageCode) { this.garageCode = garageCode; }

    public String getGarageName() { return garageName; }
    public void setGarageName(String garageName) { this.garageName = garageName; }

    public String getDisplayName() { return displayName; }
    public void setDisplayName(String displayName) { this.displayName = displayName; }

    public String getLogoUrl() { return logoUrl; }
    public void setLogoUrl(String logoUrl) { this.logoUrl = logoUrl; }

    public String getPrimaryColor() { return primaryColor; }
    public void setPrimaryColor(String primaryColor) { this.primaryColor = primaryColor; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getReferralCode() { return referralCode; }
    public void setReferralCode(String referralCode) { this.referralCode = referralCode; }
}
