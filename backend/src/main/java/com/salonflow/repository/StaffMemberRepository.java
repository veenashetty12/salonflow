package com.salonflow.repository;

import com.salonflow.domain.StaffMember;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface StaffMemberRepository extends JpaRepository<StaffMember, Long> {
    List<StaffMember> findByActiveTrueOrderByIdAsc();
    List<StaffMember> findAllByOrderByIdAsc();
}
