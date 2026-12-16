package com.virtualtune.service;

import com.virtualtune.dto.SubscriptionInfoDTO;
import com.virtualtune.model.Garage;
import com.virtualtune.model.Subscription;

import java.util.Optional;

public interface SubscriptionService {
    Optional<Subscription> getLatestSubscription(Integer garageId);
    SubscriptionInfoDTO getSubscriptionInfo(Integer garageId);
    boolean isGarageReadOnly(Integer garageId);
    String getReadOnlyReasonCode(Integer garageId);
    Subscription createTrialSubscription(Garage garage);
}
