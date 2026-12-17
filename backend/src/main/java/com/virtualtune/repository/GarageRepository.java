package com.virtualtune.repository;

import com.virtualtune.model.Garage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface GarageRepository extends JpaRepository<Garage, Integer> {
    boolean existsByGarageCode(String garageCode);
    boolean existsByReferralCode(String referralCode);
}
