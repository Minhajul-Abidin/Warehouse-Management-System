package com.inventory.inventory_management.inventory.dto;

import java.math.BigDecimal;

/** "After counting, bin X holds newOnHand of product Y." userId is optional until we have login. */
public record AdjustRequest(Long productId, Long binId, BigDecimal newOnHand, Long userId) {
}