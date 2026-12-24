package com.salonflow.service;

import com.salonflow.domain.*;
import com.salonflow.dto.Dtos.*;
import com.salonflow.exception.ApiException;
import com.salonflow.repository.AppointmentRepository;
import com.salonflow.repository.CustomerRepository;
import com.salonflow.repository.SalonServiceRepository;
import com.salonflow.repository.StaffMemberRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.*;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Service
public class BookingService {

    private static final List<AppointmentStatus> BLOCKING_STATUSES =
            List.of(AppointmentStatus.PENDING, AppointmentStatus.CONFIRMED);
    private static final DateTimeFormatter LABEL_FORMAT = DateTimeFormatter.ofPattern("h:mm a", Locale.ENGLISH);
    private static final DateTimeFormatter TIME_FORMAT = DateTimeFormatter.ofPattern("HH:mm");
    private static final String VERIFICATION_FAILED_MSG =
            "Unable to verify appointment reference and contact details.";

    private final AppointmentRepository appointmentRepository;
    private final SalonServiceRepository serviceRepository;
    private final CustomerRepository customerRepository;
    private final StaffMemberRepository staffRepository;
    private final SalonSettingsService settingsService;
    private final NotificationService notificationService;
    private final BookingAttemptService attemptService;
    private Clock clock;

    public BookingService(
            AppointmentRepository appointmentRepository,
            SalonServiceRepository serviceRepository,
            CustomerRepository customerRepository,
            StaffMemberRepository staffRepository,
            SalonSettingsService settingsService,
            NotificationService notificationService,
            BookingAttemptService attemptService,
            @Value("${app.salon.time-zone:Asia/Kolkata}") String timeZone,
            Optional<Clock> clock) {
        this.appointmentRepository = appointmentRepository;
        this.serviceRepository = serviceRepository;
        this.customerRepository = customerRepository;
        this.staffRepository = staffRepository;
        this.settingsService = settingsService;
        this.notificationService = notificationService;
        this.attemptService = attemptService;
        this.clock = clock.orElse(Clock.system(ZoneId.of(timeZone)));
    }

