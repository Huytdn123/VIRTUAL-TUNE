package com.virtualtune.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;
import java.time.ZoneId;

/**
 * CRM Lead entity supporting per-garage isolation and staff handover (AUTH-08 / CRM-03/08).
 */
@Entity
@Table(name = "Leads")
@Getter
@Setter
@NoArgsConstructor
public class CrmLead {

    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "lead_id")
    private Long leadId;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "garage_id", nullable = false)
    private Garage garage;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "assigned_staff_id")
    private User assignedStaff;

    @Column(name = "customer_name", columnDefinition = "NVARCHAR(100)", nullable = false)
    private String customerName;

    @Column(name = "customer_phone", length = 30)
    private String customerPhone;

    @Column(name = "vehicle_model", length = 100)
    private String vehicleModel;

    @Column(name = "status", nullable = false, length = 30)
    private String status = "NEW"; // NEW, CONSULTING, QUOTED, WON, LOST

    @Column(name = "notes", columnDefinition = "TEXT")
    private String notes;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt = LocalDateTime.now(VN_ZONE);

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt = LocalDateTime.now(VN_ZONE);
}
