package com.smartparking.repository;

import com.smartparking.model.ParkingSlot;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ParkingSlotRepository extends JpaRepository<ParkingSlot, Integer> {

    List<ParkingSlot> findByFloorAndOccupiedFalse(String floor);

    List<ParkingSlot> findByFloorAndOccupiedTrue(String floor);

    Optional<ParkingSlot> findByVehicleNumberIgnoreCaseAndOccupiedTrue(String vehicleNumber);

    long countByOccupiedTrue();

    long countByOccupiedFalse();

    List<ParkingSlot> findAllByOrderByIdAsc();
}
