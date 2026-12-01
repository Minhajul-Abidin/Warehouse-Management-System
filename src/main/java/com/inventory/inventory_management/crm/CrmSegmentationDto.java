package com.inventory.inventory_management.crm;

import java.time.LocalDate;
import java.util.List;

public record CrmSegmentationDto(LocalDate asOf, String method, int clusters,
                                 List<SegmentSummaryDto> segments, List<CustomerSegmentDto> customers) {
}
