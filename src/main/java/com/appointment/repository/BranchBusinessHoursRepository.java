package com.appointment.repository;

import com.appointment.entity.BranchBusinessHours;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface BranchBusinessHoursRepository extends JpaRepository<BranchBusinessHours, Long> {
    List<BranchBusinessHours> findAllByBranch_Id(Long branchId);
}
