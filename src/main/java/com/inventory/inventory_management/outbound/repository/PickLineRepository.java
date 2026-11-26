package com.inventory.inventory_management.outbound.repository;

import com.inventory.inventory_management.outbound.entity.PickLine;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PickLineRepository extends JpaRepository<PickLine, Long> {

    List<PickLine> findByPickTaskId(Long pickTaskId);
}
