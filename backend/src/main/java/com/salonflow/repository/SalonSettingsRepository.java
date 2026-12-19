package com.salonflow.repository;

import com.salonflow.domain.SalonSettings;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SalonSettingsRepository extends JpaRepository<SalonSettings, Long> {
}
