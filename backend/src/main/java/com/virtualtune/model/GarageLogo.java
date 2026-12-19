package com.virtualtune.model;

import jakarta.persistence.*;

/**
 * Isolated binary store for uploaded custom workshop logos (WL-01).
 * Separated from Garage entity to prevent loading image bytes during general fleet/quote/user queries
 * and avoids Hibernate @Lob OID issues across H2, SQL Server, and PostgreSQL.
 */
@Entity
@Table(name = "GarageLogos")
public class GarageLogo {

    @Id
    @Column(name = "garage_id")
    private Integer garageId;

    @Column(name = "logo_data", nullable = false, length = 5242880)
    private byte[] logoData;

    @Column(name = "content_type", nullable = false, length = 60)
    private String contentType;

    public GarageLogo() {
        // Default constructor for JPA
    }

    public GarageLogo(Integer garageId, byte[] logoData, String contentType) {
        this.garageId = garageId;
        this.logoData = logoData;
        this.contentType = contentType;
    }

    public Integer getGarageId() { return garageId; }
    public void setGarageId(Integer garageId) { this.garageId = garageId; }

    public byte[] getLogoData() { return logoData; }
    public void setLogoData(byte[] logoData) { this.logoData = logoData; }

    public String getContentType() { return contentType; }
    public void setContentType(String contentType) { this.contentType = contentType; }
}
