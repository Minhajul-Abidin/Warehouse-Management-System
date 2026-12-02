package com.inventory.inventory_management.inbound.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.inventory.inventory_management.common.BusinessException;
import com.inventory.inventory_management.inbound.dto.CreatePurchaseOrderRequest;
import com.inventory.inventory_management.inbound.dto.ReceiveRequest;
import com.inventory.inventory_management.inbound.entity.PoLine;
import com.inventory.inventory_management.inbound.entity.PurchaseOrder;
import com.inventory.inventory_management.inbound.entity.PurchaseOrderStatus;
import com.inventory.inventory_management.inbound.entity.Supplier;
import com.inventory.inventory_management.inbound.repository.PoLineRepository;
import com.inventory.inventory_management.inbound.repository.PurchaseOrderRepository;
import com.inventory.inventory_management.inbound.repository.ReceiptLineRepository;
import com.inventory.inventory_management.inbound.repository.ReceiptRepository;
import com.inventory.inventory_management.inbound.repository.SupplierRepository;
import com.inventory.inventory_management.inventory.service.StockService;
import com.inventory.inventory_management.product.entity.Product;
import com.inventory.inventory_management.product.repository.ProductRepository;
import com.inventory.inventory_management.user.repository.UserRepository;
import com.inventory.inventory_management.warehouse.entity.Bin;
import com.inventory.inventory_management.warehouse.repository.BinRepository;
import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;
import org.springframework.test.util.ReflectionTestUtils;

