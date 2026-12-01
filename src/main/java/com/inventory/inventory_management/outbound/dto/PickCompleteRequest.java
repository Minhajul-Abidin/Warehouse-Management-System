package com.inventory.inventory_management.outbound.dto;

import java.math.BigDecimal;
import java.util.List;

/**
 * Both fields are optional. Pick lines you don't list are picked in full;
 * list a line only to record a short pick.
 */
public record PickCompleteRequest(Long userId, List<Line> lines) {

    public record Line(Long pickLineId, BigDecimal pickedQty) {
    }
}