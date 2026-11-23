package com.inventory.inventory_management.inventory.repository;

import com.inventory.inventory_management.inventory.entity.Stock;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface StockRepository extends JpaRepository<Stock, Long> {

    Optional<Stock> findByProductIdAndBinId(Long productId, Long binId);

    List<Stock> findByProductId(Long productId);

    List<Stock> findByBinId(Long binId);
}
