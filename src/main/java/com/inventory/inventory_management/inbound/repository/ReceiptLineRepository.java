package com.inventory.inventory_management.inbound.repository;

import com.inventory.inventory_management.inbound.entity.ReceiptLine;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ReceiptLineRepository extends JpaRepository<ReceiptLine, Long> {

    List<ReceiptLine> findByReceiptId(Long receiptId);
}
