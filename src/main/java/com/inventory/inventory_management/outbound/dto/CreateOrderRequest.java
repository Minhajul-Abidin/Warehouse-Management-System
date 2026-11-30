package com.inventory.inventory_management.outbound.dto;

import java.math.BigDecimal;
import java.util.List;

public record CreateOrderRequest(Long customerId, Long createdById, List<Line> lines) {

    public record Line(Long productId, BigDecimal quantity) {
    }
}