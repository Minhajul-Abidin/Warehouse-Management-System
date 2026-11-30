package com.inventory.inventory_management.inbound.controller;

import com.inventory.inventory_management.inbound.dto.CreatePurchaseOrderRequest;
import com.inventory.inventory_management.inbound.dto.PurchaseOrderDto;
import com.inventory.inventory_management.inbound.dto.ReceiveRequest;
import com.inventory.inventory_management.inbound.entity.PurchaseOrderStatus;
import com.inventory.inventory_management.inbound.service.PurchaseOrderService;
import java.util.List;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/purchase-orders")
public class PurchaseOrderController {

    private final PurchaseOrderService service;

    public PurchaseOrderController(PurchaseOrderService service) {
        this.service = service;
    }

    /** GET /api/purchase-orders or ?status=ORDERED */
    @GetMapping
    public List<PurchaseOrderDto> all(@RequestParam(required = false) PurchaseOrderStatus status) {
        return service.findAll(status);
    }

    @GetMapping("/{id}")
    public PurchaseOrderDto one(@PathVariable Long id) {
        return service.get(id);
    }

    @PostMapping
    public PurchaseOrderDto create(@RequestBody CreatePurchaseOrderRequest body) {
        return service.create(body);
    }

    @PostMapping("/{id}/order")
    public PurchaseOrderDto place(@PathVariable Long id) {
        return service.place(id);
    }

    @PostMapping("/{id}/cancel")
    public PurchaseOrderDto cancel(@PathVariable Long id) {
        return service.cancel(id);
    }

    @PostMapping("/{id}/receive")
    public PurchaseOrderDto receive(@PathVariable Long id, @RequestBody ReceiveRequest body) {
        return service.receive(id, body);
    }
}