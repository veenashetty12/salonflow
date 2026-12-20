package com.salonflow.repository;

import com.salonflow.domain.StaffMember;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;

public interface StaffMemberRepository extends JpaRepository<StaffMember, Long> {
    @Query("SELECT DISTINCT s FROM StaffMember s LEFT JOIN FETCH s.services WHERE s.active = true ORDER BY s.id ASC")
    List<StaffMember> findByActiveTrueOrderByIdAsc();

    @Query("SELECT DISTINCT s FROM StaffMember s LEFT JOIN FETCH s.services ORDER BY s.id ASC")
    List<StaffMember> findAllByOrderByIdAsc();

    @Query("SELECT DISTINCT s FROM StaffMember s JOIN FETCH s.services svc WHERE s.active = true AND svc.id = :serviceId ORDER BY s.id ASC")
    List<StaffMember> findActiveByServiceId(@Param("serviceId") Long serviceId);
}
