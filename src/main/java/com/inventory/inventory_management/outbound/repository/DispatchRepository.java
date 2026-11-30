package com.inventory.inventory_management.outbound.repository;

import com.inventory.inventory_management.outbound.entity.Dispatch;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DispatchRepository extends JpaRepository<Dispatch, Long> {

    Optional<Dispatch> findByOrderId(Long orderId);
}
