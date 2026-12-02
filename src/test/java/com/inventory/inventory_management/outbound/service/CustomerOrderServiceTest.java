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
import com.inventory.inventory_management.outbound.dto.CreateOrderRequest;
import com.inventory.inventory_management.outbound.entity.Customer;
import com.inventory.inventory_management.outbound.entity.CustomerOrder;
import com.inventory.inventory_management.outbound.entity.OrderLine;
import com.inventory.inventory_management.outbound.entity.OrderStatus;
import com.inventory.inventory_management.outbound.entity.PickLine;
import com.inventory.inventory_management.outbound.entity.PickTask;
import com.inventory.inventory_management.outbound.entity.PickTaskStatus;
import com.inventory.inventory_management.outbound.repository.CustomerOrderRepository;
import com.inventory.inventory_management.outbound.repository.CustomerRepository;
import com.inventory.inventory_management.outbound.repository.OrderLineRepository;
import com.inventory.inventory_management.outbound.repository.PickLineRepository;
import com.inventory.inventory_management.outbound.repository.PickTaskRepository;
import com.inventory.inventory_management.product.entity.Product;
import com.inventory.inventory_management.product.repository.ProductRepository;
import com.inventory.inventory_management.user.repository.UserRepository;
import com.inventory.inventory_management.warehouse.entity.Bin;
import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;
import org.springframework.test.util.ReflectionTestUtils;

