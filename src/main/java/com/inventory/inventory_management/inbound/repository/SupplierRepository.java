package com.inventory.inventory_management.inbound.repository;

import com.inventory.inventory_management.inbound.entity.Supplier;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SupplierRepository extends JpaRepository<Supplier, Long> {
}
