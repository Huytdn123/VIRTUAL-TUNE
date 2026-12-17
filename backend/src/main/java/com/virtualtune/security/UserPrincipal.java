package com.virtualtune.security;

import com.virtualtune.model.User;
import lombok.Getter;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import java.io.Serial;
import java.util.ArrayList;
import java.util.Collection;
import java.util.Collections;

public class UserPrincipal implements UserDetails {

    @Serial
    private static final long serialVersionUID = 1L;

    @Getter
    private final Long userId;
    private final String username;
    private final String password;
    @Getter
    private final String fullName;
    @Getter
    private final String email;
    @Getter
    private final String role;
    @Getter
    private final Integer garageId;
    @Getter
    private final String garageName;
    @Getter
    private final String workGroup;
    @Getter
    private final String status;
    @Getter
    private final int tokenVersion;
    private final boolean accountNonLocked;
    private final boolean enabled;
    private final ArrayList<GrantedAuthority> authorities;

    private UserPrincipal(User user, ArrayList<GrantedAuthority> authorities) {
        this.userId = user.getUserId();
        this.username = user.getUsername();
        this.password = user.getPasswordHash();
        this.fullName = user.getFullName();
        this.email = user.getEmail();
        this.role = user.getRole() != null ? user.getRole().getRoleCode() : "GUEST";
        this.garageId = user.getGarage() != null ? user.getGarage().getGarageId() : null;
        this.garageName = user.getGarage() != null ? user.getGarage().getGarageName() : null;
        this.workGroup = user.getWorkGroup();
        this.status = user.getStatus();
        this.tokenVersion = user.getTokenVersion() != null ? user.getTokenVersion() : 0;
        this.accountNonLocked = !"LOCKED".equalsIgnoreCase(user.getStatus())
                && !"ARCHIVED".equalsIgnoreCase(user.getStatus());
        this.enabled = "ACTIVE".equalsIgnoreCase(user.getStatus()) && user.isEmailVerified();
        this.authorities = authorities;
    }

    public static UserPrincipal create(User user) {
        ArrayList<GrantedAuthority> authorities = new ArrayList<>();

        if (user.getRole() != null) {
            String roleCode = user.getRole().getRoleCode().toUpperCase();
            authorities.add(new SimpleGrantedAuthority("ROLE_" + roleCode));

            if (user.getRole().getPermissions() != null) {
                user.getRole().getPermissions().forEach(p ->
                        authorities.add(new SimpleGrantedAuthority(p.getPermissionCode())));
            }
        }

        return new UserPrincipal(user, authorities);
    }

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
