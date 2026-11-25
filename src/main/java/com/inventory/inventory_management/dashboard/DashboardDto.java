package com.inventory.inventory_management.dashboard;

import com.inventory.inventory_management.inbound.entity.PurchaseOrderStatus;
import com.inventory.inventory_management.outbound.entity.OrderStatus;
import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

public record DashboardDto(int activeProducts, BigDecimal totalOnHand, BigDecimal totalReserved,
                           Map<OrderStatus, Long> ordersByStatus,
                           Map<PurchaseOrderStatus, Long> purchaseOrdersByStatus,
                           long openPickTasks, List<LowStockDto> lowStock) {
}