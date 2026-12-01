package com.inventory.inventory_management.outbound.service;

import com.inventory.inventory_management.common.BusinessException;
import com.inventory.inventory_management.common.NotFoundException;
import com.inventory.inventory_management.inventory.service.StockService;
import com.inventory.inventory_management.outbound.dto.CreateOrderRequest;
import com.inventory.inventory_management.outbound.dto.OrderDto;
import com.inventory.inventory_management.outbound.dto.OrderLineDto;
import com.inventory.inventory_management.outbound.dto.PickLineDto;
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
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CustomerOrderService {

    private final CustomerOrderRepository orderRepo;
    private final OrderLineRepository lineRepo;
    private final PickTaskRepository pickTaskRepo;
    private final PickLineRepository pickLineRepo;
    private final CustomerRepository customerRepo;
    private final ProductRepository productRepo;
    private final UserRepository userRepo;
    private final StockService stockService;

    public CustomerOrderService(CustomerOrderRepository orderRepo, OrderLineRepository lineRepo,
                                PickTaskRepository pickTaskRepo, PickLineRepository pickLineRepo,
                                CustomerRepository customerRepo, ProductRepository productRepo,
                                UserRepository userRepo, StockService stockService) {
        this.orderRepo = orderRepo;
        this.lineRepo = lineRepo;
        this.pickTaskRepo = pickTaskRepo;
        this.pickLineRepo = pickLineRepo;
        this.customerRepo = customerRepo;
        this.productRepo = productRepo;
        this.userRepo = userRepo;
        this.stockService = stockService;
    }

    // ------------------------------------------------------------------ reading

    @Transactional(readOnly = true)
    public List<OrderDto> findAll(OrderStatus status) {
        List<CustomerOrder> rows = status == null ? orderRepo.findAll() : orderRepo.findByStatus(status);
        if (rows.isEmpty()) {
            return List.of();
        }
        // A few bulk queries for all orders instead of 3 queries per order (matters on a remote database).
        List<Long> ids = rows.stream().map(CustomerOrder::getId).toList();
        Map<Long, List<OrderLine>> linesByOrder = lineRepo.findWithProductByOrderIdIn(ids).stream()
                .collect(Collectors.groupingBy(l -> l.getOrder().getId()));
        Map<Long, PickTask> taskByOrder = pickTaskRepo.findByOrderIdIn(ids).stream()
                .collect(Collectors.toMap(t -> t.getOrder().getId(), t -> t));
        List<Long> taskIds = taskByOrder.values().stream().map(PickTask::getId).toList();
        Map<Long, List<PickLine>> pickLinesByTask = taskIds.isEmpty() ? Map.of()
                : pickLineRepo.findWithDetailsByPickTaskIdIn(taskIds).stream()
                        .collect(Collectors.groupingBy(pl -> pl.getPickTask().getId()));
        return rows.stream().map(o -> {
            PickTask task = taskByOrder.get(o.getId());
            return toDto(o, linesByOrder.getOrDefault(o.getId(), List.of()), task,
                    task == null ? List.of() : pickLinesByTask.getOrDefault(task.getId(), List.of()));
        }).toList();
    }

    @Transactional(readOnly = true)
    public OrderDto get(Long id) {
        return toDto(find(id));
    }

    // ------------------------------------------------------------------ writing

    @Transactional
    public OrderDto create(CreateOrderRequest in) {
        if (in.customerId() == null) {
            throw new BusinessException("customerId is required");
        }
        if (in.lines() == null || in.lines().isEmpty()) {
            throw new BusinessException("An order needs at least one line");
        }
        Customer customer = customerRepo.findById(in.customerId())
                .orElseThrow(() -> new NotFoundException("Customer", in.customerId()));

        Set<Long> seen = new HashSet<>();
        List<Product> products = new ArrayList<>();
        for (CreateOrderRequest.Line l : in.lines()) {
            if (l.productId() == null) {
                throw new BusinessException("Every line needs a productId");
            }
            if (l.quantity() == null || l.quantity().signum() <= 0) {
                throw new BusinessException("Quantity must be greater than zero");
            }
            if (!seen.add(l.productId())) {
                throw new BusinessException("Product " + l.productId() + " appears twice; combine it into one line");
            }
            Product p = productRepo.findById(l.productId())
                    .orElseThrow(() -> new NotFoundException("Product", l.productId()));
            if (!p.isActive()) {
                throw new BusinessException("Product " + p.getSku() + " is inactive and can't be ordered");
            }
            products.add(p);
        }

        CustomerOrder order = new CustomerOrder();
        order.setOrderNumber("TMP" + System.nanoTime());     // replaced below, once the id exists
        order.setCustomer(customer);
        order.setOrderDate(LocalDate.now());
        order.setStatus(OrderStatus.NEW);
        if (in.createdById() != null) {
            order.setCreatedBy(userRepo.findById(in.createdById())
                    .orElseThrow(() -> new NotFoundException("User", in.createdById())));
        }
        order = orderRepo.save(order);
        order.setOrderNumber(String.format("SO-%05d", order.getId()));

        for (int i = 0; i < products.size(); i++) {
            OrderLine line = new OrderLine();
            line.setOrder(order);
            line.setProduct(products.get(i));
            line.setOrderedQty(in.lines().get(i).quantity());
            lineRepo.save(line);
        }
        return toDto(order);
    }

    /**
     * Reserves stock for every line and creates the pick task with its pick lines.
     * If any product is short, the exception rolls back every reservation made so far.
     */
    @Transactional
    public OrderDto confirm(Long id) {
        CustomerOrder order = find(id);
        if (order.getStatus() != OrderStatus.NEW) {
            throw new BusinessException("Only a NEW order can be confirmed (status is " + order.getStatus() + ")");
        }
        List<OrderLine> lines = new ArrayList<>(lineRepo.findByOrderId(id));
        // Always reserve in product-id order so two orders can't lock each other in a circle.
        lines.sort(Comparator.comparing((OrderLine l) -> l.getProduct().getId()));

        PickTask task = new PickTask();
        task.setOrder(order);
        task.setStatus(PickTaskStatus.OPEN);
        task = pickTaskRepo.save(task);

        for (OrderLine line : lines) {
            for (StockService.Allocation a : stockService.reserve(line.getProduct().getId(), line.getOrderedQty())) {
                PickLine pl = new PickLine();
                pl.setPickTask(task);
                pl.setOrderLine(line);
                pl.setBin(a.bin());
                pl.setRequestedQty(a.quantity());
                pickLineRepo.save(pl);
            }
        }
        order.setStatus(OrderStatus.CONFIRMED);
        return toDto(orderRepo.save(order));
    }

    @Transactional
    public OrderDto cancel(Long id) {
        CustomerOrder order = find(id);
        if (order.getStatus() == OrderStatus.CONFIRMED) {
            Optional<PickTask> task = pickTaskRepo.findByOrderId(id);
            if (task.isPresent()) {
                for (PickLine pl : pickLineRepo.findByPickTaskId(task.get().getId())) {
                    stockService.release(pl.getOrderLine().getProduct().getId(), pl.getBin().getId(), pl.getRequestedQty());
                }
                task.get().setStatus(PickTaskStatus.CANCELLED);
                pickTaskRepo.save(task.get());
            }
        } else if (order.getStatus() != OrderStatus.NEW) {
            throw new BusinessException("Can't cancel an order that is " + order.getStatus());
        }
        order.setStatus(OrderStatus.CANCELLED);
        return toDto(orderRepo.save(order));
    }

    // ------------------------------------------------------------------ helpers

    private CustomerOrder find(Long id) {
        return orderRepo.findById(id).orElseThrow(() -> new NotFoundException("Order", id));
    }

    private OrderDto toDto(CustomerOrder o) {
        Optional<PickTask> task = pickTaskRepo.findByOrderId(o.getId());
        return toDto(o, lineRepo.findByOrderId(o.getId()), task.orElse(null),
                task.map(t -> pickLineRepo.findByPickTaskId(t.getId())).orElse(List.of()));
    }

    private OrderDto toDto(CustomerOrder o, List<OrderLine> orderLines, PickTask task, List<PickLine> taskLines) {
        List<OrderLineDto> lines = orderLines.stream()
                .map(l -> new OrderLineDto(l.getId(), l.getProduct().getId(), l.getProduct().getSku(),
                        l.getProduct().getName(), l.getOrderedQty()))
                .toList();
        Long pickTaskId = task == null ? null : task.getId();
        List<PickLineDto> pickLines = taskLines.stream()
                .map(pl -> new PickLineDto(pl.getId(), pl.getOrderLine().getProduct().getId(),
                        pl.getOrderLine().getProduct().getSku(), pl.getBin().getId(), pl.getBin().getCode(),
                        pl.getRequestedQty(), pl.getPickedQty()))
                .toList();
        Customer c = o.getCustomer();
        return new OrderDto(o.getId(), o.getOrderNumber(), c.getId(), c.getName(), o.getStatus(), o.getOrderDate(),
                o.getCreatedBy() == null ? null : o.getCreatedBy().getId(), lines, pickTaskId, pickLines);
    }
}