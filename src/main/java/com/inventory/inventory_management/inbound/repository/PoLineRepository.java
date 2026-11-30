package com.inventory.inventory_management.inbound.repository;

import com.inventory.inventory_management.inbound.entity.PoLine;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PoLineRepository extends JpaRepository<PoLine, Long> {

    List<PoLine> findByPurchaseOrderId(Long purchaseOrderId);
}
