package com.salonflow.controller;

import com.salonflow.dto.Dtos.*;
import com.salonflow.service.BookingService;
import com.salonflow.service.SalonCatalogService;
import com.salonflow.service.SalonSettingsService;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/public")
public class PublicController {

    private final SalonSettingsService settingsService;
    private final SalonCatalogService catalogService;
    private final BookingService bookingService;

    public PublicController(
            SalonSettingsService settingsService,
            SalonCatalogService catalogService,
            BookingService bookingService) {
        this.settingsService = settingsService;
        this.catalogService = catalogService;
        this.bookingService = bookingService;
    }

    @GetMapping("/settings")
    public SalonSettingsDto getSettings() {
        return settingsService.getSettings();
    }

    @GetMapping("/categories")
    public List<ServiceCategoryDto> getCategories() {
        return catalogService.getCategories();
    }

    @GetMapping("/services")
    public List<SalonServiceDto> getActiveServices() {
        return catalogService.getActiveServices();
    }

    @GetMapping("/staff")
    public List<StaffMemberDto> getActiveStaff(@RequestParam(required = false) Long serviceId) {
        return bookingService.getActiveStaff(serviceId);
    }

    @GetMapping("/availability")
    public AvailabilityResponse getAvailability(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestParam Long serviceId,
            @RequestParam(required = false) Long staffId) {
        return bookingService.getAvailability(date, serviceId, staffId);
    }

    @PostMapping("/appointments")
    @ResponseStatus(HttpStatus.CREATED)
    public PublicAppointmentDto createAppointment(@Valid @RequestBody CreateAppointmentRequest req) {
        return bookingService.createPublicAppointment(req);
    }

    @GetMapping("/appointments/{referenceCode}")
    public PublicAppointmentDto getAppointmentByReference(@PathVariable String referenceCode) {
        return bookingService.getPublicByReferenceCode(referenceCode);
    }

    @PostMapping("/appointments/{referenceCode}/cancel")
    public PublicAppointmentDto cancelAppointment(
            @PathVariable String referenceCode,
            @Valid @RequestBody CancelAppointmentRequest req) {
        return bookingService.cancelPublicAppointment(referenceCode, req.contact());
    }

    @PostMapping("/appointments/{referenceCode}/reschedule")
    public PublicAppointmentDto rescheduleAppointment(
            @PathVariable String referenceCode,
            @Valid @RequestBody RescheduleAppointmentRequest req) {
        return bookingService.reschedulePublicAppointment(referenceCode, req);
    }
}
