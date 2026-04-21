package com.appointment.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.DayOfWeek;
import java.time.LocalTime;

@Entity
@Table(
        name = "branch_business_hours",
        uniqueConstraints = @UniqueConstraint(columnNames = {"branch_id", "day_of_week"})
)
@Data
@NoArgsConstructor
@AllArgsConstructor
public class BranchBusinessHours {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "branch_id")
    private Branch branch;

    @Enumerated(EnumType.STRING)
    @Column(name = "day_of_week", nullable = false)
    private DayOfWeek dayOfWeek;

    @Column(nullable = false)
    private boolean closed;

    private LocalTime openTime;

    private LocalTime closeTime;
}
