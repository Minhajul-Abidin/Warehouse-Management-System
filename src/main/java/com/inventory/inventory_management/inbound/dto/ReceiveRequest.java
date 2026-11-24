package com.inventory.inventory_management.inbound.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/** One delivery. binId is where the accepted goods are put away. */
public record ReceiveRequest(Long receivedById, List<Line> lines) {

    public record Line(Long productId, Long binId, BigDecimal acceptedQty, BigDecimal rejectedQty, LocalDate expiryDate) {
    }
}