    public void setClockForTest(Clock clock) {
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public List<StaffMemberDto> getActiveStaff(Long serviceId) {
        List<StaffMember> members = (serviceId != null)
                ? staffRepository.findActiveByServiceId(serviceId)
                : staffRepository.findByActiveTrueOrderByIdAsc();
        return members.stream()
                .map(s -> new StaffMemberDto(
                        s.getId(),
                        s.getFullName(),
                        s.getSpecialty(),
                        s.getBio(),
                        s.getAvatarUrl(),
                        s.isActive(),
                        s.getServices().stream().map(SalonService::getId).sorted().toList()
                ))
                .toList();
    }

    @Transactional(readOnly = true)
    public AvailabilityResponse getAvailability(LocalDate date, Long serviceId, Long staffId) {
        SalonService service = serviceRepository.findById(serviceId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Selected service was not found."));
        if (!service.isActive()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "This service is currently unavailable for booking.");
        }

        List<StaffMember> candidateStaff = resolveCandidateStaff(staffId, serviceId);
        if (candidateStaff.isEmpty()) {
            return new AvailabilityResponse(date, serviceId, staffId, true, "No specialists are currently available.", List.of());
        }

        LocalDate today = LocalDate.now(clock);
        if (date.isBefore(today)) {
            return new AvailabilityResponse(date, serviceId, staffId, true, "Cannot book appointments in the past.", List.of());
        }

        SalonSettings settings = settingsService.getEntity();
        List<String> holidays = settingsService.parseHolidays(settings);
        if (holidays.contains(date.toString())) {
            return new AvailabilityResponse(date, serviceId, staffId, true, "The salon is closed for a holiday on this date.", List.of());
        }

        Map<String, OpeningHourDto> openingHours = settingsService.parseOpeningHours(settings);
        OpeningHourDto dayHours = openingHours.get(date.getDayOfWeek().name());
        if (dayHours == null || dayHours.closed()) {
            return new AvailabilityResponse(date, serviceId, staffId, true, "The salon is closed on " + formatDayName(date.getDayOfWeek()) + ".", List.of());
        }

        LocalTime openTime = LocalTime.parse(dayHours.open());
        LocalTime closeTime = LocalTime.parse(dayHours.close());
        int interval = Math.max(15, settings.getSlotIntervalMinutes());
        int duration = service.getDurationMinutes();

        List<Appointment> existing = appointmentRepository.findByDateAndStatusIn(date, BLOCKING_STATUSES);
        LocalTime nowTime = LocalTime.now(clock);

        List<TimeSlotDto> slots = new ArrayList<>();
        LocalTime candidate = openTime;
        while (!candidate.plusMinutes(duration).isAfter(closeTime)) {
            LocalTime candidateEnd = candidate.plusMinutes(duration);
            boolean isPastToday = date.equals(today) && !candidate.isAfter(nowTime);
            if (!isPastToday && findFirstAvailableStaff(candidate, candidateEnd, candidateStaff, existing).isPresent()) {
                slots.add(new TimeSlotDto(
                        candidate.format(TIME_FORMAT),
                        candidateEnd.format(TIME_FORMAT),
                        candidate.format(LABEL_FORMAT)
                ));
            }
            candidate = candidate.plusMinutes(interval);
        }

        return new AvailabilityResponse(date, serviceId, staffId, false, null, slots);
    }

    public AppointmentDto createAppointment(CreateAppointmentRequest req) {
        String normalizedKey = req.idempotencyKey() != null && !req.idempotencyKey().isBlank()
                ? req.idempotencyKey().trim()
                : null;

        if (normalizedKey != null) {
            Optional<AppointmentDto> existingByKey = appointmentRepository.findByIdempotencyKeyWithDetails(normalizedKey)
                    .map(attemptService::toDto);
            if (existingByKey.isPresent()) {
                return existingByKey.get();
            }
        }

        SalonService service = serviceRepository.findById(req.serviceId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Selected service was not found."));
        if (!service.isActive()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Selected service is no longer active.");
        }

        LocalTime endTime = req.startTime().plusMinutes(service.getDurationMinutes());
        validateBookableWindow(req.appointmentDate(), req.startTime(), endTime);

        List<StaffMember> candidateStaff = resolveCandidateStaff(req.staffId(), service.getId());
        List<Appointment> existing = appointmentRepository.findByDateAndStatusIn(req.appointmentDate(), BLOCKING_STATUSES);

        List<StaffMember> availableCandidates = candidateStaff.stream()
                .filter(member -> isStaffFree(req.startTime(), endTime, member, existing))
                .toList();

        if (availableCandidates.isEmpty()) {
            throw new ApiException(
                    HttpStatus.CONFLICT,
                    "This time slot is no longer available. Please choose another time."
            );
        }

        Customer customer = upsertCustomer(req.fullName(), req.email(), req.phone());
        String cleanNotes = req.notes() != null && !req.notes().isBlank() ? req.notes().trim() : null;

        // Each attempt runs in its own REQUIRES_NEW transaction so a DB constraint violation
        // never poisons the Hibernate session for subsequent specialist retries.
        for (StaffMember candidate : availableCandidates) {
            try {
                return attemptService.tryCreateAppointment(
                        generateReferenceCode(),
                        service.getId(),
                        customer.getId(),
                        candidate.getId(),
                        req.appointmentDate(),
                        req.startTime(),
                        endTime,
                        cleanNotes,
                        normalizedKey
                );
            } catch (DataIntegrityViolationException ex) {
                if (normalizedKey != null) {
                    Optional<AppointmentDto> concurrentDup =
                            appointmentRepository.findByIdempotencyKeyWithDetails(normalizedKey)
                                    .map(attemptService::toDto);
                    if (concurrentDup.isPresent()) {
                        return concurrentDup.get();
                    }
                }
            }
        }

        throw new ApiException(HttpStatus.CONFLICT, "This time slot is no longer available. Please choose another time.");
    }

    public PublicAppointmentDto createPublicAppointment(CreateAppointmentRequest req) {
        return toPublicDto(createAppointment(req));
    }

    @Transactional(readOnly = true)
    public PublicAppointmentDto getPublicByReferenceCode(String referenceCode) {
        return toPublicDto(getByReferenceCode(referenceCode));
    }

    @Transactional
    public PublicAppointmentDto cancelPublicAppointment(String referenceCode, String contact) {
        Appointment appointment = appointmentRepository
                .findByReferenceCodeWithDetails(referenceCode.trim().toUpperCase(Locale.ROOT))
                .orElseThrow(() -> new ApiException(HttpStatus.FORBIDDEN, VERIFICATION_FAILED_MSG));

        verifyCustomerContact(appointment, contact);

        if (appointment.getStatus() != AppointmentStatus.PENDING &&
                appointment.getStatus() != AppointmentStatus.CONFIRMED) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "Only pending or confirmed appointments can be cancelled."
            );
        }

        LocalDateTime slotStart = LocalDateTime.of(appointment.getAppointmentDate(), appointment.getStartTime());
        LocalDateTime now = LocalDateTime.now(clock);
        if (!slotStart.isAfter(now.plusHours(2))) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "Online cancellation is only available at least 2 hours before the appointment. Please call the salon directly."
            );
        }

        appointment.setStatus(AppointmentStatus.CANCELLED);
        appointment.setUpdatedAt(Instant.now());
        Appointment saved = appointmentRepository.save(appointment);
        notificationService.notifyStatusChanged(saved);
        return toPublicDto(attemptService.toDto(saved));
    }

    public PublicAppointmentDto reschedulePublicAppointment(String referenceCode, RescheduleAppointmentRequest req) {
        Appointment appointment = appointmentRepository
                .findByReferenceCodeWithDetails(referenceCode.trim().toUpperCase(Locale.ROOT))
                .orElseThrow(() -> new ApiException(HttpStatus.FORBIDDEN, VERIFICATION_FAILED_MSG));

        verifyCustomerContact(appointment, req.contact());

        if (appointment.getStatus() != AppointmentStatus.PENDING &&
                appointment.getStatus() != AppointmentStatus.CONFIRMED) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "Only pending or confirmed appointments can be rescheduled."
            );
        }

        LocalDateTime currentSlotStart = LocalDateTime.of(appointment.getAppointmentDate(), appointment.getStartTime());
        if (!currentSlotStart.isAfter(LocalDateTime.now(clock).plusHours(2))) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "Online rescheduling is only available at least 2 hours before the current appointment."
            );
        }

        SalonService service = appointment.getService();
        LocalDate newDate = req.appointmentDate();
        LocalTime newStart = req.startTime();
        LocalTime newEnd = newStart.plusMinutes(service.getDurationMinutes());

        validateBookableWindow(newDate, newStart, newEnd);

        List<StaffMember> candidateStaff = resolveCandidateStaff(req.staffId(), service.getId());
        List<Appointment> existing = appointmentRepository.findByDateAndStatusIn(newDate, BLOCKING_STATUSES)
                .stream()
                .filter(a -> !Objects.equals(a.getId(), appointment.getId()))
                .toList();

        List<StaffMember> available = candidateStaff.stream()
                .filter(member -> isStaffFree(newStart, newEnd, member, existing))
                .toList();

        if (available.isEmpty()) {
            throw new ApiException(HttpStatus.CONFLICT, "The selected new time slot is not available.");
        }

        for (StaffMember candidate : available) {
            try {
                AppointmentDto updated = attemptService.tryRescheduleAppointment(
                        appointment.getId(),
                        candidate.getId(),
                        newDate,
                        newStart,
                        newEnd
                );
                return toPublicDto(updated);
            } catch (DataIntegrityViolationException ignored) {
                // REQUIRES_NEW rolled back cleanly; try next specialist
            }
        }

        throw new ApiException(HttpStatus.CONFLICT, "The selected new time slot is not available.");
    }

    @Transactional(readOnly = true)
    public AppointmentDto getByReferenceCode(String referenceCode) {
        return appointmentRepository.findByReferenceCodeWithDetails(referenceCode.trim().toUpperCase(Locale.ROOT))
                .map(attemptService::toDto)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Appointment not found."));
    }

    private static final Sort APPOINTMENT_DESC_SORT =
            Sort.by(Sort.Order.desc("appointmentDate"), Sort.Order.desc("startTime"));

    @Transactional(readOnly = true)
    public List<AppointmentDto> searchAppointments(
            AppointmentStatus status, LocalDate fromDate, LocalDate toDate, String query) {
        return appointmentRepository.findAll(buildAppointmentSpec(status, fromDate, toDate, query), APPOINTMENT_DESC_SORT)
                .stream()
                .map(attemptService::toDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<AppointmentDto> searchAppointments(
            AppointmentStatus status, LocalDate fromDate, LocalDate toDate, String query, int page, int size) {
        PageRequest pageable = PageRequest.of(page, size, APPOINTMENT_DESC_SORT);
        return appointmentRepository.findAll(buildAppointmentSpec(status, fromDate, toDate, query), pageable)
                .getContent()
                .stream()
                .map(attemptService::toDto)
                .toList();
    }

    private Specification<Appointment> buildAppointmentSpec(
            AppointmentStatus status, LocalDate fromDate, LocalDate toDate, String query) {
        String normalizedQ = (query != null && !query.isBlank()) ? query.trim().toLowerCase(Locale.ROOT) : null;

        Specification<Appointment> spec = Specification.where(null);
        if (status != null) {
            spec = spec.and((root, cq, cb) -> cb.equal(root.get("status"), status));
        }
        if (fromDate != null) {
            spec = spec.and((root, cq, cb) -> cb.greaterThanOrEqualTo(root.get("appointmentDate"), fromDate));
        }
        if (toDate != null) {
            spec = spec.and((root, cq, cb) -> cb.lessThanOrEqualTo(root.get("appointmentDate"), toDate));
        }
        if (normalizedQ != null) {
            String pattern = "%" + normalizedQ + "%";
            spec = spec.and((root, cq, cb) -> cb.or(
                    cb.like(cb.lower(root.get("referenceCode")), pattern),
                    cb.like(cb.lower(root.join("customer").get("fullName")), pattern),
                    cb.like(cb.lower(root.join("customer").get("email")), pattern),
                    cb.like(cb.lower(root.join("service").get("name")), pattern)
            ));
        }
        return spec;
    }

    @Transactional
    public AppointmentDto updateStatus(Long id, AppointmentStatus newStatus) {
        Appointment appointment = appointmentRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Appointment not found."));

        AppointmentStatus current = appointment.getStatus();
        if (current == AppointmentStatus.COMPLETED || current == AppointmentStatus.REJECTED) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Cannot change status of a " + current.name().toLowerCase() + " appointment.");
        }
        if (newStatus == AppointmentStatus.PENDING) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Cannot revert an appointment back to pending.");
        }
        if (newStatus == AppointmentStatus.COMPLETED && current != AppointmentStatus.CONFIRMED) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Only confirmed appointments can be marked as completed.");
        }

        appointment.setStatus(newStatus);
        appointment.setUpdatedAt(Instant.now());
        Appointment saved = appointmentRepository.save(appointment);
        notificationService.notifyStatusChanged(saved);
        return attemptService.toDto(saved);
    }

    @Transactional(readOnly = true)
    public DashboardOverviewDto getOverview() {
        long total = appointmentRepository.count();
        long pending = appointmentRepository.countByStatus(AppointmentStatus.PENDING);
        long confirmed = appointmentRepository.countByStatus(AppointmentStatus.CONFIRMED);
        long completed = appointmentRepository.countByStatus(AppointmentStatus.COMPLETED);
        long cancelled = appointmentRepository.countByStatus(AppointmentStatus.CANCELLED);
        long rejected = appointmentRepository.countByStatus(AppointmentStatus.REJECTED);

        LocalDate today = LocalDate.now(clock);
        List<AppointmentDto> upcoming = appointmentRepository.findUpcoming(today, BLOCKING_STATUSES)
                .stream()
                .limit(6)
                .map(attemptService::toDto)
                .toList();

        List<AppointmentDto> recent = searchAppointments(null, null, null, null, 0, 6);

        return new DashboardOverviewDto(
                total, pending, confirmed, completed, cancelled, rejected, upcoming, recent
        );
    }

    @Transactional
    protected Customer upsertCustomer(String fullName, String email, String phone) {
        String normalizedEmail = email.trim().toLowerCase(Locale.ROOT);
        Customer customer = customerRepository.findByEmailIgnoreCase(normalizedEmail)
                .orElseGet(Customer::new);
        customer.setFullName(fullName.trim());
        customer.setEmail(normalizedEmail);
        customer.setPhone(phone.trim());
        customer.setUpdatedAt(Instant.now());
        return customerRepository.save(customer);
    }

    private void verifyCustomerContact(Appointment appointment, String contact) {
        String normalizedContact = contact == null ? "" : contact.trim();
        String customerEmail = appointment.getCustomer().getEmail();
        String customerPhoneDigits = appointment.getCustomer().getPhone().replaceAll("[^0-9]", "");
        String inputPhoneDigits = normalizedContact.replaceAll("[^0-9]", "");

        boolean emailMatches = normalizedContact.equalsIgnoreCase(customerEmail);
        boolean phoneMatches = !inputPhoneDigits.isEmpty() && inputPhoneDigits.equals(customerPhoneDigits);
        if (!emailMatches && !phoneMatches) {
            throw new ApiException(HttpStatus.FORBIDDEN, VERIFICATION_FAILED_MSG);
        }
    }

    private void validateBookableWindow(LocalDate date, LocalTime start, LocalTime end) {
        LocalDate today = LocalDate.now(clock);
        LocalTime nowTime = LocalTime.now(clock);
        if (date.isBefore(today) || (date.equals(today) && !start.isAfter(nowTime))) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Appointment date and time must be in the future.");
        }

        SalonSettings settings = settingsService.getEntity();
        if (settingsService.parseHolidays(settings).contains(date.toString())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "The salon is closed on the selected holiday.");
        }

        OpeningHourDto dayHours = settingsService.parseOpeningHours(settings).get(date.getDayOfWeek().name());
        if (dayHours == null || dayHours.closed()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "The salon is closed on the selected day.");
        }

        LocalTime openTime = LocalTime.parse(dayHours.open());
        LocalTime closeTime = LocalTime.parse(dayHours.close());
        if (start.isBefore(openTime) || end.isAfter(closeTime)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Selected time is outside salon operating hours.");
        }
    }

    private List<StaffMember> resolveCandidateStaff(Long staffId, Long serviceId) {
        List<StaffMember> qualified = staffRepository.findActiveByServiceId(serviceId);
        if (qualified.isEmpty()) {
            qualified = staffRepository.findByActiveTrueOrderByIdAsc();
        }
        if (staffId != null) {
            StaffMember member = staffRepository.findById(staffId)
                    .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Selected specialist was not found."));
            if (!member.isActive()) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Selected specialist is currently unavailable.");
            }
            boolean canPerform = qualified.stream().anyMatch(q -> Objects.equals(q.getId(), member.getId()));
            if (!canPerform) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Selected specialist does not perform this service.");
            }
            return List.of(member);
        }
        return qualified;
    }

    private boolean isStaffFree(
            LocalTime start, LocalTime end, StaffMember member, List<Appointment> existing) {
        return existing.stream().noneMatch(a ->
                (a.getStaff() == null || Objects.equals(a.getStaff().getId(), member.getId())) &&
                start.isBefore(a.getEndTime()) && end.isAfter(a.getStartTime())
        );
    }

    private Optional<StaffMember> findFirstAvailableStaff(
            LocalTime start, LocalTime end, List<StaffMember> candidates, List<Appointment> existing) {
        return candidates.stream()
                .filter(member -> isStaffFree(start, end, member, existing))
                .findFirst();
    }

    private String generateReferenceCode() {
        String random = UUID.randomUUID().toString().replace("-", "").substring(0, 6).toUpperCase(Locale.ROOT);
        return "SF-" + random;
    }

    private String formatDayName(DayOfWeek day) {
        String lower = day.name().toLowerCase(Locale.ENGLISH);
        return Character.toUpperCase(lower.charAt(0)) + lower.substring(1);
    }

    public PublicAppointmentDto toPublicDto(AppointmentDto a) {
        return new PublicAppointmentDto(
                a.referenceCode(),
                a.serviceId(),
                a.serviceName(),
                a.categoryName(),
                a.staffName(),
                a.price(),
                a.durationMinutes(),
                a.appointmentDate(),
                a.startTime(),
                a.endTime(),
                a.status(),
                a.createdAt()
        );
    }

    public AppointmentDto toDto(Appointment a) {
        return attemptService.toDto(a);
    }
}
