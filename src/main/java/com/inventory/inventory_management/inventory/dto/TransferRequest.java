package com.inventory.inventory_management.inventory.dto;

import java.math.BigDecimal;

public record TransferRequest(Long productId, Long fromBinId, Long toBinId, BigDecimal quantity, Long userId) {
}