/** Unit tests for PurchaseOrderService (create, place, cancel, receive): no database. */
@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class PurchaseOrderServiceTest {

    @Mock PurchaseOrderRepository poRepo;
    @Mock PoLineRepository lineRepo;
    @Mock ReceiptRepository receiptRepo;
    @Mock ReceiptLineRepository receiptLineRepo;
    @Mock SupplierRepository supplierRepo;
    @Mock ProductRepository productRepo;
    @Mock BinRepository binRepo;
    @Mock UserRepository userRepo;
    @Mock StockService stockService;

    @InjectMocks PurchaseOrderService service;

    @BeforeEach
    void saveReturnsItsArgument() {
        when(poRepo.save(any())).thenAnswer(i -> i.getArgument(0));
        when(receiptRepo.save(any())).thenAnswer(i -> i.getArgument(0));
    }

    private static BigDecimal bd(String v) {
        return new BigDecimal(v);
    }

    private PurchaseOrder po(long id, PurchaseOrderStatus status) {
        PurchaseOrder p = new PurchaseOrder();
        ReflectionTestUtils.setField(p, "id", id);
        p.setStatus(status);
        p.setSupplier(mock(Supplier.class));
        when(poRepo.findById(id)).thenReturn(Optional.of(p));
        return p;
    }

    /** PO 1 (ORDERED) with one line: 10 units of product 10. */
    private PurchaseOrder orderedPoWithTenUnits() {
        PurchaseOrder p = po(1, PurchaseOrderStatus.ORDERED);
        Product product = mock(Product.class);
        when(product.getId()).thenReturn(10L);
        PoLine line = new PoLine();
        line.setPurchaseOrder(p);
        line.setProduct(product);
        line.setOrderedQty(bd("10"));
        when(lineRepo.findByPurchaseOrderId(1L)).thenReturn(List.of(line));
        when(receiptRepo.findByPurchaseOrderId(1L)).thenReturn(List.of());
        when(binRepo.findById(2L)).thenReturn(Optional.of(mock(Bin.class)));
        return p;
    }

    private static ReceiveRequest receive(Long productId, Long binId, String accepted, String rejected) {
        return new ReceiveRequest(null, List.of(new ReceiveRequest.Line(
                productId, binId, bd(accepted), bd(rejected), null)));
    }

    // ------------------------------------------------------------------ create

    @Test
    void create_requiresSupplier() {
        var in = new CreatePurchaseOrderRequest(null, null, null, List.of());
        assertThatThrownBy(() -> service.create(in))
                .isInstanceOf(BusinessException.class).hasMessageContaining("supplierId is required");
    }

    @Test
    void create_requiresAtLeastOneLine() {
        var in = new CreatePurchaseOrderRequest(1L, null, null, List.of());
        assertThatThrownBy(() -> service.create(in))
                .isInstanceOf(BusinessException.class).hasMessageContaining("at least one line");
    }

    @Test
    void create_refusesDuplicateProductLines() {
        when(supplierRepo.findById(1L)).thenReturn(Optional.of(mock(Supplier.class)));
        var in = new CreatePurchaseOrderRequest(1L, null, null, List.of(
                new CreatePurchaseOrderRequest.Line(5L, bd("1")),
                new CreatePurchaseOrderRequest.Line(5L, bd("2"))));

        assertThatThrownBy(() -> service.create(in))
                .isInstanceOf(BusinessException.class).hasMessageContaining("appears twice");
    }

    // ------------------------------------------------------------------ place / cancel

    @Test
    void place_movesDraftToOrdered() {
        PurchaseOrder p = po(1, PurchaseOrderStatus.DRAFT);

        service.place(1L);

        assertThat(p.getStatus()).isEqualTo(PurchaseOrderStatus.ORDERED);
    }

    @Test
    void place_onlyForDraft() {
        po(1, PurchaseOrderStatus.ORDERED);

        assertThatThrownBy(() -> service.place(1L))
                .isInstanceOf(BusinessException.class).hasMessageContaining("Only a DRAFT order can be placed");
    }

    @Test
    void cancel_allowedForDraftAndOrdered() {
        PurchaseOrder p = po(1, PurchaseOrderStatus.ORDERED);

        service.cancel(1L);

        assertThat(p.getStatus()).isEqualTo(PurchaseOrderStatus.CANCELLED);
    }

    @Test
    void cancel_refusedOnceReceived() {
        po(1, PurchaseOrderStatus.RECEIVED);

        assertThatThrownBy(() -> service.cancel(1L))
                .isInstanceOf(BusinessException.class).hasMessageContaining("Can't cancel");
    }

    // ------------------------------------------------------------------ receive

    @Test
    void receive_refusedForDraftOrder() {
        po(1, PurchaseOrderStatus.DRAFT);

        assertThatThrownBy(() -> service.receive(1L, receive(10L, 2L, "1", "0")))
                .isInstanceOf(BusinessException.class).hasMessageContaining("Can only receive goods");
    }

    @Test
    void receive_needsAtLeastOneLine() {
        po(1, PurchaseOrderStatus.ORDERED);

        assertThatThrownBy(() -> service.receive(1L, new ReceiveRequest(null, List.of())))
                .isInstanceOf(BusinessException.class).hasMessageContaining("at least one line");
    }

    @Test
    void receive_moreThanOrderedIsRejected() {                               // T9
        orderedPoWithTenUnits();

        assertThatThrownBy(() -> service.receive(1L, receive(10L, 2L, "11", "0")))
                .isInstanceOf(BusinessException.class).hasMessageContaining("still expected");
        verify(stockService, never()).receive(any(), any(), any(), any(), any(), any());
    }

    @Test
    void receive_productNotOnThePurchaseOrderIsRejected() {
        orderedPoWithTenUnits();

        assertThatThrownBy(() -> service.receive(1L, receive(99L, 2L, "1", "0")))
                .isInstanceOf(BusinessException.class).hasMessageContaining("is not on this purchase order");
    }

    @Test
    void receive_acceptedGoodsNeedABin() {
        orderedPoWithTenUnits();

        assertThatThrownBy(() -> service.receive(1L, receive(10L, null, "1", "0")))
                .isInstanceOf(BusinessException.class).hasMessageContaining("binId is required");
    }

    @Test
    void receive_partialDeliveryBooksStockAndMarksPartiallyReceived() {      // T10 (part 1)
        PurchaseOrder p = orderedPoWithTenUnits();

        service.receive(1L, receive(10L, 2L, "4", "0"));

        verify(stockService).receive(eq(10L), eq(2L), eq(bd("4")), eq("RECEIPT"), any(), isNull());
        assertThat(p.getStatus()).isEqualTo(PurchaseOrderStatus.PARTIALLY_RECEIVED);
    }

    @Test
    void receive_fullDeliveryMarksReceived() {                               // T10 (part 2)
        PurchaseOrder p = orderedPoWithTenUnits();

        service.receive(1L, receive(10L, 2L, "10", "0"));

        verify(stockService).receive(eq(10L), eq(2L), eq(bd("10")), eq("RECEIPT"), any(), isNull());
        assertThat(p.getStatus()).isEqualTo(PurchaseOrderStatus.RECEIVED);
    }

    @Test
    void receive_rejectedGoodsDoNotEnterStock() {
        PurchaseOrder p = orderedPoWithTenUnits();

        service.receive(1L, receive(10L, null, "0", "3"));

        verify(stockService, never()).receive(any(), any(), any(), any(), any(), any());
        assertThat(p.getStatus()).isEqualTo(PurchaseOrderStatus.PARTIALLY_RECEIVED);
    }
}
