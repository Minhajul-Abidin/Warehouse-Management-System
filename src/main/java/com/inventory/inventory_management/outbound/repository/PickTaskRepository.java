package com.inventory.inventory_management.outbound.repository;

import com.inventory.inventory_management.outbound.entity.PickTask;
import com.inventory.inventory_management.outbound.entity.PickTaskStatus;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PickTaskRepository extends JpaRepository<PickTask, Long> {

    Optional<PickTask> findByOrderId(Long orderId);

    List<PickTask> findByStatus(PickTaskStatus status);

    List<PickTask> findByOrderIdIn(Collection<Long> orderIds);

    /** All pick tasks with their order loaded in the same query. */
    @Query("select t from PickTask t join fetch t.order order by t.id")
    List<PickTask> findAllWithOrder();

    @Query("select t from PickTask t join fetch t.order where t.status = :status order by t.id")
    List<PickTask> findWithOrderByStatus(@Param("status") PickTaskStatus status);
}
