package com.salonflow.dto;

import com.salonflow.domain.AppointmentStatus;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Map;

public final class Dtos {
    private Dtos() {}

    public record OpeningHourDto(
            @NotBlank String open,
            @NotBlank String close,
            boolean closed
    ) {}

    public record SalonSettingsDto(
            @NotBlank String salonName,
            @NotBlank String tagline,
            @NotBlank String description,
            @NotBlank String phone,
            @NotBlank @Email String email,
            @NotBlank String address,
            String instagramUrl,
            String facebookUrl,
            @Min(15) @Max(120) int slotIntervalMinutes,
            @NotBlank @Size(max = 8) String currencyCode,
            @NotNull Map<String, OpeningHourDto> openingHours,
            @NotNull List<String> holidays
    ) {}

    public record ServiceCategoryDto(
            Long id,
            String name,
            String slug,
            int displayOrder
    ) {}

    public record SalonServiceDto(
            Long id,
            Long categoryId,
            String categoryName,
            String categorySlug,
            String name,
            String description,
            BigDecimal price,
            int durationMinutes,
            String imageUrl,
            boolean active,
            boolean featured
    ) {}

    public record SaveServiceRequest(
            @NotNull(message = "Category is required.") Long categoryId,
            @NotBlank(message = "Service name is required.") @Size(max = 140) String name,
            @NotBlank(message = "Description is required.") String description,
            @NotNull(message = "Price is required.") @DecimalMin(value = "0.0", inclusive = true) BigDecimal price,
            @Min(value = 15, message = "Duration must be at least 15 minutes.") @Max(480) int durationMinutes,
            @Size(max = 500) String imageUrl,
            boolean active,
            boolean featured
    ) {}

    public record StaffMemberDto(
            Long id,
            String fullName,
            String specialty,
            String bio,
            String avatarUrl,
            boolean active,
            List<Long> serviceIds
    ) {}

    public record SaveStaffRequest(
            @NotBlank(message = "Full name is required.") @Size(max = 120) String fullName,
            @NotBlank(message = "Specialty is required.") @Size(max = 120) String specialty,
            @Size(max = 1000) String bio,
            @Size(max = 500) String avatarUrl,
            boolean active,
            List<Long> serviceIds
    ) {}

    public record RescheduleAppointmentRequest(
            @NotBlank(message = "Please enter your email address or phone number.") String contact,
            @NotNull(message = "Please select a new appointment date.") LocalDate appointmentDate,
            @NotNull(message = "Please select a new time slot.") LocalTime startTime,
            Long staffId
    ) {}

    public record ChangePasswordRequest(
            @NotBlank(message = "Current password is required.") String currentPassword,
            @NotBlank(message = "New password is required.")
            @Size(min = 8, max = 100, message = "New password must be at least 8 characters.")
            String newPassword
    ) {}

    public record TimeSlotDto(
            String startTime,
            String endTime,
            String label
    ) {}

    public record AvailabilityResponse(
            LocalDate date,
            Long serviceId,
            Long staffId,
            boolean closed,
            String closedReason,
            List<TimeSlotDto> availableSlots
    ) {}

    public record CreateAppointmentRequest(
            @NotNull(message = "Please select a service.") Long serviceId,
            Long staffId,
            @NotNull(message = "Please select an appointment date.") LocalDate appointmentDate,
            @NotNull(message = "Please select a time slot.") LocalTime startTime,
            @NotBlank(message = "Full name is required.") @Size(max = 140) String fullName,
            @NotBlank(message = "Email address is required.") @Email(message = "Please enter a valid email address.") String email,
            @NotBlank(message = "Phone number is required.")
            @Pattern(regexp = "^[+0-9()\\s-]{7,25}$", message = "Please enter a valid phone number.")
            String phone,
            @Size(max = 1000) String notes,
            @Size(max = 100) String idempotencyKey
    ) {}

    /**
     * Public-safe booking confirmation/lookup DTO: intentionally omits customer PII (email, phone, notes).
     */
    public record PublicAppointmentDto(
            String referenceCode,
            Long serviceId,
            String serviceName,
            String categoryName,
            String staffName,
            BigDecimal price,
            int durationMinutes,
            LocalDate appointmentDate,
            String startTime,
            String endTime,
            AppointmentStatus status,
            Instant createdAt
    ) {}

    public record AppointmentDto(
            Long id,
            String referenceCode,
            Long serviceId,
            String serviceName,
            String categoryName,
            Long staffId,
            String staffName,
            BigDecimal price,
            int durationMinutes,
            Long customerId,
            String customerName,
            String customerEmail,
            String customerPhone,
            LocalDate appointmentDate,
            String startTime,
            String endTime,
            AppointmentStatus status,
            String notes,
            Instant createdAt
    ) {}

    public record UpdateAppointmentStatusRequest(
            @NotNull(message = "Status is required.") AppointmentStatus status
    ) {}

    public record CancelAppointmentRequest(
            @NotBlank(message = "Please enter your email address or phone number to confirm cancellation.")
            String contact
    ) {}

    public record LoginRequest(
            @NotBlank @Email String email,
            @NotBlank String password
    ) {}

    public record AdminProfileDto(
            Long id,
            String email,
            String fullName,
            String role
    ) {}

    public record AuthResponse(
            AdminProfileDto admin
    ) {}

    public record DashboardOverviewDto(
            long totalAppointments,
            long pendingCount,
            long confirmedCount,
            long completedCount,
            long cancelledCount,
            long rejectedCount,
            List<AppointmentDto> upcomingAppointments,
            List<AppointmentDto> recentActivity
    ) {}

    public record CustomerDto(
            Long id,
            String fullName,
            String email,
            String phone,
            long totalAppointments,
            Instant createdAt
    ) {}

    public record CustomerDetailDto(
            CustomerDto customer,
            List<AppointmentDto> appointments
    ) {}
}
