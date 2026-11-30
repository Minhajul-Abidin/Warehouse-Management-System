package com.inventory.inventory_management.inbound.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/** createdById is optional until we have login. */
public record CreatePurchaseOrderRequest(Long supplierId, LocalDate expectedDate, Long createdById, List<Line> lines) {

    public record Line(Long productId, BigDecimal quantity) {
    }
}