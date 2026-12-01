package com.inventory.inventory_management.outbound.dto;

import com.inventory.inventory_management.outbound.entity.OrderStatus;
import java.time.LocalDate;
import java.util.List;

/** pickTaskId and pickLines are empty/null until the order is confirmed. */
public record OrderDto(Long id, String orderNumber, Long customerId, String customerName,
                       OrderStatus status, LocalDate orderDate, Long createdById,
                       List<OrderLineDto> lines, Long pickTaskId, List<PickLineDto> pickLines) {
}