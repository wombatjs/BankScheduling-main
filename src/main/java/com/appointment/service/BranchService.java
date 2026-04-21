package com.appointment.service;

import com.appointment.dto.BranchBusinessHoursDTO;
import com.appointment.dto.BranchDTO;
import com.appointment.entity.AppointmentType;
import com.appointment.entity.Branch;
import com.appointment.entity.BranchBusinessHours;
import com.appointment.exception.ResourceNotFoundException;
import com.appointment.repository.AppointmentTypeRepository;
import com.appointment.repository.BranchBusinessHoursRepository;
import com.appointment.repository.BranchRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.DayOfWeek;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.EnumMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@Transactional
public class BranchService {
    private static final List<DayOfWeek> ORDERED_DAYS = List.of(
            DayOfWeek.MONDAY,
            DayOfWeek.TUESDAY,
            DayOfWeek.WEDNESDAY,
            DayOfWeek.THURSDAY,
            DayOfWeek.FRIDAY,
            DayOfWeek.SATURDAY,
            DayOfWeek.SUNDAY
    );
    private static final DateTimeFormatter TIME_FORMATTER = DateTimeFormatter.ofPattern("HH:mm");

    private final BranchRepository branchRepository;
    private final BranchBusinessHoursRepository branchBusinessHoursRepository;
    private final AppointmentTypeRepository appointmentTypeRepository;

    public BranchService(BranchRepository branchRepository,
                         BranchBusinessHoursRepository branchBusinessHoursRepository,
                         AppointmentTypeRepository appointmentTypeRepository) {
        this.branchRepository = branchRepository;
        this.branchBusinessHoursRepository = branchBusinessHoursRepository;
        this.appointmentTypeRepository = appointmentTypeRepository;
    }

