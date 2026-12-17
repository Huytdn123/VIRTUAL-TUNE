package com.virtualtune.security;

import com.virtualtune.model.User;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import java.util.ArrayList;
import java.util.Collection;
import java.util.Collections;
import java.util.List;

public class UserPrincipal implements UserDetails {

    private static final long serialVersionUID = 1L;

    private final Long userId;
    private final String username;
    private final String password;
    private final String fullName;
    private final String email;
    private final String role;
    private final Integer garageId;
    private final String garageName;
    private final String avatarUrl;
    private final boolean accountNonLocked;
    private final boolean enabled;
    private final ArrayList<GrantedAuthority> authorities;
    private final ArrayList<String> permissions;

    private UserPrincipal(User user, ArrayList<GrantedAuthority> authorities, ArrayList<String> permissions) {
        this.userId = user.getUserId();
        this.username = user.getUsername();
        this.password = user.getPasswordHash();
        this.fullName = user.getFullName();
        this.email = user.getEmail();
        this.role = user.getRole() != null ? user.getRole().getRoleCode() : "GUEST";
        this.garageId = user.getGarage() != null ? user.getGarage().getGarageId() : null;
        this.garageName = user.getGarage() != null ? user.getGarage().getGarageName() : null;
        this.avatarUrl = user.getAvatarUrl();
        this.accountNonLocked = !"LOCKED".equalsIgnoreCase(user.getStatus());
        this.enabled = user.getStatus() == null || "ACTIVE".equalsIgnoreCase(user.getStatus());
        this.authorities = authorities;
        this.permissions = permissions;
    }

    public static UserPrincipal create(User user) {
        ArrayList<GrantedAuthority> authorities = new ArrayList<>();
        ArrayList<String> permCodes = new ArrayList<>();

        if (user.getRole() != null) {
            String roleCode = user.getRole().getRoleCode().toUpperCase();
            authorities.add(new SimpleGrantedAuthority("ROLE_" + roleCode));

            if (user.getRole().getPermissions() != null) {
                user.getRole().getPermissions().forEach(p -> {
                    authorities.add(new SimpleGrantedAuthority(p.getPermissionCode()));
                    permCodes.add(p.getPermissionCode());
                });
            }
        }

        return new UserPrincipal(user, authorities, permCodes);
    }

    public Long getUserId() { return userId; }

    public String getFullName() { return fullName; }

    public String getEmail() { return email; }

    public String getRole() { return role; }

    public Integer getGarageId() { return garageId; }

    public String getGarageName() { return garageName; }

    public String getAvatarUrl() { return avatarUrl; }

    public List<String> getPermissions() { return Collections.unmodifiableList(permissions); }

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        return Collections.unmodifiableList(authorities);
    }

    @Override
    public String getPassword() { return password; }

    @Override
    public String getUsername() { return username; }

    @Override
    public boolean isAccountNonExpired() { return true; }

    @Override
    public boolean isAccountNonLocked() { return accountNonLocked; }

    @Override
    public boolean isCredentialsNonExpired() { return true; }

    @Override
    public boolean isEnabled() { return enabled; }
}
