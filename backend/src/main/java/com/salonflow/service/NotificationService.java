package com.salonflow.service;

import com.salonflow.domain.Appointment;
import com.salonflow.domain.AppointmentStatus;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

/**
 * Sends booking lifecycle email notifications asynchronously after transaction commit.
 * Intentionally omits customer PII from application logs.
 */
@Service
public class NotificationService {

    private static final Logger log = LoggerFactory.getLogger(NotificationService.class);
    private final AsyncEmailSender asyncEmailSender;

    public NotificationService(AsyncEmailSender asyncEmailSender) {
        this.asyncEmailSender = asyncEmailSender;
    }

    public void notifyBookingCreated(Appointment appointment) {
        log.info(
                "[NOTIFICATION] Booking requested: ref={} service='{}' staff='{}' date={} time={}",
                appointment.getReferenceCode(),
                appointment.getService().getName(),
                staffLabel(appointment),
                appointment.getAppointmentDate(),
                appointment.getStartTime()
        );
        dispatchAfterCommit(
                appointment.getCustomer().getEmail(),
                "SalonFlow Booking Request Received (" + appointment.getReferenceCode() + ")",
                buildBody(appointment, "We have received your appointment request and it is currently pending confirmation.")
        );
    }

    public void notifyStatusChanged(Appointment appointment) {
        AppointmentStatus status = appointment.getStatus();
        log.info(
                "[NOTIFICATION] Appointment status changed: ref={} newStatus={} date={} time={}",
                appointment.getReferenceCode(),
                status,
                appointment.getAppointmentDate(),
                appointment.getStartTime()
        );
        dispatchAfterCommit(
                appointment.getCustomer().getEmail(),
                "SalonFlow Appointment Update: " + status + " (" + appointment.getReferenceCode() + ")",
                buildBody(appointment, "Your appointment status has been updated to " + status + ".")
        );
    }

    public void notifyRescheduled(Appointment appointment) {
        log.info(
                "[NOTIFICATION] Appointment rescheduled: ref={} staff='{}' date={} time={}",
                appointment.getReferenceCode(),
                staffLabel(appointment),
                appointment.getAppointmentDate(),
                appointment.getStartTime()
        );
        dispatchAfterCommit(
                appointment.getCustomer().getEmail(),
                "SalonFlow Appointment Rescheduled (" + appointment.getReferenceCode() + ")",
                buildBody(appointment, "Your appointment has been rescheduled to the new date and time below and is awaiting salon confirmation.")
        );
    }

    private void dispatchAfterCommit(String to, String subject, String body) {
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    asyncEmailSender.sendEmail(to, subject, body);
                }
            });
        } else {
            asyncEmailSender.sendEmail(to, subject, body);
        }
    }

    private String buildBody(Appointment a, String intro) {
        return intro + "\n\n"
                + "Reference: " + a.getReferenceCode() + "\n"
                + "Service: " + a.getService().getName() + "\n"
                + "Specialist: " + staffLabel(a) + "\n"
                + "Date: " + a.getAppointmentDate() + "\n"
                + "Time: " + a.getStartTime() + " - " + a.getEndTime() + "\n\n"
                + "Thank you for choosing SalonFlow.";
    }

    private String staffLabel(Appointment a) {
        return a.getStaff() != null ? a.getStaff().getFullName() : "Any Available Specialist";
    }
}
