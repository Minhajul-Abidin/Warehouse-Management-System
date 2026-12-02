package com.inventory.inventory_management.outbound.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.inventory.inventory_management.common.BusinessException;
import com.inventory.inventory_management.inventory.service.StockService;
import com.inventory.inventory_management.outbound.dto.DispatchRequest;
import com.inventory.inventory_management.outbound.dto.PackRequest;
import com.inventory.inventory_management.outbound.dto.PickCompleteRequest;
import com.inventory.inventory_management.outbound.entity.Customer;
import com.inventory.inventory_management.outbound.entity.CustomerOrder;
import com.inventory.inventory_management.outbound.entity.Dispatch;
import com.inventory.inventory_management.outbound.entity.OrderLine;
import com.inventory.inventory_management.outbound.entity.OrderStatus;
import com.inventory.inventory_management.outbound.entity.PickLine;
import com.inventory.inventory_management.outbound.entity.PickTask;
import com.inventory.inventory_management.outbound.entity.PickTaskStatus;
import com.inventory.inventory_management.outbound.repository.CustomerOrderRepository;
import com.inventory.inventory_management.outbound.repository.DispatchRepository;
import com.inventory.inventory_management.outbound.repository.PackingRepository;
import com.inventory.inventory_management.outbound.repository.PickLineRepository;
import com.inventory.inventory_management.outbound.repository.PickTaskRepository;
import com.inventory.inventory_management.product.entity.Product;
import com.inventory.inventory_management.user.repository.UserRepository;
import com.inventory.inventory_management.warehouse.entity.Bin;
import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;
import org.springframework.test.util.ReflectionTestUtils;

