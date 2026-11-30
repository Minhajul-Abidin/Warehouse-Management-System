package com.inventory.inventory_management.dashboard;

import java.math.BigDecimal;

public record LowStockDto(Long productId, String sku, String name,
                          BigDecimal onHand, BigDecimal available, BigDecimal reorderLevel) {
}