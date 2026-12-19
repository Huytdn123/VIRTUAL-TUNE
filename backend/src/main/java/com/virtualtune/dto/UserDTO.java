package com.virtualtune.dto;

import com.virtualtune.model.User;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Getter
@Setter
@NoArgsConstructor
public class UserDTO {
    private Long id;
    private String username;
    private String fullName;
    private String email;
    private String phone;
    private String role;
    private String workGroup;
    private Integer garageId;
    private String garageName;
    private GarageBrandingDTO garage;
    private SubscriptionInfoDTO subscription;
    private String avatar;
    private String status;
    private boolean emailVerified;
    private LocalDateTime emailVerifiedAt;
    private Long invitationId;
    private LocalDateTime invitationExpiresAt;
    private Boolean invitationExpired;
    private LocalDateTime createdAt;
    private List<String> permissions = new ArrayList<>();

    public static UserDTO fromEntity(User user) {
        if (user == null) return null;
        List<String> perms = new ArrayList<>();
        if (user.getRole() != null && user.getRole().getPermissions() != null) {
            user.getRole().getPermissions().forEach(p -> perms.add(p.getPermissionCode()));
        }

        UserDTO dto = new UserDTO();
        dto.setId(user.getUserId());
        dto.setUsername(user.getUsername());
        dto.setFullName(user.getFullName());
        dto.setEmail(user.getEmail());
        dto.setPhone(user.getPhone());
        dto.setRole(user.getRole() != null ? user.getRole().getRoleCode() : "GUEST");
        dto.setWorkGroup(user.getWorkGroup());
        dto.setGarageId(user.getGarage() != null ? user.getGarage().getGarageId() : null);
        dto.setGarageName(user.getGarage() != null ? user.getGarage().getGarageName() : null);
        dto.setAvatar(user.getAvatarUrl());
        dto.setStatus(user.getStatus());
        dto.setEmailVerified(user.isEmailVerified());
        dto.setEmailVerifiedAt(user.getEmailVerifiedAt());
        dto.setCreatedAt(user.getCreatedAt());
        dto.setPermissions(perms);
        dto.setGarage(GarageBrandingDTO.fromEntity(user.getGarage()));
        return dto;
    }
}
