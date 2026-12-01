package com.inventory.inventory_management.inbound.repository;

import com.inventory.inventory_management.inbound.entity.PoLine;
import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PoLineRepository extends JpaRepository<PoLine, Long> {

    List<PoLine> findByPurchaseOrderId(Long purchaseOrderId);

    /** Lines of many purchase orders at once, with their product (one query). */
    @Query("select pl from PoLine pl join fetch pl.product where pl.purchaseOrder.id in :poIds order by pl.id")
    List<PoLine> findWithProductByPurchaseOrderIdIn(@Param("poIds") Collection<Long> poIds);
}
