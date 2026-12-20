package com.salonflow.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.salonflow.domain.SalonSettings;
import com.salonflow.dto.Dtos.OpeningHourDto;
import com.salonflow.dto.Dtos.SalonSettingsDto;
import com.salonflow.exception.ApiException;
import com.salonflow.repository.SalonSettingsRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Map;

@Service
public class SalonSettingsService {

    private static final Long DEFAULT_SETTINGS_ID = 1L;
    private final SalonSettingsRepository settingsRepository;
    private final ObjectMapper objectMapper;

    public SalonSettingsService(SalonSettingsRepository settingsRepository, ObjectMapper objectMapper) {
        this.settingsRepository = settingsRepository;
        this.objectMapper = objectMapper;
    }

    @Transactional(readOnly = true)
    public SalonSettingsDto getSettings() {
        SalonSettings entity = getEntity();
        return toDto(entity);
    }

    @Transactional
    public SalonSettingsDto updateSettings(SalonSettingsDto dto) {
        SalonSettings entity = getEntity();
        entity.setSalonName(dto.salonName().trim());
        entity.setTagline(dto.tagline().trim());
        entity.setDescription(dto.description().trim());
        entity.setPhone(dto.phone().trim());
        entity.setEmail(dto.email().trim());
        entity.setAddress(dto.address().trim());
        entity.setInstagramUrl(dto.instagramUrl());
        entity.setFacebookUrl(dto.facebookUrl());
        entity.setSlotIntervalMinutes(dto.slotIntervalMinutes());
        entity.setCurrencyCode(dto.currencyCode() != null && !dto.currencyCode().isBlank() ? dto.currencyCode().trim().toUpperCase() : "USD");
        try {
            entity.setOpeningHoursJson(objectMapper.writeValueAsString(dto.openingHours()));
            entity.setHolidaysJson(objectMapper.writeValueAsString(dto.holidays()));
        } catch (Exception ex) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid opening hours or holidays format.");
        }
        entity.setUpdatedAt(Instant.now());
        return toDto(settingsRepository.save(entity));
    }

    public SalonSettings getEntity() {
        return settingsRepository.findById(DEFAULT_SETTINGS_ID)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Salon settings not configured."));
    }

    public Map<String, OpeningHourDto> parseOpeningHours(SalonSettings entity) {
        try {
            return objectMapper.readValue(entity.getOpeningHoursJson(), new TypeReference<>() {});
        } catch (Exception ex) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Unable to parse salon opening hours.");
        }
    }

    public List<String> parseHolidays(SalonSettings entity) {
        try {
            return objectMapper.readValue(entity.getHolidaysJson(), new TypeReference<>() {});
        } catch (Exception ex) {
            return List.of();
        }
    }

    private SalonSettingsDto toDto(SalonSettings entity) {
        return new SalonSettingsDto(
                entity.getSalonName(),
                entity.getTagline(),
                entity.getDescription(),
                entity.getPhone(),
                entity.getEmail(),
                entity.getAddress(),
                entity.getInstagramUrl(),
                entity.getFacebookUrl(),
                entity.getSlotIntervalMinutes(),
                entity.getCurrencyCode(),
                parseOpeningHours(entity),
                parseHolidays(entity)
        );
    }
}
