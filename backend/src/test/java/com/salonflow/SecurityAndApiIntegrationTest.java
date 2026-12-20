package com.salonflow;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.temporal.TemporalAdjusters;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class SecurityAndApiIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void publicEndpointsWorkAndAdminEndpointsRequireAuth() throws Exception {
        mockMvc.perform(get("/api/public/services"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].name").exists());

        mockMvc.perform(get("/api/admin/overview"))
                .andExpect(status().isUnauthorized());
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

        // 2b. Public cancellation rejects wrong contact and succeeds with matching email
        mockMvc.perform(post("/api/public/appointments/" + referenceCode + "/cancel")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"contact\": \"wrong@example.com\"}"))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/public/appointments/" + referenceCode + "/cancel")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"contact\": \"sophia@example.com\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CANCELLED"));

        // 3. Admin logs in (sets HttpOnly cookie)
        String loginPayload = """
                {
                  "email": "admin@salonflow.com",
                  "password": "TestOnlyAdminPassword123!"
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
}
