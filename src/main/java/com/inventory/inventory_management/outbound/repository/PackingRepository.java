package com.inventory.inventory_management.outbound.repository;

import com.inventory.inventory_management.outbound.entity.Packing;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PackingRepository extends JpaRepository<Packing, Long> {

    Optional<Packing> findByOrderId(Long orderId);
}
