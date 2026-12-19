package com.virtualtune.dto;

import java.util.List;

/**
 * Request payload for updating workshop profile (GP-01) and White-label settings (WL-01..03).
 */
public class GarageProfileUpdateRequest {
    private String garageName;
    private String displayName;
    private String address;
    private String city;
    private String phone;
    private String email;
    private String website;
    private String workingHours;
    private String description;
    private List<String> services;
    private String primaryColor;
    private Boolean hidePlatformBrand;

    public GarageProfileUpdateRequest() {
        // Default constructor for JSON deserialization
    }

    public String getGarageName() { return garageName; }
    public void setGarageName(String garageName) { this.garageName = garageName; }

    public String getDisplayName() { return displayName; }
    public void setDisplayName(String displayName) { this.displayName = displayName; }

    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }

    public String getCity() { return city; }
    public void setCity(String city) { this.city = city; }

    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getWebsite() { return website; }
    public void setWebsite(String website) { this.website = website; }

    public String getWorkingHours() { return workingHours; }
    public void setWorkingHours(String workingHours) { this.workingHours = workingHours; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public List<String> getServices() { return services; }
    public void setServices(List<String> services) { this.services = services; }

    public String getPrimaryColor() { return primaryColor; }
    public void setPrimaryColor(String primaryColor) { this.primaryColor = primaryColor; }

    public Boolean getHidePlatformBrand() { return hidePlatformBrand; }
    public void setHidePlatformBrand(Boolean hidePlatformBrand) { this.hidePlatformBrand = hidePlatformBrand; }
}