    public List<BranchDTO> getAllBranches(Long topicId) {
        List<Branch> branches = topicId == null
                ? branchRepository.findAll()
                : branchRepository.findDistinctBySupportedTopics_IdOrderByNameAsc(topicId);

        return branches.stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    public BranchDTO getBranchById(Long id) {
        return getBranch(id)
                .map(this::convertToDTO)
                .orElseThrow(() -> new ResourceNotFoundException("Branch not found"));
    }

    public List<BranchBusinessHoursDTO> getBranchHours(Long branchId) {
        Branch branch = getBranch(branchId)
                .orElseThrow(() -> new ResourceNotFoundException("Branch not found"));

        return ensureWeeklyHours(branch).stream()
                .map(this::convertToBusinessHoursDTO)
                .collect(Collectors.toList());
    }

    public BranchDTO createBranch(BranchDTO branchDTO) {
        Branch branch = new Branch();
        branch.setName(branchDTO.getName());
        branch.setAddress(branchDTO.getAddress());
        branch.setPhone(branchDTO.getPhone());
        branch.setSupportedTopics(resolveSupportedTopics(branchDTO.getSupportedTopicIds()));
        Branch savedBranch = branchRepository.save(branch);

        ensureWeeklyHours(savedBranch);
        return convertToDTO(savedBranch);
    }

    public List<BranchBusinessHoursDTO> updateBranchHours(Long branchId, List<BranchBusinessHoursDTO> branchHours) {
        Branch branch = getBranch(branchId)
                .orElseThrow(() -> new ResourceNotFoundException("Branch not found"));

        if (branchHours == null || branchHours.size() != ORDERED_DAYS.size()) {
            throw new IllegalArgumentException("All seven days of branch hours must be provided.");
        }

        Map<DayOfWeek, BranchBusinessHoursDTO> requestedHours = new EnumMap<>(DayOfWeek.class);
        for (BranchBusinessHoursDTO dto : branchHours) {
            DayOfWeek dayOfWeek = parseDayOfWeek(dto.getDayOfWeek());
            if (requestedHours.put(dayOfWeek, dto) != null) {
                throw new IllegalArgumentException("Duplicate branch hours were provided for " + dayOfWeek + ".");
            }
        }

        for (DayOfWeek dayOfWeek : ORDERED_DAYS) {
            if (!requestedHours.containsKey(dayOfWeek)) {
                throw new IllegalArgumentException("Missing branch hours for " + dayOfWeek + ".");
            }
        }

        Map<DayOfWeek, BranchBusinessHours> existingHours = ensureWeeklyHours(branch).stream()
                .collect(Collectors.toMap(BranchBusinessHours::getDayOfWeek, hours -> hours));

        for (DayOfWeek dayOfWeek : ORDERED_DAYS) {
            BranchBusinessHoursDTO dto = requestedHours.get(dayOfWeek);
            BranchBusinessHours businessHours = existingHours.get(dayOfWeek);
            businessHours.setClosed(dto.isClosed());

            if (dto.isClosed()) {
                businessHours.setOpenTime(null);
                businessHours.setCloseTime(null);
                continue;
            }

            LocalTime openTime = parseTime(dto.getOpenTime(), "Open time is required for " + dayOfWeek + ".");
            LocalTime closeTime = parseTime(dto.getCloseTime(), "Close time is required for " + dayOfWeek + ".");

            if (!closeTime.isAfter(openTime)) {
                throw new IllegalArgumentException("Close time must be after open time for " + dayOfWeek + ".");
            }

            businessHours.setOpenTime(openTime);
            businessHours.setCloseTime(closeTime);
        }

        return branchBusinessHoursRepository.saveAll(new ArrayList<>(existingHours.values())).stream()
                .sorted((left, right) -> Integer.compare(left.getDayOfWeek().getValue(), right.getDayOfWeek().getValue()))
                .map(this::convertToBusinessHoursDTO)
                .collect(Collectors.toList());
    }

    public BranchDTO updateBranchTopics(Long branchId, List<Long> supportedTopicIds) {
        Branch branch = getBranch(branchId)
                .orElseThrow(() -> new ResourceNotFoundException("Branch not found"));

        branch.setSupportedTopics(resolveSupportedTopics(supportedTopicIds));
        return convertToDTO(branchRepository.save(branch));
    }

    private List<BranchBusinessHours> ensureWeeklyHours(Branch branch) {
        List<BranchBusinessHours> existingHours = branchBusinessHoursRepository.findAllByBranch_Id(branch.getId());
        Map<DayOfWeek, BranchBusinessHours> hoursByDay = existingHours.stream()
                .collect(Collectors.toMap(BranchBusinessHours::getDayOfWeek, hours -> hours));

        boolean missingDays = false;
        for (DayOfWeek dayOfWeek : ORDERED_DAYS) {
            if (!hoursByDay.containsKey(dayOfWeek)) {
                BranchBusinessHours businessHours = new BranchBusinessHours();
                businessHours.setBranch(branch);
                businessHours.setDayOfWeek(dayOfWeek);
                applyDefaultHours(businessHours, dayOfWeek);
                existingHours.add(businessHours);
                missingDays = true;
            }
        }

        if (missingDays) {
            existingHours = branchBusinessHoursRepository.saveAll(existingHours);
        }

        return existingHours.stream()
                .sorted((left, right) -> Integer.compare(left.getDayOfWeek().getValue(), right.getDayOfWeek().getValue()))
                .collect(Collectors.toList());
    }

    private void applyDefaultHours(BranchBusinessHours businessHours, DayOfWeek dayOfWeek) {
        switch (dayOfWeek) {
            case SATURDAY -> {
                businessHours.setClosed(false);
                businessHours.setOpenTime(LocalTime.of(9, 0));
                businessHours.setCloseTime(LocalTime.of(13, 0));
            }
            case SUNDAY -> {
                businessHours.setClosed(true);
                businessHours.setOpenTime(null);
                businessHours.setCloseTime(null);
            }
            default -> {
                businessHours.setClosed(false);
                businessHours.setOpenTime(LocalTime.of(9, 0));
                businessHours.setCloseTime(LocalTime.of(17, 0));
            }
        }
    }

    private java.util.Optional<Branch> getBranch(Long branchId) {
        return branchRepository.findById(branchId);
    }

    private BranchDTO convertToDTO(Branch branch) {
        return new BranchDTO(
                branch.getId(),
                branch.getName(),
                branch.getAddress(),
                branch.getPhone(),
                branch.getSupportedTopics().stream()
                        .map(AppointmentType::getId)
                        .sorted()
                        .collect(Collectors.toList())
        );
    }

    private BranchBusinessHoursDTO convertToBusinessHoursDTO(BranchBusinessHours businessHours) {
        return new BranchBusinessHoursDTO(
                businessHours.getDayOfWeek().name(),
                businessHours.isClosed(),
                businessHours.getOpenTime() == null ? null : businessHours.getOpenTime().format(TIME_FORMATTER),
                businessHours.getCloseTime() == null ? null : businessHours.getCloseTime().format(TIME_FORMATTER)
        );
    }

    private DayOfWeek parseDayOfWeek(String dayOfWeek) {
        try {
            return DayOfWeek.valueOf(dayOfWeek.toUpperCase(Locale.US));
        } catch (IllegalArgumentException | NullPointerException ex) {
            throw new IllegalArgumentException("Invalid day of week: " + dayOfWeek);
        }
    }

    private LocalTime parseTime(String value, String missingMessage) {
        if (value == null || value.isBlank()) {
            throw new IllegalArgumentException(missingMessage);
        }

        try {
            return LocalTime.parse(value, TIME_FORMATTER);
        } catch (DateTimeParseException ex) {
            throw new IllegalArgumentException("Invalid time value: " + value);
        }
    }

    private java.util.Set<AppointmentType> resolveSupportedTopics(List<Long> supportedTopicIds) {
        if (supportedTopicIds == null || supportedTopicIds.isEmpty()) {
            return new java.util.LinkedHashSet<>();
        }

        List<AppointmentType> appointmentTypes = appointmentTypeRepository.findAllById(supportedTopicIds);
        if (appointmentTypes.size() != supportedTopicIds.size()) {
            throw new IllegalArgumentException("One or more appointment topics could not be found.");
        }

        return new java.util.LinkedHashSet<>(appointmentTypes);
    }
}
