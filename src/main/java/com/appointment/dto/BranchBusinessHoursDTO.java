package com.appointment.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class BranchBusinessHoursDTO {
    private String dayOfWeek;
    private boolean closed;
    private String openTime;
    private String closeTime;
}
