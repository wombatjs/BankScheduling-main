package com.appointment;

import com.appointment.dto.AppointmentDTO;
import com.appointment.dto.BranchBusinessHoursDTO;
import com.appointment.entity.AppointmentType;
import com.appointment.entity.Branch;
import com.appointment.repository.AppointmentTypeRepository;
import com.appointment.repository.BranchRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class AppointmentBookingIntegrationTest {
    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private AppointmentTypeRepository appointmentTypeRepository;

    @Autowired
    private BranchRepository branchRepository;

    @Test
    void branchesAreFilteredByTopic() throws Exception {
        AppointmentType homeLoans = findTopic("Home Loans");

        List<Branch> matchingBranches = branchRepository.findDistinctBySupportedTopics_IdOrderByNameAsc(homeLoans.getId());

        mockMvc.perform(get("/api/branches").param("topicId", homeLoans.getId().toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(matchingBranches.size())));
    }

    @Test
    void updatingBranchTopicsChangesAvailabilityForThatBranch() throws Exception {
        AppointmentType everydayBanking = findTopic("Everyday Banking");
        Branch branch = branchRepository.findDistinctBySupportedTopics_IdOrderByNameAsc(everydayBanking.getId()).get(0);

        mockMvc.perform(put("/api/branches/{id}/topics", branch.getId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("[]"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.supportedTopicIds", hasSize(0)));

        mockMvc.perform(get("/api/branches").param("topicId", everydayBanking.getId().toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].id", not(hasItem(branch.getId().intValue()))));
    }

    @Test
    void creatingAppointmentBlocksSlotAndRejectsDuplicateBooking() throws Exception {
        AppointmentType everydayBanking = findTopic("Everyday Banking");
        Branch branch = branchRepository.findDistinctBySupportedTopics_IdOrderByNameAsc(everydayBanking.getId()).get(0);
        LocalDate appointmentDate = LocalDate.now().plusDays(daysUntilMondayPlus(7));
        String slot = "09:00 AM";

        AppointmentDTO request = buildAppointmentRequest(everydayBanking.getId(), branch.getId(), appointmentDate, slot);

        mockMvc.perform(post("/api/appointments")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.email").value("alex@example.com"))
                .andExpect(jsonPath("$.status").value("CONFIRMED"));

        mockMvc.perform(get("/api/appointments/available-slots")
                        .param("branchId", branch.getId().toString())
                        .param("date", appointmentDate.toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", not(hasItem(slot))));

        mockMvc.perform(post("/api/appointments")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("This time slot is already booked for the selected branch."));
    }

    @Test
    void cancellingAppointmentMakesSlotAvailableAgain() throws Exception {
        AppointmentType creditCards = findTopic("Credit Cards");
        Branch branch = branchRepository.findDistinctBySupportedTopics_IdOrderByNameAsc(creditCards.getId()).get(0);
        LocalDate appointmentDate = LocalDate.now().plusDays(daysUntilMondayPlus(8));
        String slot = "10:30 AM";

        AppointmentDTO request = buildAppointmentRequest(creditCards.getId(), branch.getId(), appointmentDate, slot);

        String responseBody = mockMvc.perform(post("/api/appointments")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andReturn()
                .getResponse()
                .getContentAsString();

        AppointmentDTO createdAppointment = objectMapper.readValue(responseBody, AppointmentDTO.class);

        AppointmentDTO cancelRequest = new AppointmentDTO();
        cancelRequest.setStatus("CANCELLED");

        mockMvc.perform(put("/api/appointments/{id}", createdAppointment.getId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(cancelRequest)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CANCELLED"));

        mockMvc.perform(get("/api/appointments/available-slots")
                        .param("branchId", branch.getId().toString())
                        .param("date", appointmentDate.toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasItem(slot)));
    }

    @Test
    void validationRejectsMissingEmail() throws Exception {
        AppointmentType everydayBanking = findTopic("Everyday Banking");
        Branch branch = branchRepository.findDistinctBySupportedTopics_IdOrderByNameAsc(everydayBanking.getId()).get(0);

        AppointmentDTO request = buildAppointmentRequest(
                everydayBanking.getId(),
                branch.getId(),
                LocalDate.now().plusDays(daysUntilMondayPlus(9)),
                "11:00 AM"
        );
        request.setEmail("");

        mockMvc.perform(post("/api/appointments")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Email is required"));
    }

    @Test
    void saturdayUsesShorterBusinessHours() throws Exception {
        AppointmentType everydayBanking = findTopic("Everyday Banking");
        Branch branch = branchRepository.findDistinctBySupportedTopics_IdOrderByNameAsc(everydayBanking.getId()).get(0);
        LocalDate saturday = LocalDate.now().plusDays(daysUntilSaturdayPlus(7));

        mockMvc.perform(get("/api/appointments/available-slots")
                        .param("branchId", branch.getId().toString())
                        .param("date", saturday.toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasItem("09:00 AM")))
                .andExpect(jsonPath("$", hasItem("12:30 PM")))
                .andExpect(jsonPath("$", not(hasItem("01:00 PM"))));
    }

    @Test
    void updatingBranchHoursChangesAvailableSlots() throws Exception {
        AppointmentType homeLoans = findTopic("Home Loans");
        Branch branch = branchRepository.findDistinctBySupportedTopics_IdOrderByNameAsc(homeLoans.getId()).get(0);
        LocalDate saturday = LocalDate.now().plusDays(daysUntilSaturdayPlus(14));

        List<BranchBusinessHoursDTO> updatedHours = List.of(
                new BranchBusinessHoursDTO("MONDAY", false, "09:00", "17:00"),
                new BranchBusinessHoursDTO("TUESDAY", false, "09:00", "17:00"),
                new BranchBusinessHoursDTO("WEDNESDAY", false, "09:00", "17:00"),
                new BranchBusinessHoursDTO("THURSDAY", false, "09:00", "17:00"),
                new BranchBusinessHoursDTO("FRIDAY", false, "09:00", "17:00"),
                new BranchBusinessHoursDTO("SATURDAY", false, "10:00", "12:00"),
                new BranchBusinessHoursDTO("SUNDAY", true, null, null)
        );

        mockMvc.perform(put("/api/branches/{id}/hours", branch.getId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(updatedHours)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[5].openTime").value("10:00"))
                .andExpect(jsonPath("$[5].closeTime").value("12:00"));

        mockMvc.perform(get("/api/appointments/available-slots")
                        .param("branchId", branch.getId().toString())
                        .param("date", saturday.toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasItem("10:00 AM")))
                .andExpect(jsonPath("$", hasItem("11:30 AM")))
                .andExpect(jsonPath("$", not(hasItem("09:00 AM"))))
                .andExpect(jsonPath("$", not(hasItem("12:00 PM"))));
    }

    private AppointmentType findTopic(String name) {
        return appointmentTypeRepository.findAll().stream()
                .filter(topic -> topic.getName().equals(name))
                .findFirst()
                .orElseThrow(() -> new IllegalStateException("Topic not found in test seed data: " + name));
    }

    private AppointmentDTO buildAppointmentRequest(Long typeId, Long branchId, LocalDate date, String time) {
        AppointmentDTO request = new AppointmentDTO();
        request.setTypeId(typeId);
        request.setBranchId(branchId);
        request.setDate(date);
        request.setTime(time);
        request.setCustomerName("Alex Carter");
        request.setEmail("alex@example.com");
        request.setNotes("Please review account options.");
        return request;
    }

    private long daysUntilMondayPlus(long extraDays) {
        int currentValue = LocalDate.now().getDayOfWeek().getValue();
        int mondayValue = 1;
        int delta = (mondayValue - currentValue + 7) % 7;
        return delta + extraDays;
    }

    private long daysUntilSaturdayPlus(long extraDays) {
        int currentValue = LocalDate.now().getDayOfWeek().getValue();
        int saturdayValue = 6;
        int delta = (saturdayValue - currentValue + 7) % 7;
        return delta + extraDays;
    }
}
