package com.inventory.inventory_management.dashboard;

import com.inventory.inventory_management.inbound.entity.PurchaseOrder;
import com.inventory.inventory_management.inbound.entity.PurchaseOrderStatus;
import com.inventory.inventory_management.inbound.repository.PurchaseOrderRepository;
import com.inventory.inventory_management.inventory.entity.Stock;
import com.inventory.inventory_management.inventory.repository.StockRepository;
import com.inventory.inventory_management.outbound.entity.CustomerOrder;
import com.inventory.inventory_management.outbound.entity.OrderStatus;
import com.inventory.inventory_management.outbound.entity.PickTaskStatus;
import com.inventory.inventory_management.outbound.repository.CustomerOrderRepository;
import com.inventory.inventory_management.outbound.repository.PickTaskRepository;
import com.inventory.inventory_management.product.entity.Product;
import com.inventory.inventory_management.product.repository.ProductRepository;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.EnumMap;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Read-only numbers for the home page. Changes nothing. */
@Service
public class DashboardService {

    private final ProductRepository productRepo;
    private final StockRepository stockRepo;
    private final CustomerOrderRepository orderRepo;
    private final PurchaseOrderRepository poRepo;
    private final PickTaskRepository pickTaskRepo;

    public DashboardService(ProductRepository productRepo, StockRepository stockRepo,
                            CustomerOrderRepository orderRepo, PurchaseOrderRepository poRepo,
                            PickTaskRepository pickTaskRepo) {
        this.productRepo = productRepo;
        this.stockRepo = stockRepo;
        this.orderRepo = orderRepo;
        this.poRepo = poRepo;
        this.pickTaskRepo = pickTaskRepo;
    }

    @Transactional(readOnly = true)
    public DashboardDto summary() {
        // Stock totals, overall and per product.
        Map<Long, BigDecimal> onHandByProduct = new HashMap<>();
        Map<Long, BigDecimal> reservedByProduct = new HashMap<>();
        BigDecimal totalOnHand = BigDecimal.ZERO;
        BigDecimal totalReserved = BigDecimal.ZERO;
        for (Stock s : stockRepo.findAll()) {
            Long productId = s.getProduct().getId();
            onHandByProduct.merge(productId, s.getOnHand(), BigDecimal::add);
            reservedByProduct.merge(productId, s.getReserved(), BigDecimal::add);
            totalOnHand = totalOnHand.add(s.getOnHand());
            totalReserved = totalReserved.add(s.getReserved());
        }

        // Low stock: available <= reorder level (only products that have a reorder level set).
        List<Product> products = productRepo.findByActiveTrue();
        List<LowStockDto> lowStock = new ArrayList<>();
        for (Product p : products) {
            BigDecimal onHand = onHandByProduct.getOrDefault(p.getId(), BigDecimal.ZERO);
            BigDecimal available = onHand.subtract(reservedByProduct.getOrDefault(p.getId(), BigDecimal.ZERO));
            BigDecimal reorder = p.getReorderLevel();
            if (reorder != null && reorder.signum() > 0 && available.compareTo(reorder) <= 0) {
                lowStock.add(new LowStockDto(p.getId(), p.getSku(), p.getName(), onHand, available, reorder));
            }
        }
        lowStock.sort(Comparator.comparing(LowStockDto::available));

        // Counts per status, with a 0 for statuses nobody is in.
        Map<OrderStatus, Long> orders = new EnumMap<>(OrderStatus.class);
        for (OrderStatus st : OrderStatus.values()) {
            orders.put(st, 0L);
        }
        for (CustomerOrder o : orderRepo.findAll()) {
            orders.merge(o.getStatus(), 1L, Long::sum);
        }
        Map<PurchaseOrderStatus, Long> purchaseOrders = new EnumMap<>(PurchaseOrderStatus.class);
        for (PurchaseOrderStatus st : PurchaseOrderStatus.values()) {
            purchaseOrders.put(st, 0L);
        }
        for (PurchaseOrder po : poRepo.findAll()) {
            purchaseOrders.merge(po.getStatus(), 1L, Long::sum);
        }

        long openPicks = pickTaskRepo.findByStatus(PickTaskStatus.OPEN).size()
                + pickTaskRepo.findByStatus(PickTaskStatus.IN_PROGRESS).size();

        return new DashboardDto(products.size(), totalOnHand, totalReserved, orders, purchaseOrders, openPicks, lowStock);
    }
}