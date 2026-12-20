package com.salonflow;

import com.salonflow.domain.AppointmentStatus;
import com.salonflow.dto.Dtos.AvailabilityResponse;
import com.salonflow.dto.Dtos.AppointmentDto;
import com.salonflow.dto.Dtos.CreateAppointmentRequest;
import com.salonflow.exception.ApiException;
import com.salonflow.repository.SalonServiceRepository;
import com.salonflow.service.BookingService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpStatus;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.temporal.TemporalAdjusters;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest
@ActiveProfiles("test")
@Transactional
class BookingServiceTest {

    @Autowired
    private BookingService bookingService;

    @Autowired
    private SalonServiceRepository serviceRepository;

    private LocalDate nextMonday() {
        return LocalDate.now().with(TemporalAdjusters.next(DayOfWeek.MONDAY));
    }

    private LocalDate nextSunday() {
        return LocalDate.now().with(TemporalAdjusters.next(DayOfWeek.SUNDAY));
    }

    @Test
    void rejectsPastDateAvailabilityAndBooking() {
        LocalDate yesterday = LocalDate.now().minusDays(1);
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
    void allowsConcurrentSlotsForDifferentStaffAndPreventsSameStaffOverlap() {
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
}
