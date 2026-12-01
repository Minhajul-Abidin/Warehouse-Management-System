package com.inventory.inventory_management.outbound.controller;

import com.inventory.inventory_management.outbound.dto.CreateOrderRequest;
import com.inventory.inventory_management.outbound.dto.OrderDto;
import com.inventory.inventory_management.outbound.entity.OrderStatus;
import com.inventory.inventory_management.outbound.service.CustomerOrderService;
import java.util.List;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/orders")
public class CustomerOrderController {

    private final CustomerOrderService service;

    public CustomerOrderController(CustomerOrderService service) {
        this.service = service;
    }

    /** GET /api/orders or ?status=CONFIRMED */
    @GetMapping
    public List<OrderDto> all(@RequestParam(required = false) OrderStatus status) {
        return service.findAll(status);
    }

    @GetMapping("/{id}")
    public OrderDto one(@PathVariable Long id) {
        return service.get(id);
    }

    @PostMapping
    public OrderDto create(@RequestBody CreateOrderRequest body) {
        return service.create(body);
    }

    @PostMapping("/{id}/confirm")
    public OrderDto confirm(@PathVariable Long id) {
        return service.confirm(id);
    }

    @PostMapping("/{id}/cancel")
    public OrderDto cancel(@PathVariable Long id) {
        return service.cancel(id);
    }
}