package com.inventory.inventory_management.crm;

import java.math.BigDecimal;

/** One segment: how many customers, their average R/F/M and their share of revenue. */
public record SegmentSummaryDto(String name, String description, int customerCount,
                                double avgRecencyDays, double avgFrequency, BigDecimal avgMonetary,
                                BigDecimal totalRevenue, double revenueSharePct) {
}
