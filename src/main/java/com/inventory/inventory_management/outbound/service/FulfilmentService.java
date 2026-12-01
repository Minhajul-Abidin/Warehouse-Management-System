package com.inventory.inventory_management.outbound.service;

import com.inventory.inventory_management.common.BusinessException;
import com.inventory.inventory_management.common.NotFoundException;
import com.inventory.inventory_management.inventory.service.StockService;
import com.inventory.inventory_management.outbound.dto.DispatchRequest;
import com.inventory.inventory_management.outbound.dto.FulfilmentDto;
import com.inventory.inventory_management.outbound.dto.PackRequest;
import com.inventory.inventory_management.outbound.dto.PickCompleteRequest;
import com.inventory.inventory_management.outbound.dto.PickLineDto;
import com.inventory.inventory_management.outbound.dto.PickTaskDto;
import com.inventory.inventory_management.outbound.entity.CustomerOrder;
import com.inventory.inventory_management.outbound.entity.Dispatch;
import com.inventory.inventory_management.outbound.entity.OrderStatus;
import com.inventory.inventory_management.outbound.entity.Packing;
import com.inventory.inventory_management.outbound.entity.PackingStatus;
import com.inventory.inventory_management.outbound.entity.PickLine;
import com.inventory.inventory_management.outbound.entity.PickTask;
import com.inventory.inventory_management.outbound.entity.PickTaskStatus;
import com.inventory.inventory_management.outbound.repository.CustomerOrderRepository;
import com.inventory.inventory_management.outbound.repository.DispatchRepository;
import com.inventory.inventory_management.outbound.repository.PackingRepository;
import com.inventory.inventory_management.outbound.repository.PickLineRepository;
import com.inventory.inventory_management.outbound.repository.PickTaskRepository;
import com.inventory.inventory_management.user.entity.User;
import com.inventory.inventory_management.user.repository.UserRepository;
import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Picking, packing and dispatching: the second half of an outbound order. */
@Service
public class FulfilmentService {

    private final PickTaskRepository pickTaskRepo;
    private final PickLineRepository pickLineRepo;
    private final CustomerOrderRepository orderRepo;
    private final PackingRepository packingRepo;
    private final DispatchRepository dispatchRepo;
    private final UserRepository userRepo;
    private final StockService stockService;

    public FulfilmentService(PickTaskRepository pickTaskRepo, PickLineRepository pickLineRepo,
                             CustomerOrderRepository orderRepo, PackingRepository packingRepo,
                             DispatchRepository dispatchRepo, UserRepository userRepo, StockService stockService) {
        this.pickTaskRepo = pickTaskRepo;
        this.pickLineRepo = pickLineRepo;
        this.orderRepo = orderRepo;
        this.packingRepo = packingRepo;
        this.dispatchRepo = dispatchRepo;
        this.userRepo = userRepo;
        this.stockService = stockService;
    }

    // ------------------------------------------------------------------ pick tasks

    @Transactional(readOnly = true)
    public List<PickTaskDto> findTasks(PickTaskStatus status) {
        List<PickTask> rows = status == null ? pickTaskRepo.findAllWithOrder() : pickTaskRepo.findWithOrderByStatus(status);
        if (rows.isEmpty()) {
            return List.of();
        }
        // One bulk query for the pick lines of all tasks instead of one query per task.
        List<Long> ids = rows.stream().map(PickTask::getId).toList();
        Map<Long, List<PickLine>> linesByTask = pickLineRepo.findWithDetailsByPickTaskIdIn(ids).stream()
                .collect(Collectors.groupingBy(pl -> pl.getPickTask().getId()));
        return rows.stream().map(t -> taskDto(t, linesByTask.getOrDefault(t.getId(), List.of()))).toList();
    }

    @Transactional(readOnly = true)
    public PickTaskDto getTask(Long id) {
        return taskDto(findTask(id));
    }

