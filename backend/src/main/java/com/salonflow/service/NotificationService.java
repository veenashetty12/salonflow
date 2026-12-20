package com.salonflow.service;

import com.salonflow.domain.Appointment;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

import java.util.Optional;

/**
 * Sends booking lifecycle email notifications via SMTP when app.mail.enabled=true.
 * Intentionally omits customer PII from application logs.
 */
@Service
public class NotificationService {

    private static final Logger log = LoggerFactory.getLogger(NotificationService.class);

    private final Optional<JavaMailSender> mailSender;
    private final boolean mailEnabled;
    private final String fromAddress;

    public NotificationService(
            Optional<JavaMailSender> mailSender,
            @Value("${app.mail.enabled:false}") boolean mailEnabled,
            @Value("${app.mail.from:no-reply@salonflow.com}") String fromAddress) {
        this.mailSender = mailSender;
        this.mailEnabled = mailEnabled;
        this.fromAddress = fromAddress;
    }

    public void notifyBookingCreated(Appointment appointment) {
        log.info(
                "[NOTIFICATION] Booking requested: ref={} service='{}' staff='{}' date={} time={}",
                appointment.getReferenceCode(),
                appointment.getService().getName(),
                appointment.getStaff() != null ? appointment.getStaff().getFullName() : "Unassigned",
                appointment.getAppointmentDate(),
                appointment.getStartTime()
        );
        sendEmail(
                appointment.getCustomer().getEmail(),
                "SalonFlow Booking Request Received (" + appointment.getReferenceCode() + ")",
                buildBody(appointment, "We have received your appointment request and it is currently pending confirmation.")
        );
    }

    public void notifyStatusChanged(Appointment appointment) {
        log.info(
                "[NOTIFICATION] Appointment status changed: ref={} newStatus={} date={} time={}",
                appointment.getReferenceCode(),
                appointment.getStatus(),
                appointment.getAppointmentDate(),
                appointment.getStartTime()
        );
        sendEmail(
                appointment.getCustomer().getEmail(),
                "SalonFlow Appointment Update: " + appointment.getStatus() + " (" + appointment.getReferenceCode() + ")",
                buildBody(appointment, "Your appointment status has been updated to " + appointment.getStatus() + ".")
        );
    }

    private void sendEmail(String to, String subject, String body) {
        if (!mailEnabled || mailSender.isEmpty()) {
            return;
        }
        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(fromAddress);
            message.setTo(to);
            message.setSubject(subject);
            message.setText(body);
            mailSender.get().send(message);
        } catch (Exception ex) {
            log.warn("[NOTIFICATION] Email delivery failed for subject='{}': {}", subject, ex.getMessage());
        }
    }

    private String buildBody(Appointment a, String intro) {
        String staffName = a.getStaff() != null ? a.getStaff().getFullName() : "Any Available Specialist";
        return intro + "\n\n"
                + "Reference: " + a.getReferenceCode() + "\n"
                + "Service: " + a.getService().getName() + "\n"
                + "Specialist: " + staffName + "\n"
                + "Date: " + a.getAppointmentDate() + "\n"
                + "Time: " + a.getStartTime() + " - " + a.getEndTime() + "\n\n"
                + "Thank you for choosing SalonFlow.";
    }
}
