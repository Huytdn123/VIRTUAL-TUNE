package com.virtualtune.service;

import com.virtualtune.dto.*;

import java.util.List;
import java.util.Map;

public interface AuthService {
    LoginResponse login(LoginRequest request);

    LoginResponse login(LoginRequest request, String clientIp);

    RegisterGarageResponse registerGarage(RegisterGarageRequest request);

    CheckEmailResponse checkEmailStatus(String email, String clientIp);

    UserDTO getMe();

    List<UserDTO> getAllUsers(Integer filterGarageId);

    UserDTO updateUserRole(Long userId, UpdateRoleRequest request);

    UserDTO updateUserStatus(Long userId, UpdateUserStatusRequest request);

    StaffHandoverSummaryDTO getStaffHandoverSummary(Long userId);

    Map<String, Object> archiveOrDeleteUser(Long userId, ArchiveOrDeleteStaffRequest request);
}
