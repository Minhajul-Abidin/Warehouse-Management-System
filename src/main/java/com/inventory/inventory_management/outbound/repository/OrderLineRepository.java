package com.inventory.inventory_management.outbound.repository;

import com.inventory.inventory_management.outbound.entity.OrderLine;
import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface OrderLineRepository extends JpaRepository<OrderLine, Long> {

    List<OrderLine> findByOrderId(Long orderId);

    /** Lines of many orders at once, with their product (one query instead of one per order). */
    @Query("select l from OrderLine l join fetch l.product where l.order.id in :orderIds order by l.id")
    List<OrderLine> findWithProductByOrderIdIn(@Param("orderIds") Collection<Long> orderIds);
}
