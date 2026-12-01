package com.inventory.inventory_management.crm;

import java.math.BigDecimal;
import java.time.LocalDate;

/** One customer with its RFM values and the segment K-Means put it in. */
public record CustomerSegmentDto(Long customerId, String name, String city, String country,
                                 LocalDate lastOrderDate, long recencyDays, long frequency,
                                 BigDecimal monetary, String segment) {
}