    /** Stock physically leaves the bins here. All lines succeed together or none do. */
    @Transactional
    public PickTaskDto completePick(Long taskId, PickCompleteRequest in) {
        PickTask task = findTask(taskId);
        if (task.getStatus() != PickTaskStatus.OPEN && task.getStatus() != PickTaskStatus.IN_PROGRESS) {
            throw new BusinessException("Pick task is " + task.getStatus() + ", it can't be completed");
        }
        CustomerOrder order = task.getOrder();
        if (order.getStatus() != OrderStatus.CONFIRMED && order.getStatus() != OrderStatus.PICKING) {
            throw new BusinessException("Order is " + order.getStatus() + ", nothing to pick");
        }

        List<PickLine> lines = pickLineRepo.findByPickTaskId(taskId);
        Set<Long> lineIds = lines.stream().map(PickLine::getId).collect(Collectors.toSet());

        // 1) Read the optional short picks.
        Map<Long, BigDecimal> overrides = new HashMap<>();
        if (in != null && in.lines() != null) {
            for (PickCompleteRequest.Line l : in.lines()) {
                if (l.pickLineId() == null || l.pickedQty() == null) {
                    throw new BusinessException("Each line needs pickLineId and pickedQty");
                }
                if (!lineIds.contains(l.pickLineId())) {
                    throw new BusinessException("Pick line " + l.pickLineId() + " does not belong to this pick task");
                }
                if (overrides.put(l.pickLineId(), l.pickedQty()) != null) {
                    throw new BusinessException("Pick line " + l.pickLineId() + " is listed twice");
                }
            }
        }

        // 2) Validate everything before touching any stock.
        Map<Long, BigDecimal> picked = new HashMap<>();
        BigDecimal total = BigDecimal.ZERO;
        for (PickLine pl : lines) {
            BigDecimal qty = overrides.getOrDefault(pl.getId(), pl.getRequestedQty());
            if (qty.signum() < 0) {
                throw new BusinessException("Picked quantity can't be negative");
            }
            if (qty.compareTo(pl.getRequestedQty()) > 0) {
                throw new BusinessException("Pick line " + pl.getId() + ": can't pick more than the requested "
                        + pl.getRequestedQty().stripTrailingZeros().toPlainString());
            }
            picked.put(pl.getId(), qty);
            total = total.add(qty);
        }
        if (total.signum() == 0) {
            throw new BusinessException("Nothing was picked. Cancel the order instead.");
        }

        // 3) Apply: update each pick line and take the goods out of the bin.
        Long userId = in == null ? null : in.userId();
        for (PickLine pl : lines) {
            BigDecimal qty = picked.get(pl.getId());
            pl.setPickedQty(qty);
            pickLineRepo.save(pl);
            stockService.pick(pl.getOrderLine().getProduct().getId(), pl.getBin().getId(),
                    qty, pl.getRequestedQty(), taskId, userId);
        }
        if (userId != null) {
            task.setAssignedTo(user(userId));
        }
        task.setStatus(PickTaskStatus.COMPLETED);
        task.setCompletedAt(OffsetDateTime.now());
        pickTaskRepo.save(task);
        order.setStatus(OrderStatus.PICKED);
        orderRepo.save(order);
        return taskDto(task);
    }

    // ------------------------------------------------------------------ pack and dispatch

    @Transactional
    public FulfilmentDto pack(Long orderId, PackRequest in) {
        CustomerOrder order = findOrder(orderId);
        if (order.getStatus() != OrderStatus.PICKED) {
            throw new BusinessException("Only a PICKED order can be packed (status is " + order.getStatus() + ")");
        }
        if (in == null || in.packageCount() == null || in.packageCount() <= 0) {
            throw new BusinessException("packageCount must be at least 1");
        }
        Packing p = packingRepo.findByOrderId(orderId).orElseGet(Packing::new);
        p.setOrder(order);
        p.setStatus(PackingStatus.PACKED);
        p.setPackageCount(in.packageCount());
        p.setPackedAt(OffsetDateTime.now());
        if (in.userId() != null) {
            p.setPackedBy(user(in.userId()));
        }
        packingRepo.save(p);
        order.setStatus(OrderStatus.PACKED);
        orderRepo.save(order);
        return fulfilment(order);
    }

