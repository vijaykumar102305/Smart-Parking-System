package com.smartparking.service;

import com.smartparking.dto.ParkResponse;
import com.smartparking.dto.UnparkResponse;
import com.smartparking.model.ParkingSlot;
import com.smartparking.repository.ParkingSlotRepository;
import jakarta.annotation.PostConstruct;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.*;

@Service
public class ParkingService {

    private final ParkingSlotRepository slotRepository;
    private final double hourlyRate = 50.0; // e.g. ₹50 per hour

    public ParkingService(ParkingSlotRepository slotRepository) {
        this.slotRepository = slotRepository;
    }

    @PostConstruct
    public void init() {
        // Only seed slots if the table is empty (first run)
        if (slotRepository.count() == 0) {
            String[] floors = {"G", "F1", "F2", "F3", "F4", "B1", "B2"};
            int slotsPerFloor = 100;

            List<ParkingSlot> allSlots = new ArrayList<>();
            for (String floor : floors) {
                for (int i = 1; i <= slotsPerFloor; i++) {
                    allSlots.add(new ParkingSlot(floor));
                }
            }
            slotRepository.saveAll(allSlots);
            // Total slots = 700
        }
    }

    public List<ParkingSlot> getAllSlots() {
        return slotRepository.findAllByOrderByIdAsc();
    }

    /**
     * Park a vehicle in a specific slot chosen by admin.
     * If requestedSlotId is null → falls back to first free slot.
     */
    @Transactional
    public ParkResponse parkVehicle(String vehicleNumber, Integer requestedSlotId) {

        // Check if vehicle already parked
        Optional<ParkingSlot> existing = slotRepository
                .findByVehicleNumberIgnoreCaseAndOccupiedTrue(vehicleNumber);

        if (existing.isPresent()) {
            ParkingSlot slot = existing.get();
            return new ParkResponse(
                    slot.getId(),
                    slot.getVehicleNumber(),
                    slot.getEntryTime(),
                    "Vehicle is already parked in slot " + slot.getId());
        }

        ParkingSlot targetSlot;

        if (requestedSlotId != null) {
            // Admin chose a particular slot
            Optional<ParkingSlot> slotOpt = slotRepository.findById(requestedSlotId);
            if (slotOpt.isEmpty()) {
                return new ParkResponse(
                        -1,
                        vehicleNumber,
                        null,
                        "Invalid slot selected.");
            }
            targetSlot = slotOpt.get();
            if (targetSlot.isOccupied()) {
                return new ParkResponse(
                        -1,
                        vehicleNumber,
                        null,
                        "Selected slot is already occupied.");
            }
        } else {
            // Fallback: first free slot (any floor)
            List<ParkingSlot> allSlots = slotRepository.findAllByOrderByIdAsc();
            Optional<ParkingSlot> freeSlotOpt = allSlots.stream()
                    .filter(slot -> !slot.isOccupied())
                    .findFirst();

            if (freeSlotOpt.isEmpty()) {
                return new ParkResponse(
                        -1,
                        vehicleNumber,
                        null,
                        "No free slots available!");
            }
            targetSlot = freeSlotOpt.get();
        }

        targetSlot.setOccupied(true);
        targetSlot.setVehicleNumber(vehicleNumber);
        targetSlot.setEntryTime(LocalDateTime.now());
        slotRepository.save(targetSlot);

        return new ParkResponse(
                targetSlot.getId(),
                targetSlot.getVehicleNumber(),
                targetSlot.getEntryTime(),
                "Vehicle parked successfully.");
    }

    @Transactional
    public UnparkResponse unparkVehicle(int slotId) {
        Optional<ParkingSlot> slotOpt = slotRepository.findById(slotId);
        if (slotOpt.isEmpty()) {
            return new UnparkResponse(
                    slotId, null, null, null,
                    0, 0, 0.0,
                    "Invalid slot ID.");
        }

        ParkingSlot slot = slotOpt.get();

        if (!slot.isOccupied()) {
            return new UnparkResponse(
                    slotId, null, null, null,
                    0, 0, 0.0,
                    "Slot is already empty.");
        }

        LocalDateTime entryTime = slot.getEntryTime();
        LocalDateTime exitTime = LocalDateTime.now();

        long totalMinutes = Duration.between(entryTime, exitTime).toMinutes();
        if (totalMinutes <= 0)
            totalMinutes = 1;

        long billableHours = (long) Math.ceil(totalMinutes / 60.0);
        if (billableHours == 0)
            billableHours = 1;

        double amount = billableHours * hourlyRate;

        String vehicleNumber = slot.getVehicleNumber();

        // Free the slot
        slot.setOccupied(false);
        slot.setVehicleNumber(null);
        slot.setEntryTime(null);
        slotRepository.save(slot);

        return new UnparkResponse(
                slotId,
                vehicleNumber,
                entryTime,
                exitTime,
                totalMinutes,
                billableHours,
                amount,
                "Vehicle unparked successfully.");
    }

    public Map<String, Long> getSummary() {
        long total = slotRepository.count();
        long occupied = slotRepository.countByOccupiedTrue();
        long free = total - occupied;

        Map<String, Long> summary = new LinkedHashMap<>();
        summary.put("totalSlots", total);
        summary.put("occupiedSlots", occupied);
        summary.put("freeSlots", free);
        return summary;
    }
}
