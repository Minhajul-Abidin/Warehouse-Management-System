package com.inventory.inventory_management.inbound.controller;

import com.inventory.inventory_management.inbound.dto.SupplierDto;
import com.inventory.inventory_management.inbound.service.SupplierService;
import java.util.List;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/suppliers")
public class SupplierController {

    private final SupplierService service;

    public SupplierController(SupplierService service) {
        this.service = service;
    }

    @GetMapping
    public List<SupplierDto> all() {
        return service.findAll();
    }

    @GetMapping("/{id}")
    public SupplierDto one(@PathVariable Long id) {
        return service.get(id);
    }

    @PostMapping
    public SupplierDto create(@RequestBody SupplierDto body) {
        return service.create(body);
    }

    @PutMapping("/{id}")
    public SupplierDto update(@PathVariable Long id, @RequestBody SupplierDto body) {
        return service.update(id, body);
    }
}