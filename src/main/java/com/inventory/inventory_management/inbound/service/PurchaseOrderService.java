package com.inventory.inventory_management.inbound.service;

import com.inventory.inventory_management.common.BusinessException;
import com.inventory.inventory_management.common.NotFoundException;
import com.inventory.inventory_management.inbound.dto.CreatePurchaseOrderRequest;
import com.inventory.inventory_management.inbound.dto.PoLineDto;
import com.inventory.inventory_management.inbound.dto.PurchaseOrderDto;
import com.inventory.inventory_management.inbound.dto.ReceiveRequest;
import com.inventory.inventory_management.inbound.entity.PoLine;
import com.inventory.inventory_management.inbound.entity.PurchaseOrder;
import com.inventory.inventory_management.inbound.entity.PurchaseOrderStatus;
import com.inventory.inventory_management.inbound.entity.Receipt;
import com.inventory.inventory_management.inbound.entity.ReceiptLine;
import com.inventory.inventory_management.inbound.entity.Supplier;
import com.inventory.inventory_management.inbound.repository.PoLineRepository;
import com.inventory.inventory_management.inbound.repository.PurchaseOrderRepository;
import com.inventory.inventory_management.inbound.repository.ReceiptLineRepository;
import com.inventory.inventory_management.inbound.repository.ReceiptRepository;
import com.inventory.inventory_management.inbound.repository.SupplierRepository;
import com.inventory.inventory_management.inventory.service.StockService;
import com.inventory.inventory_management.product.entity.Product;
import com.inventory.inventory_management.product.repository.ProductRepository;
import com.inventory.inventory_management.user.entity.User;
import com.inventory.inventory_management.user.repository.UserRepository;
import com.inventory.inventory_management.warehouse.entity.Bin;
import com.inventory.inventory_management.warehouse.repository.BinRepository;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PurchaseOrderService {

    private final PurchaseOrderRepository poRepo;
    private final PoLineRepository lineRepo;
    private final ReceiptRepository receiptRepo;
    private final ReceiptLineRepository receiptLineRepo;
    private final SupplierRepository supplierRepo;
    private final ProductRepository productRepo;
    private final BinRepository binRepo;
    private final UserRepository userRepo;
    private final StockService stockService;

    public PurchaseOrderService(PurchaseOrderRepository poRepo, PoLineRepository lineRepo,
                                ReceiptRepository receiptRepo, ReceiptLineRepository receiptLineRepo,
                                SupplierRepository supplierRepo, ProductRepository productRepo,
                                BinRepository binRepo, UserRepository userRepo, StockService stockService) {
        this.poRepo = poRepo;
        this.lineRepo = lineRepo;
        this.receiptRepo = receiptRepo;
        this.receiptLineRepo = receiptLineRepo;
        this.supplierRepo = supplierRepo;
        this.productRepo = productRepo;
        this.binRepo = binRepo;
        this.userRepo = userRepo;
        this.stockService = stockService;
    }

    // ------------------------------------------------------------------ reading

    @Transactional(readOnly = true)
    public List<PurchaseOrderDto> findAll(PurchaseOrderStatus status) {
        List<PurchaseOrder> rows = status == null ? poRepo.findAll() : poRepo.findByStatus(status);
        if (rows.isEmpty()) {
            return List.of();
        }
        // Two bulk queries for all purchase orders instead of several queries per order.
        List<Long> ids = rows.stream().map(PurchaseOrder::getId).toList();
        Map<Long, List<PoLine>> linesByPo = lineRepo.findWithProductByPurchaseOrderIdIn(ids).stream()
                .collect(Collectors.groupingBy(pl -> pl.getPurchaseOrder().getId()));
        Map<Long, Map<Long, BigDecimal>> receivedByPo = new HashMap<>();
        for (Object[] r : receiptLineRepo.sumAcceptedByPurchaseOrderIdIn(ids)) {
            receivedByPo.computeIfAbsent((Long) r[0], k -> new HashMap<>()).put((Long) r[1], (BigDecimal) r[2]);
        }
        return rows.stream()
                .map(po -> toDto(po, linesByPo.getOrDefault(po.getId(), List.of()),
                        receivedByPo.getOrDefault(po.getId(), Map.of())))
                .toList();
    }

    @Transactional(readOnly = true)
    public PurchaseOrderDto get(Long id) {
        return toDto(find(id));
    }

    // ------------------------------------------------------------------ writing

    @Transactional
    public PurchaseOrderDto create(CreatePurchaseOrderRequest in) {
        if (in.supplierId() == null) {
            throw new BusinessException("supplierId is required");
        }
        if (in.lines() == null || in.lines().isEmpty()) {
            throw new BusinessException("A purchase order needs at least one line");
        }
        Supplier supplier = supplierRepo.findById(in.supplierId())
                .orElseThrow(() -> new NotFoundException("Supplier", in.supplierId()));

        Set<Long> seen = new HashSet<>();
        for (CreatePurchaseOrderRequest.Line l : in.lines()) {
            if (l.productId() == null) {
                throw new BusinessException("Every line needs a productId");
            }
            if (l.quantity() == null || l.quantity().signum() <= 0) {
                throw new BusinessException("Quantity must be greater than zero");
            }
            if (!seen.add(l.productId())) {
                throw new BusinessException("Product " + l.productId() + " appears twice; combine it into one line");
            }
        }

        PurchaseOrder po = new PurchaseOrder();
        po.setPoNumber("TMP" + System.nanoTime());      // replaced below, once the id exists
        po.setSupplier(supplier);
        po.setOrderDate(LocalDate.now());
        po.setExpectedDate(in.expectedDate());
        po.setStatus(PurchaseOrderStatus.DRAFT);
        if (in.createdById() != null) {
            po.setCreatedBy(user(in.createdById()));
        }
        po = poRepo.save(po);
        po.setPoNumber(String.format("PO-%05d", po.getId()));

        for (CreatePurchaseOrderRequest.Line l : in.lines()) {
            Product product = productRepo.findById(l.productId())
                    .orElseThrow(() -> new NotFoundException("Product", l.productId()));
            PoLine line = new PoLine();
            line.setPurchaseOrder(po);
            line.setProduct(product);
            line.setOrderedQty(l.quantity());
            lineRepo.save(line);
        }
        return toDto(po);
    }

    @Transactional
    public PurchaseOrderDto place(Long id) {
        PurchaseOrder po = find(id);
        if (po.getStatus() != PurchaseOrderStatus.DRAFT) {
            throw new BusinessException("Only a DRAFT order can be placed (status is " + po.getStatus() + ")");
        }
        po.setStatus(PurchaseOrderStatus.ORDERED);
        return toDto(poRepo.save(po));
    }

    @Transactional
    public PurchaseOrderDto cancel(Long id) {
        PurchaseOrder po = find(id);
        if (po.getStatus() != PurchaseOrderStatus.DRAFT && po.getStatus() != PurchaseOrderStatus.ORDERED) {
            throw new BusinessException("Can't cancel an order that is " + po.getStatus());
        }
        po.setStatus(PurchaseOrderStatus.CANCELLED);
        return toDto(poRepo.save(po));
    }

    /** Records one delivery, puts the accepted goods into bins, and updates the order status. */
    @Transactional
    public PurchaseOrderDto receive(Long id, ReceiveRequest in) {
        PurchaseOrder po = find(id);
        if (po.getStatus() != PurchaseOrderStatus.ORDERED && po.getStatus() != PurchaseOrderStatus.PARTIALLY_RECEIVED) {
            throw new BusinessException("Can only receive goods for an ORDERED or PARTIALLY_RECEIVED order (status is "
                    + po.getStatus() + ")");
        }
        if (in.lines() == null || in.lines().isEmpty()) {
            throw new BusinessException("Add at least one line to receive");
        }

        Map<Long, PoLine> poLines = new HashMap<>();
        for (PoLine pl : lineRepo.findByPurchaseOrderId(id)) {
            poLines.put(pl.getProduct().getId(), pl);
        }
        Map<Long, BigDecimal> received = receivedByProduct(id);

        Receipt receipt = new Receipt();
        receipt.setPurchaseOrder(po);
        if (in.receivedById() != null) {
            receipt.setReceivedBy(user(in.receivedById()));
        }
        receipt = receiptRepo.save(receipt);

        Set<Long> seen = new HashSet<>();
        for (ReceiveRequest.Line l : in.lines()) {
            if (l.productId() == null || !seen.add(l.productId())) {
                throw new BusinessException("Each line needs a different productId");
            }
            PoLine poLine = poLines.get(l.productId());
            if (poLine == null) {
                throw new BusinessException("Product " + l.productId() + " is not on this purchase order");
            }
            BigDecimal accepted = l.acceptedQty() == null ? BigDecimal.ZERO : l.acceptedQty();
            BigDecimal rejected = l.rejectedQty() == null ? BigDecimal.ZERO : l.rejectedQty();
            if (accepted.signum() < 0 || rejected.signum() < 0) {
                throw new BusinessException("Quantities can't be negative");
            }
            if (accepted.signum() == 0 && rejected.signum() == 0) {
                throw new BusinessException("Product " + l.productId() + ": enter an accepted or rejected quantity");
            }
            BigDecimal outstanding = poLine.getOrderedQty().subtract(received.getOrDefault(l.productId(), BigDecimal.ZERO));
            if (accepted.compareTo(outstanding) > 0) {
                throw new BusinessException("Product " + l.productId() + ": only "
                        + outstanding.stripTrailingZeros().toPlainString() + " still expected");
            }
            Bin bin = null;
            if (accepted.signum() > 0) {
                if (l.binId() == null) {
                    throw new BusinessException("Product " + l.productId() + ": binId is required for accepted goods");
                }
                bin = binRepo.findById(l.binId()).orElseThrow(() -> new NotFoundException("Bin", l.binId()));
            }

            ReceiptLine rl = new ReceiptLine();
            rl.setReceipt(receipt);
            rl.setProduct(poLine.getProduct());
            rl.setBin(bin);
            rl.setAcceptedQty(accepted);
            rl.setRejectedQty(rejected);
            rl.setExpiryDate(l.expiryDate());
            receiptLineRepo.save(rl);

            if (accepted.signum() > 0) {
                stockService.receive(l.productId(), l.binId(), accepted, "RECEIPT", receipt.getId(), in.receivedById());
                received.merge(l.productId(), accepted, BigDecimal::add);
            }
        }

        boolean complete = poLines.values().stream().allMatch(pl ->
                received.getOrDefault(pl.getProduct().getId(), BigDecimal.ZERO).compareTo(pl.getOrderedQty()) >= 0);
        po.setStatus(complete ? PurchaseOrderStatus.RECEIVED : PurchaseOrderStatus.PARTIALLY_RECEIVED);
        return toDto(poRepo.save(po));
    }

    // ------------------------------------------------------------------ helpers

    private PurchaseOrder find(Long id) {
        return poRepo.findById(id).orElseThrow(() -> new NotFoundException("Purchase order", id));
    }

    private User user(Long id) {
        return userRepo.findById(id).orElseThrow(() -> new NotFoundException("User", id));
    }

    /** Total accepted quantity per product over all receipts of this order. */
    private Map<Long, BigDecimal> receivedByProduct(Long poId) {
        Map<Long, BigDecimal> totals = new HashMap<>();
        for (Receipt r : receiptRepo.findByPurchaseOrderId(poId)) {
            for (ReceiptLine rl : receiptLineRepo.findByReceiptId(r.getId())) {
                totals.merge(rl.getProduct().getId(), rl.getAcceptedQty(), BigDecimal::add);
            }
        }
        return totals;
    }

    private PurchaseOrderDto toDto(PurchaseOrder po) {
        return toDto(po, lineRepo.findByPurchaseOrderId(po.getId()), receivedByProduct(po.getId()));
    }

    private PurchaseOrderDto toDto(PurchaseOrder po, List<PoLine> poLines, Map<Long, BigDecimal> received) {
        List<PoLineDto> lines = poLines.stream().map(pl -> {
            BigDecimal got = received.getOrDefault(pl.getProduct().getId(), BigDecimal.ZERO);
            return new PoLineDto(pl.getId(), pl.getProduct().getId(), pl.getProduct().getSku(),
                    pl.getProduct().getName(), pl.getOrderedQty(), got, pl.getOrderedQty().subtract(got));
        }).toList();
        Supplier s = po.getSupplier();
        return new PurchaseOrderDto(po.getId(), po.getPoNumber(), s.getId(), s.getName(), po.getStatus(),
                po.getOrderDate(), po.getExpectedDate(),
                po.getCreatedBy() == null ? null : po.getCreatedBy().getId(), lines);
    }
}