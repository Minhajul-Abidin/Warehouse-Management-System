package com.inventory.inventory_management.inbound.repository;

import com.inventory.inventory_management.inbound.entity.ReceiptLine;
import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ReceiptLineRepository extends JpaRepository<ReceiptLine, Long> {

    List<ReceiptLine> findByReceiptId(Long receiptId);

    /** Rows of [purchaseOrderId, productId, total accepted qty] for many purchase orders (one query). */
    @Query("select rl.receipt.purchaseOrder.id, rl.product.id, sum(rl.acceptedQty) from ReceiptLine rl "
            + "where rl.receipt.purchaseOrder.id in :poIds group by rl.receipt.purchaseOrder.id, rl.product.id")
    List<Object[]> sumAcceptedByPurchaseOrderIdIn(@Param("poIds") Collection<Long> poIds);
}
