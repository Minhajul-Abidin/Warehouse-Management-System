package com.inventory.inventory_management.outbound.dto;

import java.math.BigDecimal;

/** Which bin to take how much from. One order line can have several pick lines. */
public record PickLineDto(Long id, Long productId, String sku, Long binId, String binCode,
                          BigDecimal requestedQty, BigDecimal pickedQty) {
}