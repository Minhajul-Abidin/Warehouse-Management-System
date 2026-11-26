package com.inventory.inventory_management.inventory.repository;

import com.inventory.inventory_management.inventory.entity.StockMovement;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface StockMovementRepository extends JpaRepository<StockMovement, Long> {

    List<StockMovement> findByProductIdOrderByCreatedAtDesc(Long productId);

    List<StockMovement> findByReferenceTypeAndReferenceId(String referenceType, Long referenceId);
}
