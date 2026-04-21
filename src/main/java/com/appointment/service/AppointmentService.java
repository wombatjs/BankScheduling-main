package com.appointment.service;

import com.appointment.dto.AppointmentDTO;
import com.appointment.entity.Appointment;
import com.appointment.entity.Appointment.AppointmentStatus;
import com.appointment.entity.AppointmentType;
import com.appointment.entity.Branch;
import com.appointment.entity.BranchBusinessHours;
import com.appointment.exception.BookingConflictException;
import com.appointment.exception.ResourceNotFoundException;
import com.appointment.repository.AppointmentRepository;
import com.appointment.repository.AppointmentTypeRepository;
import com.appointment.repository.BranchBusinessHoursRepository;
import com.appointment.repository.BranchRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@Transactional
public class AppointmentService {
    private static final List<AppointmentStatus> BLOCKING_STATUSES = List.of(AppointmentStatus.CONFIRMED);
    private static final int SLOT_MINUTES = 30;
    private static final DateTimeFormatter SLOT_FORMATTER = DateTimeFormatter.ofPattern("hh:mm a", Locale.US);

    private final AppointmentRepository appointmentRepository;
    private final AppointmentTypeRepository appointmentTypeRepository;
    private final BranchRepository branchRepository;
    private final BranchBusinessHoursRepository branchBusinessHoursRepository;

    public AppointmentService(AppointmentRepository appointmentRepository,
                              AppointmentTypeRepository appointmentTypeRepository,
                              BranchRepository branchRepository,
                              BranchBusinessHoursRepository branchBusinessHoursRepository) {
        this.appointmentRepository = appointmentRepository;
        this.appointmentTypeRepository = appointmentTypeRepository;
        this.branchRepository = branchRepository;
        this.branchBusinessHoursRepository = branchBusinessHoursRepository;
    }

