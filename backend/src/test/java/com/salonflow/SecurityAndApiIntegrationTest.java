package com.salonflow;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.salonflow.repository.AppointmentRepository;
import com.salonflow.security.RateLimitFilter;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.temporal.TemporalAdjusters;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class SecurityAndApiIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private AppointmentRepository appointmentRepository;

    @Autowired
    private RateLimitFilter rateLimitFilter;

    @BeforeEach
    void setup() {
        appointmentRepository.deleteAll();
        rateLimitFilter.clearAllBucketsForTest();
    }

    @Test
    void publicEndpointsWorkAndAdminEndpointsRequireAuth() throws Exception {
        mockMvc.perform(get("/api/public/services"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].name").exists());

        mockMvc.perform(get("/api/admin/overview"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void cancelAndRescheduleReturnUniformForbiddenForUnknownCodeOrWrongContact() throws Exception {
        LocalDate nextTuesday = LocalDate.now().with(TemporalAdjusters.next(DayOfWeek.TUESDAY));

        String bookingPayload = """
                {
                  "serviceId": 1,
                  "appointmentDate": "%s",
                  "startTime": "11:00",
                  "fullName": "Sophia Laurent",
                  "email": "sophia@example.com",
                  "phone": "+1 555 222 3333",
                  "notes": "First visit",
                  "idempotencyKey": "test-key-uniform-001"
                }
                """.formatted(nextTuesday);

        MvcResult bookingRes = mockMvc.perform(post("/api/public/appointments")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(bookingPayload))
                .andExpect(status().isCreated())
                .andReturn();

        String referenceCode = objectMapper.readTree(bookingRes.getResponse().getContentAsString())
                .get("referenceCode").asText();

        // Wrong email -> 403 with generic message
        mockMvc.perform(post("/api/public/appointments/" + referenceCode + "/cancel")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"contact\": \"wrong@example.com\"}"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.message").value("Unable to verify appointment reference and contact details."));

        // Unknown reference code -> same 403 and generic message (no enumeration)
        mockMvc.perform(post("/api/public/appointments/SF-000000/cancel")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"contact\": \"sophia@example.com\"}"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.message").value("Unable to verify appointment reference and contact details."));
    }

    @Test
    void adminLoginAndAppointmentWorkflow() throws Exception {
        LocalDate nextTuesday = LocalDate.now().with(TemporalAdjusters.next(DayOfWeek.TUESDAY));

        // 1. Customer books an appointment
        String bookingPayload = """
                {
                  "serviceId": 1,
                  "appointmentDate": "%s",
                  "startTime": "11:00",
                  "fullName": "Sophia Laurent",
                  "email": "sophia@example.com",
                  "phone": "+1 555 222 3333",
                  "notes": "First visit",
                  "idempotencyKey": "test-key-001"
                }
                """.formatted(nextTuesday);

        MvcResult bookingRes = mockMvc.perform(post("/api/public/appointments")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(bookingPayload))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("PENDING"))
                .andExpect(jsonPath("$.customerEmail").doesNotExist())
                .andExpect(jsonPath("$.customerPhone").doesNotExist())
                .andReturn();

        JsonNode created = objectMapper.readTree(bookingRes.getResponse().getContentAsString());
        String referenceCode = created.get("referenceCode").asText();

        // 2. Public reference lookup omits customer PII
        mockMvc.perform(get("/api/public/appointments/" + referenceCode))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.referenceCode").value(referenceCode))
                .andExpect(jsonPath("$.staffName").exists())
                .andExpect(jsonPath("$.customerEmail").doesNotExist());

        // 3. Admin logs in (sets HttpOnly cookie)
        String loginPayload = """
                {
                  "email": "admin@salonflow.com",
                  "password": "Admin123!"
                }
                """;
        MvcResult loginRes = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(loginPayload))
                .andExpect(status().isOk())
                .andExpect(cookie().exists("salonflow_token"))
                .andExpect(cookie().httpOnly("salonflow_token", true))
                .andReturn();

        Cookie authCookie = loginRes.getResponse().getCookie("salonflow_token");

        // 4. Admin fetches appointments and confirms
        MvcResult listRes = mockMvc.perform(get("/api/admin/appointments")
                        .cookie(authCookie))
                .andExpect(status().isOk())
                .andReturn();

        long appointmentId = objectMapper.readTree(listRes.getResponse().getContentAsString()).get(0).get("id").asLong();

        mockMvc.perform(patch("/api/admin/appointments/" + appointmentId + "/status")
                        .cookie(authCookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\": \"CONFIRMED\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CONFIRMED"));
    }

    @Test
    void rateLimiterBlocksExcessiveLoginAttempts() throws Exception {
        String badLogin = """
                {
                  "email": "admin@salonflow.com",
                  "password": "WrongPassword!"
                }
                """;

        for (int i = 0; i < 10; i++) {
            mockMvc.perform(post("/api/auth/login")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(badLogin))
                    .andExpect(status().isUnauthorized());
        }

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(badLogin))
                .andExpect(status().isTooManyRequests());
    }
}
