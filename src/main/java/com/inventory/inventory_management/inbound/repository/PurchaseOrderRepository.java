package com.inventory.inventory_management.inbound.repository;

import com.inventory.inventory_management.inbound.entity.PurchaseOrder;
import com.inventory.inventory_management.inbound.entity.PurchaseOrderStatus;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PurchaseOrderRepository extends JpaRepository<PurchaseOrder, Long> {

    Optional<PurchaseOrder> findByPoNumber(String poNumber);

    List<PurchaseOrder> findByStatus(PurchaseOrderStatus status);
}
