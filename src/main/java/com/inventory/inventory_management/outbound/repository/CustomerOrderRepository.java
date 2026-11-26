package com.inventory.inventory_management.outbound.repository;

import com.inventory.inventory_management.outbound.entity.CustomerOrder;
import com.inventory.inventory_management.outbound.entity.OrderStatus;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CustomerOrderRepository extends JpaRepository<CustomerOrder, Long> {

    Optional<CustomerOrder> findByOrderNumber(String orderNumber);

    List<CustomerOrder> findByStatus(OrderStatus status);
}
