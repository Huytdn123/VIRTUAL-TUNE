package com.virtualtune.repository;

import com.virtualtune.model.GarageLogo;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface GarageLogoRepository extends JpaRepository<GarageLogo, Integer> {
}
