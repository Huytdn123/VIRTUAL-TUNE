package com.virtualtune.service;

import com.virtualtune.dto.*;
import com.virtualtune.model.Garage;

public interface StaffInvitationService {
    InviteStaffResponse inviteStaff(InviteStaffRequest request);

    InviteStaffResponse resendInvitation(Long invitationOrUserId, String frontendOrigin);

    void cancelInvitation(Long invitationOrUserId);

    InvitationValidationResponse validateInvitationToken(String rawToken);

    LoginResponse acceptInvitation(AcceptInvitationRequest request);

    void syncExpiredPendingInvitations(Integer garageId);

    long countOccupiedStaffSeats(Integer garageId, Long excludeUserId);

    void enforceStaffSeatAvailable(Garage garage, Long excludeUserId);

    void enrichUserDtoWithInvitation(UserDTO dto);
}
