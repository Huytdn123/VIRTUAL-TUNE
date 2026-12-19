package com.virtualtune.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;
import java.time.ZoneId;

/**
 * Staff invitation sent by email (AUTH-07): SHA-256 hashed token, 7-day validity, single use.
 */
@Entity
@Table(name = "Invitations")
@Getter
@Setter
@NoArgsConstructor
public class StaffInvitation {

    public static final String STATUS_PENDING = "PENDING";
    public static final String STATUS_ACCEPTED = "ACCEPTED";
    public static final String STATUS_CANCELLED = "CANCELLED";
    public static final String STATUS_EXPIRED = "EXPIRED";

    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "invitation_id")
    private Long invitationId;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "garage_id", nullable = false)
    private Garage garage;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "user_id")
    private User user;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "invited_by_user_id")
    private User invitedBy;

    @Column(name = "email", nullable = false, length = 100)
    private String email;

    @Column(name = "full_name", columnDefinition = "NVARCHAR(100)", nullable = false)
    private String fullName;

    @Column(name = "role_code", nullable = false, length = 30)
    private String roleCode;

    @Column(name = "work_group", nullable = false, length = 30)
    private String workGroup;

    @Column(name = "token_hash", unique = true, nullable = false, length = 128)
    private String tokenHash;

    @Column(name = "status", nullable = false, length = 20)
    private String status = STATUS_PENDING;

    @Column(name = "expires_at", nullable = false)
    private LocalDateTime expiresAt;

    @Column(name = "accepted_at")
    private LocalDateTime acceptedAt;

    @Column(name = "cancelled_at")
    private LocalDateTime cancelledAt;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt = LocalDateTime.now(VN_ZONE);

    @Transient
    public boolean isExpired() {
        return STATUS_EXPIRED.equalsIgnoreCase(status)
                || (STATUS_PENDING.equalsIgnoreCase(status)
                && (expiresAt == null || expiresAt.isBefore(LocalDateTime.now(VN_ZONE))));
    }
}
