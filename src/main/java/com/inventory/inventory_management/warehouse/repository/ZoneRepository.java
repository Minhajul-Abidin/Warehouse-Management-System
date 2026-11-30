package com.inventory.inventory_management.warehouse.repository;

import com.inventory.inventory_management.warehouse.entity.Zone;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ZoneRepository extends JpaRepository<Zone, Long> {
}
