package com.appointment.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class AppointmentDTO {
    private Long id;

    @NotNull(message = "Appointment topic is required")
    private Long typeId;

    @NotNull(message = "Branch is required")
    private Long branchId;

    private String type;
    private String branch;

    @NotNull(message = "Appointment date is required")
    private LocalDate date;

    @NotBlank(message = "Appointment time is required")
    private String time;

    private String status;

    @NotBlank(message = "Customer name is required")
    private String customerName;

    @Email(message = "A valid email is required")
    @NotBlank(message = "Email is required")
    private String email;

    private String notes;
}