    /** Hands the parcels to the carrier. Changes the status only; stock already left at picking. */
    @Transactional
    public FulfilmentDto dispatch(Long orderId, DispatchRequest in) {
        CustomerOrder order = findOrder(orderId);
        if (order.getStatus() != OrderStatus.PACKED) {
            throw new BusinessException("Only a PACKED order can be dispatched (status is " + order.getStatus() + ")");
        }
        if (in == null || in.carrier() == null || in.carrier().isBlank()) {
            throw new BusinessException("Carrier is required");
        }
        if (in.carrier().trim().length() > 100
                || (in.trackingNumber() != null && in.trackingNumber().trim().length() > 100)) {
            throw new BusinessException("Carrier and tracking number can be at most 100 characters");
        }
        Dispatch d = new Dispatch();
        d.setOrder(order);
        d.setCarrier(in.carrier().trim());
        d.setTrackingNumber(in.trackingNumber() == null || in.trackingNumber().isBlank() ? null : in.trackingNumber().trim());
        if (in.userId() != null) {
            d.setDispatchedBy(user(in.userId()));
        }
        dispatchRepo.save(d);
        order.setStatus(OrderStatus.DISPATCHED);
        orderRepo.save(order);
        return fulfilment(order);
    }

    @Transactional(readOnly = true)
    public FulfilmentDto getFulfilment(Long orderId) {
        return fulfilment(findOrder(orderId));
    }

    // ------------------------------------------------------------------ helpers

    private PickTask findTask(Long id) {
        return pickTaskRepo.findById(id).orElseThrow(() -> new NotFoundException("Pick task", id));
    }

    private CustomerOrder findOrder(Long id) {
        return orderRepo.findById(id).orElseThrow(() -> new NotFoundException("Order", id));
    }

    private User user(Long id) {
        return userRepo.findById(id).orElseThrow(() -> new NotFoundException("User", id));
    }

    private PickTaskDto taskDto(PickTask t) {
        return taskDto(t, pickLineRepo.findByPickTaskId(t.getId()));
    }

    private PickTaskDto taskDto(PickTask t, List<PickLine> taskLines) {
        List<PickLineDto> lines = taskLines.stream()
                .map(pl -> new PickLineDto(pl.getId(), pl.getOrderLine().getProduct().getId(),
                        pl.getOrderLine().getProduct().getSku(), pl.getBin().getId(), pl.getBin().getCode(),
                        pl.getRequestedQty(), pl.getPickedQty()))
                .toList();
        CustomerOrder o = t.getOrder();
        return new PickTaskDto(t.getId(), o.getId(), o.getOrderNumber(), t.getStatus(),
                t.getAssignedTo() == null ? null : t.getAssignedTo().getId(),
                t.getCreatedAt(), t.getCompletedAt(), lines);
    }

    private FulfilmentDto fulfilment(CustomerOrder o) {
        Optional<Packing> packing = packingRepo.findByOrderId(o.getId());
        Optional<Dispatch> dispatch = dispatchRepo.findByOrderId(o.getId());
        return new FulfilmentDto(o.getId(), o.getOrderNumber(), o.getStatus(),
                packing.map(Packing::getPackageCount).orElse(null),
                packing.map(Packing::getPackedAt).orElse(null),
                dispatch.map(Dispatch::getCarrier).orElse(null),
                dispatch.map(Dispatch::getTrackingNumber).orElse(null),
                dispatch.map(Dispatch::getDispatchedAt).orElse(null));
    }
}