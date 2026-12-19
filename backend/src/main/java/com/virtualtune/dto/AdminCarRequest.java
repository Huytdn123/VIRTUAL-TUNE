package com.virtualtune.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;

public class AdminCarRequest {
    @NotBlank(message = "Vehicle slug is required")
    private String slug;

    @NotBlank(message = "Brand is required")
    private String brand;

    @NotBlank(message = "Model name is required")
    private String model;

    @NotBlank(message = "Year manufactured is required")
    private String yearManufactured;

    @NotBlank(message = "Body type is required")
    private String bodyType;

    private String tagline;

    @NotBlank(message = "Stock bolt pattern (PCD) is required")
    private String stockBoltPattern;

    @NotNull(message = "Stock wheel size (inch) is required")
    private BigDecimal stockWheelSizeInch;

    private BigDecimal stockWheelWidthInch;
    private Integer stockOffsetEt;
    private BigDecimal stockCenterBoreMm;
    private Integer stockBrakeDiscMm;

    @NotNull(message = "Curb weight (kg) is required")
    @Min(value = 100, message = "Curb weight must be >= 100 kg")
    private Integer curbWeightKg;

    @NotNull(message = "Horsepower is required")
    @Min(value = 1, message = "Horsepower must be >= 1 hp")
    private Integer horsepower;

    @NotNull(message = "Reference price (USD) is required")
    @Min(value = 0, message = "Reference price must be >= 0")
    private Long priceUsd;

    private String badge;
    private String accentColor = "#E60012";
    private String defaultBodyColor = "#CC0000";
    private String defaultRimColor = "#CCCCCC";
    private String defaultGlassColor = "#C8D8F0";

    @NotBlank(message = "3D model path (.glb) is required")
    private String model3dPath;

    private String status = "READY_FOR_3D";
    private String specsJson;
    private String dataSource;

    public String getSlug() { return slug; }
    public void setSlug(String slug) { this.slug = slug; }

    public String getBrand() { return brand; }
    public void setBrand(String brand) { this.brand = brand; }

    public String getModel() { return model; }
    public void setModel(String model) { this.model = model; }

    public String getYearManufactured() { return yearManufactured; }
    public void setYearManufactured(String yearManufactured) { this.yearManufactured = yearManufactured; }

    public String getBodyType() { return bodyType; }
    public void setBodyType(String bodyType) { this.bodyType = bodyType; }

    public String getTagline() { return tagline; }
    public void setTagline(String tagline) { this.tagline = tagline; }

    public String getStockBoltPattern() { return stockBoltPattern; }
    public void setStockBoltPattern(String stockBoltPattern) { this.stockBoltPattern = stockBoltPattern; }

    public BigDecimal getStockWheelSizeInch() { return stockWheelSizeInch; }
    public void setStockWheelSizeInch(BigDecimal stockWheelSizeInch) { this.stockWheelSizeInch = stockWheelSizeInch; }

    public BigDecimal getStockWheelWidthInch() { return stockWheelWidthInch; }
    public void setStockWheelWidthInch(BigDecimal stockWheelWidthInch) { this.stockWheelWidthInch = stockWheelWidthInch; }

    public Integer getStockOffsetEt() { return stockOffsetEt; }
    public void setStockOffsetEt(Integer stockOffsetEt) { this.stockOffsetEt = stockOffsetEt; }

    public BigDecimal getStockCenterBoreMm() { return stockCenterBoreMm; }
    public void setStockCenterBoreMm(BigDecimal stockCenterBoreMm) { this.stockCenterBoreMm = stockCenterBoreMm; }

    public Integer getStockBrakeDiscMm() { return stockBrakeDiscMm; }
    public void setStockBrakeDiscMm(Integer stockBrakeDiscMm) { this.stockBrakeDiscMm = stockBrakeDiscMm; }

    public Integer getCurbWeightKg() { return curbWeightKg; }
    public void setCurbWeightKg(Integer curbWeightKg) { this.curbWeightKg = curbWeightKg; }

    public Integer getHorsepower() { return horsepower; }
    public void setHorsepower(Integer horsepower) { this.horsepower = horsepower; }

    public Long getPriceUsd() { return priceUsd; }
    public void setPriceUsd(Long priceUsd) { this.priceUsd = priceUsd; }

    public String getBadge() { return badge; }
    public void setBadge(String badge) { this.badge = badge; }

    public String getAccentColor() { return accentColor; }
    public void setAccentColor(String accentColor) { this.accentColor = accentColor; }

    public String getDefaultBodyColor() { return defaultBodyColor; }
    public void setDefaultBodyColor(String defaultBodyColor) { this.defaultBodyColor = defaultBodyColor; }

    public String getDefaultRimColor() { return defaultRimColor; }
    public void setDefaultRimColor(String defaultRimColor) { this.defaultRimColor = defaultRimColor; }

    public String getDefaultGlassColor() { return defaultGlassColor; }
    public void setDefaultGlassColor(String defaultGlassColor) { this.defaultGlassColor = defaultGlassColor; }

    public String getModel3dPath() { return model3dPath; }
    public void setModel3dPath(String model3dPath) { this.model3dPath = model3dPath; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getSpecsJson() { return specsJson; }
    public void setSpecsJson(String specsJson) { this.specsJson = specsJson; }

    public String getDataSource() { return dataSource; }
    public void setDataSource(String dataSource) { this.dataSource = dataSource; }
}

