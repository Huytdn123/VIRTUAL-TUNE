package com.virtualtune.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;

/**
 * Request DTO for creating/updating global Parts in Platform Admin (ADM-06).
 * Enforces mandatory publishing fields: SKU, name, category, brand, specifications,
 * compatibleVehicles, and priceVnd.
 */
public class AdminPartRequest {
    @NotBlank(message = "Part SKU is required")
    private String sku;

    @NotBlank(message = "Part name is required")
    private String partName;

    @NotBlank(message = "Part category is required")
    private String category;

    @NotBlank(message = "Brand is required")
    private String brand;

    @NotBlank(message = "Technical specifications are required")
    private String specifications;

    @NotBlank(message = "Compatible vehicles list is required")
    private String compatibleVehicles;

    @NotNull(message = "List price (VND) is required")
    @Min(value = 0, message = "List price must be >= 0")
    private Long priceVnd;

    @Min(value = 0, message = "Default stock quantity must be >= 0")
    private Integer stockQuantity = 10;

    private String legalComplianceStatus = "PASS";
    private String imageUrl;
    private String assetUrl;
    private String material;
    private String badge;
    private BigDecimal rating;

    private String boltPattern;
    private BigDecimal wheelDiameterInch;
    private BigDecimal wheelWidthInch;
    private Integer offsetEt;
    private BigDecimal centerBoreMm;
    private BigDecimal minWheelDiameterInch;
    private Integer brakeDiscDiameterMm;
    private String dataSource;

    public String getSku() { return sku; }
    public void setSku(String sku) { this.sku = sku; }

    public String getPartName() { return partName; }
    public void setPartName(String partName) { this.partName = partName; }

    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }

    public String getBrand() { return brand; }
    public void setBrand(String brand) { this.brand = brand; }

    public String getSpecifications() { return specifications; }
    public void setSpecifications(String specifications) { this.specifications = specifications; }

    public String getCompatibleVehicles() { return compatibleVehicles; }
    public void setCompatibleVehicles(String compatibleVehicles) { this.compatibleVehicles = compatibleVehicles; }

    public Long getPriceVnd() { return priceVnd; }
    public void setPriceVnd(Long priceVnd) { this.priceVnd = priceVnd; }

    public Integer getStockQuantity() { return stockQuantity; }
    public void setStockQuantity(Integer stockQuantity) { this.stockQuantity = stockQuantity; }

    public String getLegalComplianceStatus() { return legalComplianceStatus; }
    public void setLegalComplianceStatus(String legalComplianceStatus) { this.legalComplianceStatus = legalComplianceStatus; }

    public String getImageUrl() { return imageUrl; }
    public void setImageUrl(String imageUrl) { this.imageUrl = imageUrl; }

    public String getAssetUrl() { return assetUrl; }
    public void setAssetUrl(String assetUrl) { this.assetUrl = assetUrl; }

    public String getMaterial() { return material; }
    public void setMaterial(String material) { this.material = material; }

    public String getBadge() { return badge; }
    public void setBadge(String badge) { this.badge = badge; }

    public BigDecimal getRating() { return rating; }
    public void setRating(BigDecimal rating) { this.rating = rating; }

    public String getBoltPattern() { return boltPattern; }
    public void setBoltPattern(String boltPattern) { this.boltPattern = boltPattern; }

    public BigDecimal getWheelDiameterInch() { return wheelDiameterInch; }
    public void setWheelDiameterInch(BigDecimal wheelDiameterInch) { this.wheelDiameterInch = wheelDiameterInch; }

    public BigDecimal getWheelWidthInch() { return wheelWidthInch; }
    public void setWheelWidthInch(BigDecimal wheelWidthInch) { this.wheelWidthInch = wheelWidthInch; }

    public Integer getOffsetEt() { return offsetEt; }
    public void setOffsetEt(Integer offsetEt) { this.offsetEt = offsetEt; }

    public BigDecimal getCenterBoreMm() { return centerBoreMm; }
    public void setCenterBoreMm(BigDecimal centerBoreMm) { this.centerBoreMm = centerBoreMm; }

    public BigDecimal getMinWheelDiameterInch() { return minWheelDiameterInch; }
    public void setMinWheelDiameterInch(BigDecimal minWheelDiameterInch) { this.minWheelDiameterInch = minWheelDiameterInch; }

    public Integer getBrakeDiscDiameterMm() { return brakeDiscDiameterMm; }
    public void setBrakeDiscDiameterMm(Integer brakeDiscDiameterMm) { this.brakeDiscDiameterMm = brakeDiscDiameterMm; }

    public String getDataSource() { return dataSource; }
    public void setDataSource(String dataSource) { this.dataSource = dataSource; }
}

