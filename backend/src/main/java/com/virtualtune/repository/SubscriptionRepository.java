package com.virtualtune.repository;

import com.virtualtune.model.Subscription;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface SubscriptionRepository extends JpaRepository<Subscription, Long> {
    Optional<Subscription> findTopByGarage_GarageIdOrderByCreatedAtDesc(Integer garageId);
    List<Subscription> findByGarage_GarageIdOrderByCreatedAtDesc(Integer garageId);
    List<Subscription> findAllByOrderByCreatedAtDesc();
}
