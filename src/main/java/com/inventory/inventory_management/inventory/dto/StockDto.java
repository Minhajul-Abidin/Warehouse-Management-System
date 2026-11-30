package com.inventory.inventory_management.inventory.dto;

import java.math.BigDecimal;

/** One product in one bin. available = onHand - reserved. */
public record StockDto(Long id, Long productId, String sku, String productName,
                       Long binId, String binCode,
                       BigDecimal onHand, BigDecimal reserved, BigDecimal available) {
}