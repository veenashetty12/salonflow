package com.salonflow.repository;

import com.salonflow.domain.SalonService;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import java.util.List;

public interface SalonServiceRepository extends JpaRepository<SalonService, Long> {

    @Query("SELECT s FROM SalonService s JOIN FETCH s.category WHERE s.active = true ORDER BY s.category.displayOrder ASC, s.name ASC")
    List<SalonService> findAllActiveWithCategory();

    @Query("SELECT s FROM SalonService s JOIN FETCH s.category ORDER BY s.category.displayOrder ASC, s.name ASC")
    List<SalonService> findAllWithCategory();
}
