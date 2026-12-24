package com.salonflow.repository;

import com.salonflow.domain.Appointment;
import com.salonflow.domain.AppointmentStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface AppointmentRepository extends JpaRepository<Appointment, Long>, JpaSpecificationExecutor<Appointment> {

    @Query("SELECT a FROM Appointment a JOIN FETCH a.service s JOIN FETCH s.category JOIN FETCH a.customer LEFT JOIN FETCH a.staff WHERE a.idempotencyKey = :key")
    Optional<Appointment> findByIdempotencyKeyWithDetails(@Param("key") String idempotencyKey);

    @Query("SELECT a FROM Appointment a JOIN FETCH a.service s JOIN FETCH s.category JOIN FETCH a.customer LEFT JOIN FETCH a.staff WHERE a.referenceCode = :ref")
    Optional<Appointment> findByReferenceCodeWithDetails(@Param("ref") String referenceCode);

    @Query("SELECT a FROM Appointment a LEFT JOIN FETCH a.staff WHERE a.appointmentDate = :date AND a.status IN :statuses ORDER BY a.startTime ASC")
    List<Appointment> findByDateAndStatusIn(@Param("date") LocalDate date, @Param("statuses") Collection<AppointmentStatus> statuses);

    @Override
    @EntityGraph(attributePaths = {"service", "service.category", "customer", "staff"})
    List<Appointment> findAll(Specification<Appointment> spec, Sort sort);

    @Override
    @EntityGraph(attributePaths = {"service", "service.category", "customer", "staff"})
    Page<Appointment> findAll(Specification<Appointment> spec, Pageable pageable);

    @Query("SELECT a FROM Appointment a JOIN FETCH a.service s JOIN FETCH s.category JOIN FETCH a.customer LEFT JOIN FETCH a.staff " +
           "WHERE a.customer.id = :customerId ORDER BY a.appointmentDate DESC, a.startTime DESC")
    List<Appointment> findByCustomerIdWithDetails(@Param("customerId") Long customerId);

    @Query("SELECT a FROM Appointment a JOIN FETCH a.service s JOIN FETCH s.category JOIN FETCH a.customer LEFT JOIN FETCH a.staff " +
           "WHERE a.appointmentDate >= :today AND a.status IN :statuses " +
           "ORDER BY a.appointmentDate ASC, a.startTime ASC")
    List<Appointment> findUpcoming(@Param("today") LocalDate today, @Param("statuses") Collection<AppointmentStatus> statuses);

    long countByStatus(AppointmentStatus status);
}
