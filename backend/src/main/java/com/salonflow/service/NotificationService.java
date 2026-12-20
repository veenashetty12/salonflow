package com.salonflow.service;

import com.salonflow.domain.Appointment;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

/**
 * Handles booking lifecycle notifications (created, confirmed, rejected, cancelled).
 * Logs structured notification events in local dev and provides a single extension point
 * for SMTP / Resend / WhatsApp integrations.
 */
@Service
public class NotificationService {

    private static final Logger log = LoggerFactory.getLogger(NotificationService.class);

    public void notifyBookingCreated(Appointment appointment) {
        log.info(
                "[NOTIFICATION] Booking requested: ref={} service='{}' staff='{}' date={} time={} customer='{}' email={}",
                appointment.getReferenceCode(),
                appointment.getService().getName(),
                appointment.getStaff() != null ? appointment.getStaff().getFullName() : "Unassigned",
                appointment.getAppointmentDate(),
                appointment.getStartTime(),
                appointment.getCustomer().getFullName(),
                appointment.getCustomer().getEmail()
        );
    }

    public void notifyStatusChanged(Appointment appointment) {
        log.info(
                "[NOTIFICATION] Appointment status changed: ref={} newStatus={} date={} time={} email={}",
                appointment.getReferenceCode(),
                appointment.getStatus(),
                appointment.getAppointmentDate(),
                appointment.getStartTime(),
                appointment.getCustomer().getEmail()
        );
    }
}
