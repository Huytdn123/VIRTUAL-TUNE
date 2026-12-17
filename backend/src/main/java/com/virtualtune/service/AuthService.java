package com.virtualtune.service;

import com.virtualtune.dto.*;
import java.util.List;

public interface AuthService {
    LoginResponse login(LoginRequest request);

    LoginResponse registerGarage(RegisterGarageRequest request);

    boolean isEmailRegistered(String email);

    UserDTO getMe();

    List<UserDTO> getAllUsers();

    UserDTO createUser(CreateUserRequest request);

    UserDTO updateUserRole(Long userId, UpdateRoleRequest request);

    UserDTO updateUserStatus(Long userId, UpdateUserStatusRequest request);

    void deleteUser(Long userId);
}
