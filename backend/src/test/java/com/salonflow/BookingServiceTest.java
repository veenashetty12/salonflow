package com.salonflow;

import com.salonflow.domain.AppointmentStatus;
import com.salonflow.dto.Dtos.*;
import com.salonflow.exception.ApiException;
import com.salonflow.repository.AppointmentRepository;
import com.salonflow.repository.SalonServiceRepository;
import com.salonflow.service.BookingService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpStatus;
import org.springframework.test.context.ActiveProfiles;

import java.time.*;
import java.time.temporal.TemporalAdjusters;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest
@ActiveProfiles("test")
class BookingServiceTest {

    @Autowired
    private BookingService bookingService;

    @Autowired
    private SalonServiceRepository serviceRepository;

    @Autowired
    private AppointmentRepository appointmentRepository;

    @BeforeEach
    void cleanAppointments() {
        appointmentRepository.deleteAll();
        bookingService.setClockForTest(Clock.system(ZoneId.of("Asia/Kolkata")));
    }

    @AfterEach
    void restoreService() {
        var service = serviceRepository.findById(1L).orElseThrow();
        if (!service.isActive()) {
            service.setActive(true);
            serviceRepository.save(service);
        }
        bookingService.setClockForTest(Clock.system(ZoneId.of("Asia/Kolkata")));
    }

    private LocalDate nextMonday() {
        return LocalDate.now(ZoneId.of("Asia/Kolkata")).with(TemporalAdjusters.next(DayOfWeek.MONDAY));
    }

    private LocalDate nextSunday() {
        return LocalDate.now(ZoneId.of("Asia/Kolkata")).with(TemporalAdjusters.next(DayOfWeek.SUNDAY));
    }

    @Test
    void rejectsPastDateAvailabilityAndBooking() {
        LocalDate yesterday = LocalDate.now(ZoneId.of("Asia/Kolkata")).minusDays(1);
        AvailabilityResponse availability = bookingService.getAvailability(yesterday, 1L, null);
        assertThat(availability.closed()).isTrue();
        assertThat(availability.availableSlots()).isEmpty();

        CreateAppointmentRequest req = new CreateAppointmentRequest(
                1L, null, yesterday, LocalTime.of(10, 0),
                "Jane Doe", "jane@example.com", "+15551234567", null, UUID.randomUUID().toString()
        );

        assertThatThrownBy(() -> bookingService.createAppointment(req))
                .isInstanceOf(ApiException.class)
                .extracting(e -> ((ApiException) e).getStatus())
                .isEqualTo(HttpStatus.BAD_REQUEST);
    }

    @Test
    void rejectsClosedDayAndOutsideOperatingHours() {
        LocalDate sunday = nextSunday();
        AvailabilityResponse sundayAvail = bookingService.getAvailability(sunday, 1L, null);
        assertThat(sundayAvail.closed()).isTrue();

        CreateAppointmentRequest sundayReq = new CreateAppointmentRequest(
                1L, null, sunday, LocalTime.of(11, 0),
                "Jane Doe", "jane@example.com", "+15551234567", null, UUID.randomUUID().toString()
        );
        assertThatThrownBy(() -> bookingService.createAppointment(sundayReq))
                .isInstanceOf(ApiException.class);

        LocalDate monday = nextMonday();
        CreateAppointmentRequest lateReq = new CreateAppointmentRequest(
                1L, null, monday, LocalTime.of(18, 30),
                "Jane Doe", "jane@example.com", "+15551234567", null, UUID.randomUUID().toString()
        );
        assertThatThrownBy(() -> bookingService.createAppointment(lateReq))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("operating hours");
    }

    @Test
    void allowsConcurrentSlotsForDifferentStaffAndEnforcesSpecialization() {
        LocalDate monday = nextMonday();
        String key = UUID.randomUUID().toString();
        CreateAppointmentRequest req = new CreateAppointmentRequest(
                1L, 1L, monday, LocalTime.of(10, 0),
                "Claire Bennett", "claire@example.com", "+15559876543", "Prefer warm water", key
        );

        AppointmentDto first = bookingService.createAppointment(req);
        assertThat(first.status()).isEqualTo(AppointmentStatus.PENDING);
        assertThat(first.staffId()).isEqualTo(1L);

        // Idempotent retry returns the exact same appointment
        AppointmentDto retry = bookingService.createAppointment(req);
        assertThat(retry.id()).isEqualTo(first.id());
        assertThat(retry.referenceCode()).isEqualTo(first.referenceCode());

        // Overlapping booking for the SAME staff member is rejected with 409 CONFLICT
        CreateAppointmentRequest sameStaffOverlap = new CreateAppointmentRequest(
                1L, 1L, monday, LocalTime.of(10, 30),
                "Other Guest", "other@example.com", "+15551112222", null, UUID.randomUUID().toString()
        );
        assertThatThrownBy(() -> bookingService.createAppointment(sameStaffOverlap))
                .isInstanceOf(ApiException.class)
                .extracting(e -> ((ApiException) e).getStatus())
                .isEqualTo(HttpStatus.CONFLICT);

        // Booking a hair service (1L) with a facial specialist (2L) is rejected
        CreateAppointmentRequest unqualifiedStaff = new CreateAppointmentRequest(
                1L, 2L, monday, LocalTime.of(10, 0),
                "Maya Guest", "maya@example.com", "+15553334444", null, UUID.randomUUID().toString()
        );
        assertThatThrownBy(() -> bookingService.createAppointment(unqualifiedStaff))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("does not perform this service");

        // Overlapping booking for a DIFFERENT qualified specialist on a facial service (6L) succeeds
        CreateAppointmentRequest otherStaffBooking = new CreateAppointmentRequest(
                6L, 2L, monday, LocalTime.of(10, 0),
                "Maya Guest", "maya@example.com", "+15553334444", null, UUID.randomUUID().toString()
        );
        AppointmentDto second = bookingService.createAppointment(otherStaffBooking);
        assertThat(second.staffId()).isEqualTo(2L);
    }

