package com.inventory.inventory_management.inventory.dto;

import com.inventory.inventory_management.inventory.entity.MovementType;
import java.math.BigDecimal;
import java.time.OffsetDateTime;

public record MovementDto(Long id, Long productId, String sku, Long binId, String binCode,
                          MovementType type, BigDecimal quantity,
                          String referenceType, Long referenceId,
                          Long userId, OffsetDateTime createdAt) {
}