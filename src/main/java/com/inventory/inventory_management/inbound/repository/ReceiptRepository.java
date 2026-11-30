package com.inventory.inventory_management.inbound.repository;

import com.inventory.inventory_management.inbound.entity.Receipt;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ReceiptRepository extends JpaRepository<Receipt, Long> {

    List<Receipt> findByPurchaseOrderId(Long purchaseOrderId);
}
