package com.inventory.inventory_management.outbound.repository;

import com.inventory.inventory_management.outbound.entity.PickLine;
import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PickLineRepository extends JpaRepository<PickLine, Long> {

    List<PickLine> findByPickTaskId(Long pickTaskId);

    /** Pick lines of many tasks at once, with order line, product and bin (one query). */
    @Query("select pl from PickLine pl join fetch pl.orderLine ol join fetch ol.product join fetch pl.bin "
            + "where pl.pickTask.id in :taskIds order by pl.id")
    List<PickLine> findWithDetailsByPickTaskIdIn(@Param("taskIds") Collection<Long> taskIds);
}
