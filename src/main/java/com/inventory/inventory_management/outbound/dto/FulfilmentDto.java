package com.inventory.inventory_management.outbound.dto;

import com.inventory.inventory_management.outbound.entity.OrderStatus;
import java.time.OffsetDateTime;

/** Packing and dispatch details of one order. Fields are null until that step has happened. */
public record FulfilmentDto(Long orderId, String orderNumber, OrderStatus status,
                            Integer packageCount, OffsetDateTime packedAt,
                            String carrier, String trackingNumber, OffsetDateTime dispatchedAt) {
}