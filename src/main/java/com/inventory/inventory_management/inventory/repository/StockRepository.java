package com.inventory.inventory_management.inventory.repository;

import com.inventory.inventory_management.inventory.entity.Stock;
import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface StockRepository extends JpaRepository<Stock, Long> {

    Optional<Stock> findByProductIdAndBinId(Long productId, Long binId);

    List<Stock> findByProductId(Long productId);

    List<Stock> findByBinId(Long binId);

    /** Same as findByProductIdAndBinId, but locks the row until our transaction ends. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select s from Stock s where s.product.id = :productId and s.bin.id = :binId")
    Optional<Stock> lockByProductAndBin(@Param("productId") Long productId, @Param("binId") Long binId);

    /** All rows of a product that still have unreserved stock, locked, in a stable order. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select s from Stock s where s.product.id = :productId and s.onHand > s.reserved order by s.id")
    List<Stock> lockAvailableByProduct(@Param("productId") Long productId);
}
