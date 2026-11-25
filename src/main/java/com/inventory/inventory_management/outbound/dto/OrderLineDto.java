package com.inventory.inventory_management.outbound.dto;

import java.math.BigDecimal;

public record OrderLineDto(Long id, Long productId, String sku, String productName, BigDecimal orderedQty) {
}