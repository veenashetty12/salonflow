package com.salonflow.service;

import com.salonflow.domain.SalonService;
import com.salonflow.domain.StaffMember;
import com.salonflow.dto.Dtos.SaveStaffRequest;
import com.salonflow.dto.Dtos.StaffMemberDto;
import com.salonflow.exception.ApiException;
import com.salonflow.repository.SalonServiceRepository;
import com.salonflow.repository.StaffMemberRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Service
public class StaffService {

    private final StaffMemberRepository staffRepository;
    private final SalonServiceRepository serviceRepository;

    public StaffService(
            StaffMemberRepository staffRepository,
            SalonServiceRepository serviceRepository) {
        this.staffRepository = staffRepository;
        this.serviceRepository = serviceRepository;
    }

    @Transactional(readOnly = true)
    public List<StaffMemberDto> getAllStaff() {
        return staffRepository.findAllByOrderByIdAsc()
                .stream()
                .map(this::toDto)
                .toList();
    }

    @Transactional
    public StaffMemberDto createStaff(SaveStaffRequest req) {
        StaffMember member = new StaffMember();
        applyFields(member, req);
        return toDto(staffRepository.save(member));
    }

    @Transactional
    public StaffMemberDto updateStaff(Long id, SaveStaffRequest req) {
        StaffMember member = staffRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Staff member not found."));
        applyFields(member, req);
        return toDto(staffRepository.save(member));
    }

    @Transactional
    public StaffMemberDto toggleActive(Long id) {
        StaffMember member = staffRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Staff member not found."));
        member.setActive(!member.isActive());
        return toDto(staffRepository.save(member));
    }

    private void applyFields(StaffMember member, SaveStaffRequest req) {
        member.setFullName(req.fullName().trim());
        member.setSpecialty(req.specialty().trim());
        member.setBio(req.bio() != null && !req.bio().isBlank() ? req.bio().trim() : null);
        member.setAvatarUrl(req.avatarUrl() != null && !req.avatarUrl().isBlank() ? req.avatarUrl().trim() : null);
        member.setActive(req.active());

        if (req.serviceIds() != null) {
            Set<SalonService> assigned = new HashSet<>(serviceRepository.findAllById(req.serviceIds()));
            member.setServices(assigned);
        }
    }

    private StaffMemberDto toDto(StaffMember s) {
        List<Long> serviceIds = s.getServices().stream()
                .map(SalonService::getId)
                .sorted()
                .toList();
        return new StaffMemberDto(
                s.getId(),
                s.getFullName(),
                s.getSpecialty(),
                s.getBio(),
                s.getAvatarUrl(),
                s.isActive(),
                serviceIds
        );
    }
}
