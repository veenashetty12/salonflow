package com.salonflow.controller;

import com.salonflow.domain.AppointmentStatus;
import com.salonflow.dto.Dtos.*;
import com.salonflow.service.BookingService;
import com.salonflow.service.CustomerService;
import com.salonflow.service.SalonCatalogService;
import com.salonflow.service.SalonSettingsService;
import com.salonflow.service.StaffService;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final BookingService bookingService;
    private final SalonCatalogService catalogService;
    private final CustomerService customerService;
    private final SalonSettingsService settingsService;
    private final StaffService staffService;

    public AdminController(
            BookingService bookingService,
            SalonCatalogService catalogService,
            CustomerService customerService,
            SalonSettingsService settingsService,
            StaffService staffService) {
        this.bookingService = bookingService;
        this.catalogService = catalogService;
        this.customerService = customerService;
        this.settingsService = settingsService;
        this.staffService = staffService;
    }

    @GetMapping("/overview")
    public DashboardOverviewDto getOverview() {
        return bookingService.getOverview();
    }

    @GetMapping("/appointments")
    public List<AppointmentDto> getAppointments(
            @RequestParam(required = false) AppointmentStatus status,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate,
            @RequestParam(required = false) String q,
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size) {
        List<AppointmentDto> all = bookingService.searchAppointments(status, fromDate, toDate, q);
        if (page != null && size != null && page >= 0 && size > 0) {
            int start = Math.min(page * size, all.size());
            int end = Math.min(start + size, all.size());
            return all.subList(start, end);
        }
        return all;
    }

    @PatchMapping("/appointments/{id}/status")
    public AppointmentDto updateAppointmentStatus(
            @PathVariable Long id,
            @Valid @RequestBody UpdateAppointmentStatusRequest req) {
        return bookingService.updateStatus(id, req.status());
    }

    @GetMapping("/categories")
    public List<ServiceCategoryDto> getCategories() {
        return catalogService.getCategories();
    }

    @GetMapping("/services")
    public List<SalonServiceDto> getAllServices() {
        return catalogService.getAllServicesForAdmin();
    }

    @PostMapping("/services")
    @ResponseStatus(HttpStatus.CREATED)
    public SalonServiceDto createService(@Valid @RequestBody SaveServiceRequest req) {
        return catalogService.createService(req);
    }

    @PutMapping("/services/{id}")
    public SalonServiceDto updateService(
            @PathVariable Long id,
            @Valid @RequestBody SaveServiceRequest req) {
        return catalogService.updateService(id, req);
    }

    @PatchMapping("/services/{id}/toggle")
    public SalonServiceDto toggleService(@PathVariable Long id) {
        return catalogService.toggleActive(id);
    }

    @GetMapping("/customers")
    public List<CustomerDto> getCustomers(@RequestParam(required = false) String q) {
        return customerService.searchCustomers(q);
    }

    @GetMapping("/customers/{id}")
    public CustomerDetailDto getCustomerDetail(@PathVariable Long id) {
        return customerService.getCustomerDetail(id);
    }

    @GetMapping("/staff")
    public List<StaffMemberDto> getAllStaff() {
        return staffService.getAllStaff();
    }

    @PostMapping("/staff")
    @ResponseStatus(HttpStatus.CREATED)
    public StaffMemberDto createStaff(@Valid @RequestBody SaveStaffRequest req) {
        return staffService.createStaff(req);
    }

    @PutMapping("/staff/{id}")
    public StaffMemberDto updateStaff(
            @PathVariable Long id,
            @Valid @RequestBody SaveStaffRequest req) {
        return staffService.updateStaff(id, req);
    }

    @PatchMapping("/staff/{id}/toggle")
    public StaffMemberDto toggleStaff(@PathVariable Long id) {
        return staffService.toggleActive(id);
    }

    @GetMapping("/settings")
    public SalonSettingsDto getSettings() {
        return settingsService.getSettings();
    }

    @PutMapping("/settings")
    public SalonSettingsDto updateSettings(@Valid @RequestBody SalonSettingsDto req) {
        return settingsService.updateSettings(req);
    }
}
