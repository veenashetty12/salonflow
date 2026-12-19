package com.salonflow.service;

import com.salonflow.domain.SalonService;
import com.salonflow.domain.ServiceCategory;
import com.salonflow.dto.Dtos.SalonServiceDto;
import com.salonflow.dto.Dtos.SaveServiceRequest;
import com.salonflow.dto.Dtos.ServiceCategoryDto;
import com.salonflow.exception.ApiException;
import com.salonflow.repository.SalonServiceRepository;
import com.salonflow.repository.ServiceCategoryRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

@Service
public class SalonCatalogService {

    private final ServiceCategoryRepository categoryRepository;
    private final SalonServiceRepository serviceRepository;

    public SalonCatalogService(
            ServiceCategoryRepository categoryRepository,
            SalonServiceRepository serviceRepository) {
        this.categoryRepository = categoryRepository;
        this.serviceRepository = serviceRepository;
    }

    @Transactional(readOnly = true)
    public List<ServiceCategoryDto> getCategories() {
        return categoryRepository.findAllByOrderByDisplayOrderAscNameAsc()
                .stream()
                .map(c -> new ServiceCategoryDto(c.getId(), c.getName(), c.getSlug(), c.getDisplayOrder()))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<SalonServiceDto> getActiveServices() {
        return serviceRepository.findAllActiveWithCategory()
                .stream()
                .map(this::toDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<SalonServiceDto> getAllServicesForAdmin() {
        return serviceRepository.findAllWithCategory()
                .stream()
                .map(this::toDto)
                .toList();
    }

    @Transactional
    public SalonServiceDto createService(SaveServiceRequest req) {
        ServiceCategory category = categoryRepository.findById(req.categoryId())
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "Selected category does not exist."));
        SalonService entity = new SalonService();
        applyFields(entity, category, req);
        return toDto(serviceRepository.save(entity));
    }

    @Transactional
    public SalonServiceDto updateService(Long id, SaveServiceRequest req) {
        SalonService entity = serviceRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Service not found."));
        ServiceCategory category = categoryRepository.findById(req.categoryId())
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "Selected category does not exist."));
        applyFields(entity, category, req);
        entity.setUpdatedAt(Instant.now());
        return toDto(serviceRepository.save(entity));
    }

    @Transactional
    public SalonServiceDto toggleActive(Long id) {
        SalonService entity = serviceRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Service not found."));
        entity.setActive(!entity.isActive());
        entity.setUpdatedAt(Instant.now());
        return toDto(serviceRepository.save(entity));
    }

    private void applyFields(SalonService entity, ServiceCategory category, SaveServiceRequest req) {
        entity.setCategory(category);
        entity.setName(req.name().trim());
        entity.setDescription(req.description().trim());
        entity.setPrice(req.price());
        entity.setDurationMinutes(req.durationMinutes());
        entity.setImageUrl(req.imageUrl() != null && !req.imageUrl().isBlank() ? req.imageUrl().trim() : null);
        entity.setActive(req.active());
        entity.setFeatured(req.featured());
    }

    public SalonServiceDto toDto(SalonService s) {
        return new SalonServiceDto(
                s.getId(),
                s.getCategory().getId(),
                s.getCategory().getName(),
                s.getCategory().getSlug(),
                s.getName(),
                s.getDescription(),
                s.getPrice(),
                s.getDurationMinutes(),
                s.getImageUrl(),
                s.isActive(),
                s.isFeatured()
        );
    }
}
