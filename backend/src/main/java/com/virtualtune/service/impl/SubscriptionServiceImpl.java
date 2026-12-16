package com.virtualtune.service.impl;

import com.virtualtune.dto.SubscriptionInfoDTO;
import com.virtualtune.exception.ResourceNotFoundException;
import com.virtualtune.model.Garage;
import com.virtualtune.model.Plan;
import com.virtualtune.model.Subscription;
import com.virtualtune.repository.GarageRepository;
import com.virtualtune.repository.PlanRepository;
import com.virtualtune.repository.SubscriptionRepository;
import com.virtualtune.service.SubscriptionService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.Optional;

@Service
public class SubscriptionServiceImpl implements SubscriptionService {

    private static final int DEFAULT_TRIAL_DAYS = 14;
    private static final String ERR_SUBSCRIPTION_EXPIRED = "SUBSCRIPTION_EXPIRED";
    private static final String ERR_SUBSCRIPTION_LOCKED = "SUBSCRIPTION_LOCKED";
    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    private final SubscriptionRepository subscriptionRepository;
    private final PlanRepository planRepository;
    private final GarageRepository garageRepository;

    public SubscriptionServiceImpl(SubscriptionRepository subscriptionRepository,
                                   PlanRepository planRepository,
                                   GarageRepository garageRepository) {
        this.subscriptionRepository = subscriptionRepository;
        this.planRepository = planRepository;
        this.garageRepository = garageRepository;
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<Subscription> getLatestSubscription(Integer garageId) {
        return findLatestSubscription(garageId);
    }

    @Override
    @Transactional(readOnly = true)
    public SubscriptionInfoDTO getSubscriptionInfo(Integer garageId) {
        if (garageId == null) return null;
        boolean garageLocked = isGarageLockedStatus(garageId);
        return findLatestSubscription(garageId)
                .map(sub -> SubscriptionInfoDTO.fromEntity(sub, garageLocked))
                .orElse(null);
    }

    @Override
    @Transactional(readOnly = true)
    public boolean isGarageReadOnly(Integer garageId) {
        if (garageId == null) return false;
        if (isGarageLockedStatus(garageId)) {
            return true;
        }
        return findLatestSubscription(garageId)
                .map(Subscription::isReadOnly)
                .orElse(true);
    }

    @Override
    @Transactional(readOnly = true)
    public String getReadOnlyReasonCode(Integer garageId) {
        if (garageId == null) return ERR_SUBSCRIPTION_EXPIRED;
        if (isGarageLockedStatus(garageId)) {
            return ERR_SUBSCRIPTION_LOCKED;
        }
        return findLatestSubscription(garageId)
                .map(sub -> Subscription.STATUS_LOCKED.equalsIgnoreCase(sub.getEffectiveStatus())
                        ? ERR_SUBSCRIPTION_LOCKED
                        : ERR_SUBSCRIPTION_EXPIRED)
                .orElse(ERR_SUBSCRIPTION_EXPIRED);
    }

    @Override
    @Transactional
    public Subscription createTrialSubscription(Garage garage) {
        Plan proPlan = planRepository.findByCodeIgnoreCase("PRO")
                .orElseThrow(() -> new ResourceNotFoundException("PRO plan not found for 14-day trial"));
        LocalDateTime now = LocalDateTime.now(VN_ZONE);
        Subscription trial = new Subscription(
                garage,
                proPlan,
                "MONTHLY",
                Subscription.STATUS_TRIAL,
                now,
                now.plusDays(DEFAULT_TRIAL_DAYS)
        );
        return subscriptionRepository.save(trial);
    }

    private Optional<Subscription> findLatestSubscription(Integer garageId) {
        if (garageId == null) return Optional.empty();
        return subscriptionRepository.findTopByGarage_GarageIdOrderByCreatedAtDesc(garageId);
    }

    private boolean isGarageLockedStatus(Integer garageId) {
        return garageRepository.findById(garageId)
                .map(g -> Subscription.STATUS_LOCKED.equalsIgnoreCase(g.getStatus())
                        || "INACTIVE".equalsIgnoreCase(g.getStatus()))
                .orElse(false);
    }
}
