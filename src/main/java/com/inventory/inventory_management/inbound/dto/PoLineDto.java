package com.inventory.inventory_management.inbound.dto;

import java.math.BigDecimal;

public record PoLineDto(Long id, Long productId, String sku, String productName,
                        BigDecimal orderedQty, BigDecimal receivedQty, BigDecimal outstandingQty) {
}