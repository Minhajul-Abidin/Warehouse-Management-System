package com.inventory.inventory_management.inbound.dto;

import com.inventory.inventory_management.inbound.entity.PurchaseOrderStatus;
import java.time.LocalDate;
import java.util.List;

public record PurchaseOrderDto(Long id, String poNumber, Long supplierId, String supplierName,
                               PurchaseOrderStatus status, LocalDate orderDate, LocalDate expectedDate,
                               Long createdById, List<PoLineDto> lines) {
}