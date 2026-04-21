package com.appointment.controller;

import com.appointment.dto.BranchBusinessHoursDTO;
import com.appointment.dto.BranchDTO;
import com.appointment.service.BranchService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/branches")
@CrossOrigin(origins = "*")
public class BranchController {
    private final BranchService branchService;

    public BranchController(BranchService branchService) {
        this.branchService = branchService;
    }

    @GetMapping
    public ResponseEntity<List<BranchDTO>> getAllBranches(@RequestParam(required = false) Long topicId) {
        return ResponseEntity.ok(branchService.getAllBranches(topicId));
    }

    @GetMapping("/{id}")
    public ResponseEntity<BranchDTO> getBranchById(@PathVariable Long id) {
        return ResponseEntity.ok(branchService.getBranchById(id));
    }

    @GetMapping("/{id}/hours")
    public ResponseEntity<List<BranchBusinessHoursDTO>> getBranchHours(@PathVariable Long id) {
        return ResponseEntity.ok(branchService.getBranchHours(id));
    }

    @PostMapping
    public ResponseEntity<BranchDTO> createBranch(@RequestBody BranchDTO branchDTO) {
        return ResponseEntity.status(HttpStatus.CREATED).body(branchService.createBranch(branchDTO));
    }

    @PutMapping("/{id}/hours")
    public ResponseEntity<List<BranchBusinessHoursDTO>> updateBranchHours(@PathVariable Long id,
                                                                          @RequestBody List<BranchBusinessHoursDTO> branchHours) {
        return ResponseEntity.ok(branchService.updateBranchHours(id, branchHours));
    }

    @PutMapping("/{id}/topics")
    public ResponseEntity<BranchDTO> updateBranchTopics(@PathVariable Long id,
                                                        @RequestBody List<Long> supportedTopicIds) {
        return ResponseEntity.ok(branchService.updateBranchTopics(id, supportedTopicIds));
    }
}
