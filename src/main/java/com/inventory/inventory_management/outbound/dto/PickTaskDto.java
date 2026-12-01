package com.inventory.inventory_management.outbound.dto;

import com.inventory.inventory_management.outbound.entity.PickTaskStatus;
import java.time.OffsetDateTime;
import java.util.List;

public record PickTaskDto(Long id, Long orderId, String orderNumber, PickTaskStatus status,
                          Long assignedToId, OffsetDateTime createdAt, OffsetDateTime completedAt,
                          List<PickLineDto> lines) {
}