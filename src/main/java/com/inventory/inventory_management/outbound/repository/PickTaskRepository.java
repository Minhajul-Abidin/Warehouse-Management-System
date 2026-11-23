package com.inventory.inventory_management.outbound.repository;

import com.inventory.inventory_management.outbound.entity.PickTask;
import com.inventory.inventory_management.outbound.entity.PickTaskStatus;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PickTaskRepository extends JpaRepository<PickTask, Long> {

    Optional<PickTask> findByOrderId(Long orderId);

    List<PickTask> findByStatus(PickTaskStatus status);
}
