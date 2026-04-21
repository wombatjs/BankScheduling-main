package com.appointment.repository;

import com.appointment.entity.Appointment;
import com.appointment.entity.Appointment.AppointmentStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;

@Repository
public interface AppointmentRepository extends JpaRepository<Appointment, Long> {
    List<Appointment> findAllByBranch_IdAndDateAndStatusInOrderByTimeAsc(Long branchId,
                                                                         LocalDate date,
                                                                         Collection<AppointmentStatus> statuses);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            select a
            from Appointment a
            where a.branch.id = :branchId
              and a.date = :date
              and a.time = :time
              and a.status in :statuses
              and (:excludedAppointmentId is null or a.id <> :excludedAppointmentId)
            """)
    List<Appointment> findConflictingAppointmentsForUpdate(@Param("branchId") Long branchId,
                                                           @Param("date") LocalDate date,
                                                           @Param("time") String time,
                                                           @Param("statuses") Collection<AppointmentStatus> statuses,
                                                           @Param("excludedAppointmentId") Long excludedAppointmentId);
}
