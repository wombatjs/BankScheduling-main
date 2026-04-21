package com.appointment.config;

import com.appointment.entity.AppointmentType;
import com.appointment.entity.Branch;
import com.appointment.entity.BranchBusinessHours;
import com.appointment.repository.AppointmentTypeRepository;
import com.appointment.repository.BranchBusinessHoursRepository;
import com.appointment.repository.BranchRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.time.DayOfWeek;
import java.time.LocalTime;
import java.util.Arrays;
import java.util.LinkedHashSet;

@Component
public class DataInitializer implements CommandLineRunner {
    private final BranchRepository branchRepository;
    private final AppointmentTypeRepository appointmentTypeRepository;
    private final BranchBusinessHoursRepository branchBusinessHoursRepository;

    public DataInitializer(BranchRepository branchRepository,
                           AppointmentTypeRepository appointmentTypeRepository,
                           BranchBusinessHoursRepository branchBusinessHoursRepository) {
        this.branchRepository = branchRepository;
        this.appointmentTypeRepository = appointmentTypeRepository;
        this.branchBusinessHoursRepository = branchBusinessHoursRepository;
    }

    @Override
    public void run(String... args) {
        AppointmentType everydayBanking = new AppointmentType();
        everydayBanking.setName("Everyday Banking");
        everydayBanking.setDuration(30);
        everydayBanking.setDescription("Open accounts, update account access, and review everyday banking needs.");

        AppointmentType creditCards = new AppointmentType();
        creditCards.setName("Credit Cards");
        creditCards.setDuration(30);
        creditCards.setDescription("Discuss card applications, rewards, and limit changes.");

        AppointmentType homeLoans = new AppointmentType();
        homeLoans.setName("Home Loans");
        homeLoans.setDuration(30);
        homeLoans.setDescription("Meet with a specialist for mortgage and home lending questions.");

        AppointmentType businessBanking = new AppointmentType();
        businessBanking.setDuration(30);
        businessBanking.setName("Business Banking");
        businessBanking.setDescription("Talk through business accounts, treasury tools, and merchant services.");

        AppointmentType financialPlanning = new AppointmentType();
        financialPlanning.setDuration(30);
        financialPlanning.setName("Financial Planning");
        financialPlanning.setDescription("Review savings goals, investments, and long-term planning options.");

        appointmentTypeRepository.saveAll(Arrays.asList(
                everydayBanking,
                creditCards,
                homeLoans,
                businessBanking,
                financialPlanning
        ));

        Branch plazaBranch = new Branch();
        plazaBranch.setName("Plaza Branch");
        plazaBranch.setAddress("123 Main St, Kansas City, MO");
        plazaBranch.setPhone("(816) 555-1200");
        plazaBranch.setSupportedTopics(new LinkedHashSet<>(Arrays.asList(
                everydayBanking,
                creditCards,
                financialPlanning
        )));

        Branch westportBranch = new Branch();
        westportBranch.setName("Westport Branch");
        westportBranch.setAddress("456 West Ave, Kansas City, MO");
        westportBranch.setPhone("(816) 555-1400");
        westportBranch.setSupportedTopics(new LinkedHashSet<>(Arrays.asList(
                everydayBanking,
                creditCards,
                businessBanking
        )));

        Branch libertyBranch = new Branch();
        libertyBranch.setName("Liberty Branch");
        libertyBranch.setAddress("789 Liberty Dr, Liberty, MO");
        libertyBranch.setPhone("(816) 555-1600");
        libertyBranch.setSupportedTopics(new LinkedHashSet<>(Arrays.asList(
                everydayBanking,
                homeLoans,
                financialPlanning
        )));

        Branch overlandParkBranch = new Branch();
        overlandParkBranch.setName("Overland Park Branch");
        overlandParkBranch.setAddress("980 College Blvd, Overland Park, KS");
        overlandParkBranch.setPhone("(913) 555-1800");
        overlandParkBranch.setSupportedTopics(new LinkedHashSet<>(Arrays.asList(
                creditCards,
                homeLoans,
                businessBanking
        )));

        branchRepository.saveAll(Arrays.asList(
                plazaBranch,
                westportBranch,
                libertyBranch,
                overlandParkBranch
        ));

        seedStandardHours(plazaBranch);
        seedStandardHours(westportBranch);
        seedStandardHours(libertyBranch);
        seedStandardHours(overlandParkBranch);
    }

    private void seedStandardHours(Branch branch) {
        for (DayOfWeek dayOfWeek : DayOfWeek.values()) {
            BranchBusinessHours businessHours = new BranchBusinessHours();
            businessHours.setBranch(branch);
            businessHours.setDayOfWeek(dayOfWeek);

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

            branchBusinessHoursRepository.save(businessHours);
        }
    }
}
