package com.salonflow.service;

import com.salonflow.domain.*;
import com.salonflow.dto.Dtos.AppointmentDto;
import com.salonflow.exception.ApiException;
import com.salonflow.repository.AppointmentRepository;
import com.salonflow.repository.CustomerRepository;
import com.salonflow.repository.SalonServiceRepository;
import com.salonflow.repository.StaffMemberRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;

/**
 * Executes individual booking/reschedule persistence attempts in isolated REQUIRES_NEW
 * transactions so a constraint violation on one specialist never poisons the Hibernate session
 * for subsequent retry attempts.
 */
@Service
public class BookingAttemptService {

    private static final DateTimeFormatter TIME_FORMAT = DateTimeFormatter.ofPattern("HH:mm");

    private final AppointmentRepository appointmentRepository;
    private final SalonServiceRepository serviceRepository;
    private final CustomerRepository customerRepository;
    private final StaffMemberRepository staffRepository;
    private final NotificationService notificationService;

    public BookingAttemptService(
            AppointmentRepository appointmentRepository,
            SalonServiceRepository serviceRepository,
            CustomerRepository customerRepository,
            StaffMemberRepository staffRepository,
            NotificationService notificationService) {
        this.appointmentRepository = appointmentRepository;
        this.serviceRepository = serviceRepository;
        this.customerRepository = customerRepository;
        this.staffRepository = staffRepository;
        this.notificationService = notificationService;
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public AppointmentDto tryCreateAppointment(
            String referenceCode,
            Long serviceId,
            Long customerId,
            Long staffId,
            LocalDate date,
            LocalTime startTime,
            LocalTime endTime,
            String notes,
            String idempotencyKey) {
        SalonService service = serviceRepository.findById(serviceId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Selected service was not found."));
        Customer customer = customerRepository.findById(customerId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Customer record not found."));
        StaffMember staff = staffRepository.findById(staffId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Selected specialist was not found."));

        Appointment appointment = new Appointment();
        appointment.setReferenceCode(referenceCode);
        appointment.setService(service);
        appointment.setCustomer(customer);
        appointment.setStaff(staff);
        appointment.setAppointmentDate(date);
        appointment.setStartTime(startTime);
        appointment.setEndTime(endTime);
        appointment.setStatus(AppointmentStatus.PENDING);
        appointment.setNotes(notes);
        appointment.setIdempotencyKey(idempotencyKey);

        Appointment saved = appointmentRepository.saveAndFlush(appointment);
        notificationService.notifyBookingCreated(saved);
        return toDto(saved);
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public AppointmentDto tryRescheduleAppointment(
            Long appointmentId,
            Long staffId,
            LocalDate newDate,
            LocalTime newStart,
            LocalTime newEnd) {
        Appointment appointment = appointmentRepository.findById(appointmentId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Appointment not found."));
        StaffMember staff = staffRepository.findById(staffId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Selected specialist was not found."));

        appointment.setStaff(staff);
        appointment.setAppointmentDate(newDate);
        appointment.setStartTime(newStart);
        appointment.setEndTime(newEnd);
        appointment.setStatus(AppointmentStatus.PENDING);
        appointment.setUpdatedAt(Instant.now());

        Appointment saved = appointmentRepository.saveAndFlush(appointment);
        notificationService.notifyRescheduled(saved);
        return toDto(saved);
    }

    public AppointmentDto toDto(Appointment a) {
        return new AppointmentDto(
                a.getId(),
                a.getReferenceCode(),
                a.getService().getId(),
                a.getService().getName(),
                a.getService().getCategory().getName(),
                a.getStaff() != null ? a.getStaff().getId() : null,
                a.getStaff() != null ? a.getStaff().getFullName() : "Any Specialist",
                a.getService().getPrice(),
                a.getService().getDurationMinutes(),
                a.getCustomer().getId(),
                a.getCustomer().getFullName(),
                a.getCustomer().getEmail(),
                a.getCustomer().getPhone(),
                a.getAppointmentDate(),
                a.getStartTime().format(TIME_FORMAT),
                a.getEndTime().format(TIME_FORMAT),
                a.getStatus(),
                a.getNotes(),
                a.getCreatedAt()
        );
    }
}