    @Test
    void rejectsInactiveServiceBooking() {
        var service = serviceRepository.findById(1L).orElseThrow();
        service.setActive(false);
        serviceRepository.save(service);

        CreateAppointmentRequest req = new CreateAppointmentRequest(
                1L, null, nextMonday(), LocalTime.of(11, 0),
                "Jane Doe", "jane@example.com", "+15551234567", null, UUID.randomUUID().toString()
        );

        assertThatThrownBy(() -> bookingService.createAppointment(req))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("no longer active");
    }

    @Test
    void rescheduleWorksForFreeAndOverlappingOwnSlotAndRejectsTakenSlot() {
        LocalDate monday = nextMonday();

        AppointmentDto first = bookingService.createAppointment(new CreateAppointmentRequest(
                1L, 1L, monday, LocalTime.of(10, 0),
                "Alice", "alice@example.com", "+15550001111", null, UUID.randomUUID().toString()
        ));
        bookingService.updateStatus(first.id(), AppointmentStatus.CONFIRMED);

        // Another booking on 14:00 - 15:00 with specialist 1
        bookingService.createAppointment(new CreateAppointmentRequest(
                1L, 1L, monday, LocalTime.of(14, 0),
                "Bob", "bob@example.com", "+15550002222", null, UUID.randomUUID().toString()
        ));

        // 1. Reschedule onto taken 14:00 slot fails and original stays CONFIRMED at 10:00
        assertThatThrownBy(() -> bookingService.reschedulePublicAppointment(
                first.referenceCode(),
                new RescheduleAppointmentRequest("alice@example.com", monday, LocalTime.of(14, 0), 1L)
        ))
                .isInstanceOf(ApiException.class)
                .extracting(e -> ((ApiException) e).getStatus())
                .isEqualTo(HttpStatus.CONFLICT);

        AppointmentDto afterFailed = bookingService.getByReferenceCode(first.referenceCode());
        assertThat(afterFailed.startTime()).isEqualTo("10:00");
        assertThat(afterFailed.status()).isEqualTo(AppointmentStatus.CONFIRMED);

        // 2. Reschedule overlapping its own old time (10:00-11:00 -> 10:30-11:30) succeeds
        PublicAppointmentDto overlappedOwn = bookingService.reschedulePublicAppointment(
                first.referenceCode(),
                new RescheduleAppointmentRequest("alice@example.com", monday, LocalTime.of(10, 30), 1L)
        );
        assertThat(overlappedOwn.startTime()).isEqualTo("10:30");
        assertThat(overlappedOwn.status()).isEqualTo(AppointmentStatus.PENDING);

        // 3. Reschedule onto free 12:00 slot succeeds
        PublicAppointmentDto freeSlot = bookingService.reschedulePublicAppointment(
                first.referenceCode(),
                new RescheduleAppointmentRequest("alice@example.com", monday, LocalTime.of(12, 0), 1L)
        );
        assertThat(freeSlot.startTime()).isEqualTo("12:00");
    }

    @Test
    void enforcesTwoHourCutoffOnCancelAndReschedule() {
        LocalDate monday = nextMonday();
        AppointmentDto created = bookingService.createAppointment(new CreateAppointmentRequest(
                1L, 1L, monday, LocalTime.of(10, 0),
                "Cutoff User", "cutoff@example.com", "+15550003333", null, UUID.randomUUID().toString()
        ));

        // Simulate clock at 09:00 on the same Monday (only 1 hour before 10:00 slot)
        Instant oneHourBefore = ZonedDateTime.of(monday, LocalTime.of(9, 0), ZoneId.of("Asia/Kolkata")).toInstant();
        bookingService.setClockForTest(Clock.fixed(oneHourBefore, ZoneId.of("Asia/Kolkata")));

        assertThatThrownBy(() -> bookingService.cancelPublicAppointment(created.referenceCode(), "cutoff@example.com"))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("at least 2 hours");

        assertThatThrownBy(() -> bookingService.reschedulePublicAppointment(
                created.referenceCode(),
                new RescheduleAppointmentRequest("cutoff@example.com", monday.plusDays(1), LocalTime.of(12, 0), 1L)
        ))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("at least 2 hours");
    }
}
