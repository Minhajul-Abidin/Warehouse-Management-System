package com.inventory.inventory_management.warehouse.repository;

import com.inventory.inventory_management.warehouse.entity.Bin;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface BinRepository extends JpaRepository<Bin, Long> {

    Optional<Bin> findByCode(String code);

    List<Bin> findByZoneId(Long zoneId);
}
