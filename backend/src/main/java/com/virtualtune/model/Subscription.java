package com.virtualtune.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;

/**
 * Tracks a Garage's active subscription or 14-day trial period.
 * Status values: TRIAL, ACTIVE, EXPIRED, LOCKED.
 */
@Entity
@Table(name = "Subscriptions")
public class Subscription {
    public static final String STATUS_TRIAL = "TRIAL";
    public static final String STATUS_ACTIVE = "ACTIVE";
    public static final String STATUS_EXPIRED = "EXPIRED";
    public static final String STATUS_LOCKED = "LOCKED";
    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "subscription_id")
    private Long subscriptionId;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "garage_id", nullable = false)
    private Garage garage;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "plan_id", nullable = false)
    private Plan plan;

    @Column(name = "billing_cycle", nullable = false, length = 20)
    private String billingCycle = "MONTHLY"; // MONTHLY, ANNUAL

    @Column(name = "status", nullable = false, length = 20)
    private String status = STATUS_TRIAL;

    @Column(name = "start_date", nullable = false)
    private LocalDateTime startDate;

    @Column(name = "end_date", nullable = false)
    private LocalDateTime endDate;

    @Column(name = "created_at")
    private LocalDateTime createdAt = LocalDateTime.now(VN_ZONE);

    @Column(name = "updated_at")
    private LocalDateTime updatedAt = LocalDateTime.now(VN_ZONE);

    public Subscription() {
        // Default constructor for JPA
    }

    public Subscription(Garage garage, Plan plan, String billingCycle, String status,
                        LocalDateTime startDate, LocalDateTime endDate) {
        this.garage = garage;
        this.plan = plan;
        this.billingCycle = billingCycle != null ? billingCycle : "MONTHLY";
        this.status = status != null ? status : STATUS_TRIAL;
        this.startDate = startDate;
        this.endDate = endDate;
        this.createdAt = LocalDateTime.now(VN_ZONE);
        this.updatedAt = LocalDateTime.now(VN_ZONE);
    }

    /**
     * Returns true when the subscription has expired or is locked (read-only mode).
     */
    @Transient
    public boolean isReadOnly() {
        if (STATUS_LOCKED.equalsIgnoreCase(status) || STATUS_EXPIRED.equalsIgnoreCase(status)) {
            return true;
        }
        return endDate != null && endDate.isBefore(LocalDateTime.now(VN_ZONE));
    }

    /**
     * Returns effective status accounting for elapsed endDate.
     */
    @Transient
    public String getEffectiveStatus() {
        if (STATUS_LOCKED.equalsIgnoreCase(status)) {
            return STATUS_LOCKED;
        }
        if (STATUS_EXPIRED.equalsIgnoreCase(status) || (endDate != null && endDate.isBefore(LocalDateTime.now(VN_ZONE)))) {
            return STATUS_EXPIRED;
        }
        return status;
    }

    /**
     * Days remaining until endDate (0 if expired).
     */
    @Transient
    public long getDaysRemaining() {
        if (endDate == null) return 0L;
        LocalDateTime now = LocalDateTime.now(VN_ZONE);
        if (endDate.isBefore(now)) return 0L;
        return Math.max(0L, ChronoUnit.DAYS.between(now.toLocalDate(), endDate.toLocalDate()));
    }

    public Long getSubscriptionId() { return subscriptionId; }
    public void setSubscriptionId(Long subscriptionId) { this.subscriptionId = subscriptionId; }

    public Garage getGarage() { return garage; }
    public void setGarage(Garage garage) { this.garage = garage; }

    public Plan getPlan() { return plan; }
    public void setPlan(Plan plan) { this.plan = plan; }

    public String getBillingCycle() { return billingCycle; }
    public void setBillingCycle(String billingCycle) { this.billingCycle = billingCycle; }

    public String getStatus() { return status; }
    public void setStatus(String status) {
        this.status = status;
        this.updatedAt = LocalDateTime.now(VN_ZONE);
    }

    public LocalDateTime getStartDate() { return startDate; }
    public void setStartDate(LocalDateTime startDate) { this.startDate = startDate; }

    public LocalDateTime getEndDate() { return endDate; }
    public void setEndDate(LocalDateTime endDate) { this.endDate = endDate; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}
