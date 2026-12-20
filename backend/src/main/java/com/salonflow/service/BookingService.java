package com.salonflow.service;

import com.salonflow.domain.*;
import com.salonflow.dto.Dtos.*;
import com.salonflow.exception.ApiException;
import com.salonflow.repository.AppointmentRepository;
import com.salonflow.repository.CustomerRepository;
import com.salonflow.repository.SalonServiceRepository;
import com.salonflow.repository.StaffMemberRepository;
import org.springframework.dao.DataIntegrityViolationException;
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

    private final AppointmentRepository appointmentRepository;
    private final SalonServiceRepository serviceRepository;
    private final CustomerRepository customerRepository;
    private final StaffMemberRepository staffRepository;
    private final SalonSettingsService settingsService;
    private final NotificationService notificationService;
    private final Clock clock;

    public BookingService(
            AppointmentRepository appointmentRepository,
            SalonServiceRepository serviceRepository,
            CustomerRepository customerRepository,
            StaffMemberRepository staffRepository,
            SalonSettingsService settingsService,
            NotificationService notificationService,
            Optional<Clock> clock) {
        this.appointmentRepository = appointmentRepository;
        this.serviceRepository = serviceRepository;
        this.customerRepository = customerRepository;
        this.staffRepository = staffRepository;
        this.settingsService = settingsService;
        this.notificationService = notificationService;
        this.clock = clock.orElse(Clock.systemDefaultZone());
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

    @Transactional
    public AppointmentDto createAppointment(CreateAppointmentRequest req) {
        if (req.idempotencyKey() != null && !req.idempotencyKey().isBlank()) {
            Optional<Appointment> existingByKey = appointmentRepository.findByIdempotencyKey(req.idempotencyKey().trim());
            if (existingByKey.isPresent()) {
                return toDto(existingByKey.get());
            }
        }

        SalonService service = serviceRepository.findById(req.serviceId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Selected service was not found."));
        if (!service.isActive()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Selected service is no longer active.");
        }

        LocalDate today = LocalDate.now(clock);
        LocalTime nowTime = LocalTime.now(clock);
        if (req.appointmentDate().isBefore(today) ||
                (req.appointmentDate().equals(today) && !req.startTime().isAfter(nowTime))) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Appointment date and time must be in the future.");
        }

        SalonSettings settings = settingsService.getEntity();
        if (settingsService.parseHolidays(settings).contains(req.appointmentDate().toString())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "The salon is closed on the selected holiday.");
        }

        OpeningHourDto dayHours = settingsService.parseOpeningHours(settings)
                .get(req.appointmentDate().getDayOfWeek().name());
        if (dayHours == null || dayHours.closed()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "The salon is closed on the selected day.");
        }

        LocalTime openTime = LocalTime.parse(dayHours.open());
        LocalTime closeTime = LocalTime.parse(dayHours.close());
        LocalTime endTime = req.startTime().plusMinutes(service.getDurationMinutes());

        if (req.startTime().isBefore(openTime) || endTime.isAfter(closeTime)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Selected time is outside salon operating hours.");
        }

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

        String normalizedEmail = req.email().trim().toLowerCase(Locale.ROOT);
        Customer customer = customerRepository.findByEmailIgnoreCase(normalizedEmail)
                .orElseGet(Customer::new);
        customer.setFullName(req.fullName().trim());
        customer.setEmail(normalizedEmail);
        customer.setPhone(req.phone().trim());
        customer.setUpdatedAt(Instant.now());
        customer = customerRepository.save(customer);

        String normalizedKey = req.idempotencyKey() != null && !req.idempotencyKey().isBlank()
                ? req.idempotencyKey().trim()
                : null;
        String cleanNotes = req.notes() != null && !req.notes().isBlank() ? req.notes().trim() : null;

        // If "Any available" was chosen, retry with the next free specialist if a concurrent request claims the first one.
        for (StaffMember candidate : availableCandidates) {
            Appointment appointment = new Appointment();
            appointment.setReferenceCode(generateReferenceCode());
            appointment.setService(service);
            appointment.setCustomer(customer);
            appointment.setStaff(candidate);
            appointment.setAppointmentDate(req.appointmentDate());
            appointment.setStartTime(req.startTime());
            appointment.setEndTime(endTime);
            appointment.setStatus(AppointmentStatus.PENDING);
            appointment.setNotes(cleanNotes);
            appointment.setIdempotencyKey(normalizedKey);

            try {
                Appointment saved = appointmentRepository.saveAndFlush(appointment);
                notificationService.notifyBookingCreated(saved);
                return toDto(saved);
            } catch (DataIntegrityViolationException ex) {
                if (normalizedKey != null) {
                    Optional<Appointment> concurrentDup = appointmentRepository.findByIdempotencyKey(normalizedKey);
                    if (concurrentDup.isPresent()) {
                        return toDto(concurrentDup.get());
                    }
                }
            }
        }

        throw new ApiException(HttpStatus.CONFLICT, "This time slot is no longer available. Please choose another time.");
    }

    @Transactional
    public PublicAppointmentDto createPublicAppointment(CreateAppointmentRequest req) {
        return toPublicDto(createAppointment(req));
    }

    @Transactional(readOnly = true)
    public PublicAppointmentDto getPublicByReferenceCode(String referenceCode) {
        return toPublicDto(getByReferenceCode(referenceCode));
    }

    @Transactional
    public PublicAppointmentDto cancelPublicAppointment(String referenceCode, String contact) {
        Appointment appointment = appointmentRepository.findByReferenceCodeWithDetails(referenceCode.trim().toUpperCase(Locale.ROOT))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Appointment not found."));

        String normalizedContact = contact == null ? "" : contact.trim();
        String customerEmail = appointment.getCustomer().getEmail();
        String customerPhoneDigits = appointment.getCustomer().getPhone().replaceAll("[^0-9]", "");
        String inputPhoneDigits = normalizedContact.replaceAll("[^0-9]", "");

        boolean emailMatches = normalizedContact.equalsIgnoreCase(customerEmail);
        boolean phoneMatches = !inputPhoneDigits.isEmpty() && inputPhoneDigits.equals(customerPhoneDigits);
        if (!emailMatches && !phoneMatches) {
            throw new ApiException(
                    HttpStatus.FORBIDDEN,
                    "The email or phone number does not match this appointment."
            );
        }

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
        return toPublicDto(toDto(saved));
    }

    @Transactional
    public PublicAppointmentDto reschedulePublicAppointment(String referenceCode, RescheduleAppointmentRequest req) {
        Appointment appointment = appointmentRepository.findByReferenceCodeWithDetails(referenceCode.trim().toUpperCase(Locale.ROOT))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Appointment not found."));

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
            appointment.setStaff(candidate);
            appointment.setAppointmentDate(newDate);
            appointment.setStartTime(newStart);
            appointment.setEndTime(newEnd);
            appointment.setStatus(AppointmentStatus.PENDING);
            appointment.setUpdatedAt(Instant.now());
            try {
                Appointment saved = appointmentRepository.saveAndFlush(appointment);
                notificationService.notifyStatusChanged(saved);
                return toPublicDto(toDto(saved));
            } catch (DataIntegrityViolationException ignored) {
                // try next available specialist
            }
        }

        throw new ApiException(HttpStatus.CONFLICT, "The selected new time slot is not available.");
    }

    private void verifyCustomerContact(Appointment appointment, String contact) {
        String normalizedContact = contact == null ? "" : contact.trim();
        String customerEmail = appointment.getCustomer().getEmail();
        String customerPhoneDigits = appointment.getCustomer().getPhone().replaceAll("[^0-9]", "");
        String inputPhoneDigits = normalizedContact.replaceAll("[^0-9]", "");

        boolean emailMatches = normalizedContact.equalsIgnoreCase(customerEmail);
        boolean phoneMatches = !inputPhoneDigits.isEmpty() && inputPhoneDigits.equals(customerPhoneDigits);
        if (!emailMatches && !phoneMatches) {
            throw new ApiException(
                    HttpStatus.FORBIDDEN,
                    "The email or phone number does not match this appointment."
            );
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

    @Transactional(readOnly = true)
    public AppointmentDto getByReferenceCode(String referenceCode) {
        return appointmentRepository.findByReferenceCodeWithDetails(referenceCode.trim().toUpperCase(Locale.ROOT))
                .map(this::toDto)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Appointment not found."));
    }

    @Transactional(readOnly = true)
    public List<AppointmentDto> searchAppointments(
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

        Sort sort = Sort.by(Sort.Order.desc("appointmentDate"), Sort.Order.desc("startTime"));
        return appointmentRepository.findAll(spec, sort)
                .stream()
                .map(this::toDto)
                .toList();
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
        return toDto(saved);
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
                .map(this::toDto)
                .toList();

        List<AppointmentDto> recent = searchAppointments(null, null, null, null)
                .stream()
                .limit(6)
                .toList();

        return new DashboardOverviewDto(
                total, pending, confirmed, completed, cancelled, rejected, upcoming, recent
        );
    }

    private List<StaffMember> resolveCandidateStaff(Long staffId, Long serviceId) {
        List<StaffMember> qualified = staffRepository.findActiveByServiceId(serviceId);
        // Fallback if a newly created service has no explicit staff_services mapping yet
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