    public List<AppointmentDTO> getAllAppointments() {
        return appointmentRepository.findAll().stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    public AppointmentDTO getAppointmentById(Long id) {
        return appointmentRepository.findById(id)
                .map(this::convertToDTO)
                .orElseThrow(() -> new ResourceNotFoundException("Appointment not found"));
    }

    public List<String> getAvailableTimeSlots(Long branchId, LocalDate date) {
        Branch branch = getBranch(branchId);
        if (date == null) {
            throw new IllegalArgumentException("Appointment date is required");
        }

        Set<String> bookedTimes = appointmentRepository
                .findAllByBranch_IdAndDateAndStatusInOrderByTimeAsc(branch.getId(), date, BLOCKING_STATUSES)
                .stream()
                .map(Appointment::getTime)
                .collect(Collectors.toSet());

        return buildDailySlots(branch.getId(), date).stream()
                .filter(slot -> !bookedTimes.contains(slot))
                .collect(Collectors.toList());
    }

    @Transactional(isolation = Isolation.SERIALIZABLE)
    public AppointmentDTO createAppointment(AppointmentDTO appointmentDTO) {
        AppointmentType type = getAppointmentType(appointmentDTO.getTypeId());
        Branch branch = getBranch(appointmentDTO.getBranchId());
        ensureBranchSupportsType(branch, type.getId());
        ensureTimeSlotAvailable(branch.getId(), appointmentDTO.getDate(), appointmentDTO.getTime(), null);

        Appointment appointment = new Appointment();
        appointment.setType(type);
        appointment.setBranch(branch);
        appointment.setDate(appointmentDTO.getDate());
        appointment.setTime(appointmentDTO.getTime());
        appointment.setStatus(AppointmentStatus.CONFIRMED);
        appointment.setCustomerName(appointmentDTO.getCustomerName().trim());
        appointment.setEmail(appointmentDTO.getEmail().trim());
        appointment.setNotes(normalizeNotes(appointmentDTO.getNotes()));

        Appointment savedAppointment = appointmentRepository.save(appointment);
        return convertToDTO(savedAppointment);
    }

    @Transactional(isolation = Isolation.SERIALIZABLE)
    public AppointmentDTO updateAppointment(Long id, AppointmentDTO appointmentDTO) {
        Appointment appointment = appointmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Appointment not found"));

        AppointmentType type = appointment.getType();
        if (appointmentDTO.getTypeId() != null) {
            type = getAppointmentType(appointmentDTO.getTypeId());
        }

        Branch branch = appointment.getBranch();
        if (appointmentDTO.getBranchId() != null) {
            branch = getBranch(appointmentDTO.getBranchId());
        }

        ensureBranchSupportsType(branch, type.getId());

        LocalDate date = appointmentDTO.getDate() != null ? appointmentDTO.getDate() : appointment.getDate();
        String time = appointmentDTO.getTime() != null ? appointmentDTO.getTime() : appointment.getTime();
        AppointmentStatus status = appointmentDTO.getStatus() != null
                ? parseStatus(appointmentDTO.getStatus())
                : appointment.getStatus();

        if (status != AppointmentStatus.CANCELLED) {
            ensureTimeSlotAvailable(branch.getId(), date, time, appointment.getId());
        }

        appointment.setType(type);
        appointment.setBranch(branch);

        if (appointmentDTO.getDate() != null) {
            appointment.setDate(appointmentDTO.getDate());
        }

        if (appointmentDTO.getTime() != null) {
            appointment.setTime(appointmentDTO.getTime());
        }

        if (appointmentDTO.getStatus() != null) {
            appointment.setStatus(status);
        }

        if (appointmentDTO.getCustomerName() != null && !appointmentDTO.getCustomerName().isBlank()) {
            appointment.setCustomerName(appointmentDTO.getCustomerName().trim());
        }

        if (appointmentDTO.getEmail() != null && !appointmentDTO.getEmail().isBlank()) {
            appointment.setEmail(appointmentDTO.getEmail().trim());
        }

        if (appointmentDTO.getNotes() != null) {
            appointment.setNotes(normalizeNotes(appointmentDTO.getNotes()));
        }

        Appointment updatedAppointment = appointmentRepository.save(appointment);
        return convertToDTO(updatedAppointment);
    }

    public void deleteAppointment(Long id) {
        appointmentRepository.deleteById(id);
    }

    private List<String> buildDailySlots(Long branchId, LocalDate date) {
        Optional<BranchBusinessHours> maybeHours = branchBusinessHoursRepository.findAllByBranch_Id(branchId).stream()
                .filter(hours -> hours.getDayOfWeek() == date.getDayOfWeek())
                .findFirst();

        if (maybeHours.isEmpty() || maybeHours.get().isClosed()) {
            return List.of();
        }

        BranchBusinessHours businessHours = maybeHours.get();
        List<String> slots = new java.util.ArrayList<>();

        for (LocalTime time = businessHours.getOpenTime();
             !time.plusMinutes(SLOT_MINUTES).isAfter(businessHours.getCloseTime());
             time = time.plusMinutes(SLOT_MINUTES)) {
            slots.add(time.format(SLOT_FORMATTER));
        }

        return slots;
    }

    private AppointmentDTO convertToDTO(Appointment appointment) {
        AppointmentDTO dto = new AppointmentDTO();
        dto.setId(appointment.getId());
        dto.setTypeId(appointment.getType().getId());
        dto.setBranchId(appointment.getBranch().getId());
        dto.setType(appointment.getType().getName());
        dto.setBranch(appointment.getBranch().getName());
        dto.setDate(appointment.getDate());
        dto.setTime(appointment.getTime());
        dto.setStatus(appointment.getStatus().toString());
        dto.setCustomerName(appointment.getCustomerName());
        dto.setEmail(appointment.getEmail());
        dto.setNotes(appointment.getNotes());
        return dto;
    }

    private AppointmentType getAppointmentType(Long typeId) {
        return appointmentTypeRepository.findById(typeId)
                .orElseThrow(() -> new ResourceNotFoundException("Appointment topic not found"));
    }

    private Branch getBranch(Long branchId) {
        return branchRepository.findById(branchId)
                .orElseThrow(() -> new ResourceNotFoundException("Branch not found"));
    }

    private AppointmentStatus parseStatus(String status) {
        try {
            return AppointmentStatus.valueOf(status.toUpperCase(Locale.US));
        } catch (IllegalArgumentException ex) {
            throw new IllegalArgumentException("Invalid appointment status: " + status);
        }
    }

    private void ensureBranchSupportsType(Branch branch, Long typeId) {
        boolean supported = branch.getSupportedTopics().stream()
                .anyMatch(topic -> topic.getId().equals(typeId));

        if (!supported) {
            throw new IllegalArgumentException("The selected branch does not support this appointment topic.");
        }
    }

    private void ensureTimeSlotAvailable(Long branchId, LocalDate date, String time, Long excludedAppointmentId) {
        if (date == null || time == null || time.isBlank()) {
            throw new IllegalArgumentException("Branch, date, and time are required to book an appointment");
        }

        if (!buildDailySlots(branchId, date).contains(time)) {
            throw new IllegalArgumentException("Appointment time must be one of the available slots for that branch.");
        }

        boolean slotTaken = !appointmentRepository.findConflictingAppointmentsForUpdate(
                branchId,
                date,
                time,
                BLOCKING_STATUSES,
                excludedAppointmentId
        ).isEmpty();

        if (slotTaken) {
            throw new BookingConflictException("This time slot is already booked for the selected branch.");
        }
    }

    private String normalizeNotes(String notes) {
        if (notes == null) {
            return null;
        }

        String trimmedNotes = notes.trim();
        return trimmedNotes.isEmpty() ? null : trimmedNotes;
    }
}