/** Unit tests for CustomerOrderService (no database): repositories and StockService are mocks. */
@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class CustomerOrderServiceTest {

    @Mock CustomerOrderRepository orderRepo;
    @Mock OrderLineRepository lineRepo;
    @Mock PickTaskRepository pickTaskRepo;
    @Mock PickLineRepository pickLineRepo;
    @Mock CustomerRepository customerRepo;
    @Mock ProductRepository productRepo;
    @Mock UserRepository userRepo;
    @Mock StockService stockService;

    @InjectMocks CustomerOrderService service;

    @BeforeEach
    void saveReturnsItsArgument() {
        when(orderRepo.save(any())).thenAnswer(i -> i.getArgument(0));
        when(pickTaskRepo.save(any())).thenAnswer(i -> i.getArgument(0));
    }

    private static BigDecimal bd(String v) {
        return new BigDecimal(v);
    }

    private static <T> T withId(T entity, long id) {
        ReflectionTestUtils.setField(entity, "id", id);
        return entity;
    }

    private static CustomerOrder order(long id, OrderStatus status) {
        CustomerOrder o = withId(new CustomerOrder(), id);
        o.setStatus(status);
        o.setCustomer(mock(Customer.class));
        return o;
    }

    private static Product product(long id) {
        Product p = mock(Product.class);
        when(p.getId()).thenReturn(id);
        when(p.isActive()).thenReturn(true);
        return p;
    }

    private static Bin bin(long id) {
        Bin b = mock(Bin.class);
        when(b.getId()).thenReturn(id);
        return b;
    }

    // ------------------------------------------------------------------ create

    @Test
    void create_requiresCustomer() {
        var in = new CreateOrderRequest(null, 1L, List.of());
        assertThatThrownBy(() -> service.create(in))
                .isInstanceOf(BusinessException.class).hasMessageContaining("customerId is required");
    }

    @Test
    void create_requiresAtLeastOneLine() {
        var in = new CreateOrderRequest(1L, 1L, List.of());
        assertThatThrownBy(() -> service.create(in))
                .isInstanceOf(BusinessException.class).hasMessageContaining("at least one line");
    }

    @Test
    void create_refusesDuplicateProductLines() {
        when(customerRepo.findById(1L)).thenReturn(Optional.of(mock(Customer.class)));
        Product p = product(5L);
        when(productRepo.findById(5L)).thenReturn(Optional.of(p));
        var in = new CreateOrderRequest(1L, null, List.of(
                new CreateOrderRequest.Line(5L, bd("1")),
                new CreateOrderRequest.Line(5L, bd("2"))));

        assertThatThrownBy(() -> service.create(in))
                .isInstanceOf(BusinessException.class).hasMessageContaining("appears twice");
    }

    @Test
    void create_refusesInactiveProduct() {
        Product inactive = mock(Product.class);          // isActive() is false by default
        when(customerRepo.findById(1L)).thenReturn(Optional.of(mock(Customer.class)));
        when(productRepo.findById(5L)).thenReturn(Optional.of(inactive));
        var in = new CreateOrderRequest(1L, null, List.of(new CreateOrderRequest.Line(5L, bd("1"))));

        assertThatThrownBy(() -> service.create(in))
                .isInstanceOf(BusinessException.class).hasMessageContaining("inactive");
    }

    @Test
    void create_refusesZeroQuantity() {
        when(customerRepo.findById(1L)).thenReturn(Optional.of(mock(Customer.class)));
        var in = new CreateOrderRequest(1L, null, List.of(new CreateOrderRequest.Line(5L, BigDecimal.ZERO)));

        assertThatThrownBy(() -> service.create(in))
                .isInstanceOf(BusinessException.class).hasMessageContaining("greater than zero");
    }

    // ------------------------------------------------------------------ confirm

    @Test
    void confirm_onlyForNewOrders() {
        when(orderRepo.findById(1L)).thenReturn(Optional.of(order(1, OrderStatus.CONFIRMED)));

        assertThatThrownBy(() -> service.confirm(1L))
                .isInstanceOf(BusinessException.class).hasMessageContaining("Only a NEW order can be confirmed");
    }

    @Test
    void confirm_reservesStockCreatesPickLinesAndConfirms() {                // T5
        CustomerOrder o = order(1, OrderStatus.NEW);
        OrderLine line = new OrderLine();
        line.setOrder(o);
        line.setProduct(product(10L));
        line.setOrderedQty(bd("3"));
        Bin b = bin(2L);
        when(orderRepo.findById(1L)).thenReturn(Optional.of(o));
        when(lineRepo.findByOrderId(1L)).thenReturn(List.of(line));
        when(stockService.reserve(10L, bd("3"))).thenReturn(List.of(new StockService.Allocation(b, bd("3"))));

        service.confirm(1L);

        assertThat(o.getStatus()).isEqualTo(OrderStatus.CONFIRMED);
        ArgumentCaptor<PickLine> pl = ArgumentCaptor.forClass(PickLine.class);
        verify(pickLineRepo).save(pl.capture());
        assertThat(pl.getValue().getRequestedQty()).isEqualByComparingTo("3");
        assertThat(pl.getValue().getBin()).isSameAs(b);
    }

    @Test
    void confirm_notEnoughStockLeavesOrderNew() {
        CustomerOrder o = order(1, OrderStatus.NEW);
        OrderLine line = new OrderLine();
        line.setOrder(o);
        line.setProduct(product(10L));
        line.setOrderedQty(bd("50"));
        when(orderRepo.findById(1L)).thenReturn(Optional.of(o));
        when(lineRepo.findByOrderId(1L)).thenReturn(List.of(line));
        when(stockService.reserve(10L, bd("50"))).thenThrow(new BusinessException("Not enough stock for product 10"));

        assertThatThrownBy(() -> service.confirm(1L))
                .isInstanceOf(BusinessException.class).hasMessageContaining("Not enough stock");
        assertThat(o.getStatus()).isEqualTo(OrderStatus.NEW);
    }

    // ------------------------------------------------------------------ cancel

    @Test
    void cancel_confirmedOrderReleasesReservationsAndCancelsPickTask() {      // T6
        CustomerOrder o = order(1, OrderStatus.CONFIRMED);
        PickTask task = withId(new PickTask(), 5L);
        task.setOrder(o);
        task.setStatus(PickTaskStatus.OPEN);
        OrderLine line = new OrderLine();
        line.setOrder(o);
        line.setProduct(product(10L));
        PickLine pl = withId(new PickLine(), 100L);
        pl.setPickTask(task);
        pl.setOrderLine(line);
        pl.setBin(bin(2L));
        pl.setRequestedQty(bd("3"));
        when(orderRepo.findById(1L)).thenReturn(Optional.of(o));
        when(pickTaskRepo.findByOrderId(1L)).thenReturn(Optional.of(task));
        when(pickLineRepo.findByPickTaskId(5L)).thenReturn(List.of(pl));

        service.cancel(1L);

        verify(stockService).release(10L, 2L, bd("3"));
        assertThat(task.getStatus()).isEqualTo(PickTaskStatus.CANCELLED);
        assertThat(o.getStatus()).isEqualTo(OrderStatus.CANCELLED);
    }

    @Test
    void cancel_newOrderTouchesNoStock() {
        CustomerOrder o = order(1, OrderStatus.NEW);
        when(orderRepo.findById(1L)).thenReturn(Optional.of(o));

        service.cancel(1L);

        assertThat(o.getStatus()).isEqualTo(OrderStatus.CANCELLED);
        verify(stockService, never()).release(any(), any(), any());
    }

    @Test
    void cancel_refusedOnceOrderIsPacked() {
        when(orderRepo.findById(1L)).thenReturn(Optional.of(order(1, OrderStatus.PACKED)));

        assertThatThrownBy(() -> service.cancel(1L))
                .isInstanceOf(BusinessException.class).hasMessageContaining("Can't cancel");
    }
}