/** Unit tests for FulfilmentService (pick, pack, dispatch): no database. */
@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class FulfilmentServiceTest {

    @Mock PickTaskRepository pickTaskRepo;
    @Mock PickLineRepository pickLineRepo;
    @Mock CustomerOrderRepository orderRepo;
    @Mock PackingRepository packingRepo;
    @Mock DispatchRepository dispatchRepo;
    @Mock UserRepository userRepo;
    @Mock StockService stockService;

    @InjectMocks FulfilmentService service;

    private static BigDecimal bd(String v) {
        return new BigDecimal(v);
    }

    private static <T> T withId(T entity, long id) {
        ReflectionTestUtils.setField(entity, "id", id);
        return entity;
    }

    private CustomerOrder order(long id, OrderStatus status) {
        CustomerOrder o = withId(new CustomerOrder(), id);
        o.setStatus(status);
        o.setCustomer(mock(Customer.class));
        when(orderRepo.findById(id)).thenReturn(Optional.of(o));
        return o;
    }

    /** A pick task (id 7) with one pick line (id 100): 5 units of product 10 from bin 2. */
    private PickTask taskWithOneLine(CustomerOrder o, PickTaskStatus status) {
        PickTask task = withId(new PickTask(), 7L);
        task.setOrder(o);
        task.setStatus(status);
        Product p = mock(Product.class);
        when(p.getId()).thenReturn(10L);
        OrderLine line = new OrderLine();
        line.setOrder(o);
        line.setProduct(p);
        Bin b = mock(Bin.class);
        when(b.getId()).thenReturn(2L);
        PickLine pl = withId(new PickLine(), 100L);
        pl.setPickTask(task);
        pl.setOrderLine(line);
        pl.setBin(b);
        pl.setRequestedQty(bd("5"));
        when(pickTaskRepo.findById(7L)).thenReturn(Optional.of(task));
        when(pickLineRepo.findByPickTaskId(7L)).thenReturn(List.of(pl));
        return task;
    }

    private static PickCompleteRequest pick(long lineId, String qty) {
        return new PickCompleteRequest(null, List.of(new PickCompleteRequest.Line(lineId, bd(qty))));
    }

    // ------------------------------------------------------------------ pick

    @Test
    void completePick_shortPickTakesOnlyWhatWasPicked() {                    // T8
        CustomerOrder o = order(1, OrderStatus.CONFIRMED);
        PickTask task = taskWithOneLine(o, PickTaskStatus.OPEN);

        service.completePick(7L, pick(100L, "3"));

        verify(stockService).pick(10L, 2L, bd("3"), bd("5"), 7L, null);
        assertThat(task.getStatus()).isEqualTo(PickTaskStatus.COMPLETED);
        assertThat(o.getStatus()).isEqualTo(OrderStatus.PICKED);
    }

    @Test
    void completePick_withoutOverridesPicksTheRequestedQuantity() {
        CustomerOrder o = order(1, OrderStatus.CONFIRMED);
        taskWithOneLine(o, PickTaskStatus.OPEN);

        service.completePick(7L, null);

        verify(stockService).pick(10L, 2L, bd("5"), bd("5"), 7L, null);
        assertThat(o.getStatus()).isEqualTo(OrderStatus.PICKED);
    }

    @Test
    void completePick_cannotPickMoreThanRequested() {
        CustomerOrder o = order(1, OrderStatus.CONFIRMED);
        taskWithOneLine(o, PickTaskStatus.OPEN);

        assertThatThrownBy(() -> service.completePick(7L, pick(100L, "6")))
                .isInstanceOf(BusinessException.class).hasMessageContaining("can't pick more than");
        verify(stockService, never()).pick(any(), any(), any(), any(), any(), any());
    }

    @Test
    void completePick_nothingPickedIsRefused() {
        CustomerOrder o = order(1, OrderStatus.CONFIRMED);
        taskWithOneLine(o, PickTaskStatus.OPEN);

        assertThatThrownBy(() -> service.completePick(7L, pick(100L, "0")))
                .isInstanceOf(BusinessException.class).hasMessageContaining("Nothing was picked");
    }

    @Test
    void completePick_lineFromAnotherTaskIsRefused() {
        CustomerOrder o = order(1, OrderStatus.CONFIRMED);
        taskWithOneLine(o, PickTaskStatus.OPEN);

        assertThatThrownBy(() -> service.completePick(7L, pick(999L, "1")))
                .isInstanceOf(BusinessException.class).hasMessageContaining("does not belong");
    }

    @Test
    void completePick_alreadyCompletedTaskIsRefused() {
        CustomerOrder o = order(1, OrderStatus.PICKED);
        taskWithOneLine(o, PickTaskStatus.COMPLETED);

        assertThatThrownBy(() -> service.completePick(7L, null))
                .isInstanceOf(BusinessException.class).hasMessageContaining("can't be completed");
    }

    // ------------------------------------------------------------------ pack

    @Test
    void pack_onlyForPickedOrders() {                                        // T7
        order(1, OrderStatus.CONFIRMED);

        assertThatThrownBy(() -> service.pack(1L, new PackRequest(1, null)))
                .isInstanceOf(BusinessException.class).hasMessageContaining("Only a PICKED order can be packed");
    }

    @Test
    void pack_needsAtLeastOnePackage() {
        order(1, OrderStatus.PICKED);

        assertThatThrownBy(() -> service.pack(1L, new PackRequest(0, null)))
                .isInstanceOf(BusinessException.class).hasMessageContaining("packageCount must be at least 1");
    }

    @Test
    void pack_movesOrderToPacked() {
        CustomerOrder o = order(1, OrderStatus.PICKED);

        service.pack(1L, new PackRequest(2, null));

        assertThat(o.getStatus()).isEqualTo(OrderStatus.PACKED);
    }

    // ------------------------------------------------------------------ dispatch

    @Test
    void dispatch_onlyForPackedOrders() {
        order(1, OrderStatus.PICKED);

        assertThatThrownBy(() -> service.dispatch(1L, new DispatchRequest("DHL", null, null)))
                .isInstanceOf(BusinessException.class).hasMessageContaining("Only a PACKED order can be dispatched");
    }

    @Test
    void dispatch_carrierIsRequired() {
        order(1, OrderStatus.PACKED);

        assertThatThrownBy(() -> service.dispatch(1L, new DispatchRequest("   ", null, null)))
                .isInstanceOf(BusinessException.class).hasMessageContaining("Carrier is required");
    }

    @Test
    void dispatch_storesTrimmedCarrierAndMovesOrderToDispatched() {
        CustomerOrder o = order(1, OrderStatus.PACKED);

        service.dispatch(1L, new DispatchRequest("  DHL ", " ", null));

        ArgumentCaptor<Dispatch> d = ArgumentCaptor.forClass(Dispatch.class);
        verify(dispatchRepo).save(d.capture());
        assertThat(d.getValue().getCarrier()).isEqualTo("DHL");
        assertThat(d.getValue().getTrackingNumber()).isNull();      // blank tracking number is stored as null
        assertThat(o.getStatus()).isEqualTo(OrderStatus.DISPATCHED);
    }
}
