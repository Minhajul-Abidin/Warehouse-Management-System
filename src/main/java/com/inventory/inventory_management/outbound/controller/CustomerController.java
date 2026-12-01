package com.inventory.inventory_management.outbound.controller;

import com.inventory.inventory_management.outbound.dto.CustomerDto;
import com.inventory.inventory_management.outbound.service.CustomerService;
import java.util.List;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/customers")
public class CustomerController {

    private final CustomerService service;

    public CustomerController(CustomerService service) {
        this.service = service;
    }

    @GetMapping
    public List<CustomerDto> all() {
        return service.findAll();
    }

    @GetMapping("/{id}")
    public CustomerDto one(@PathVariable Long id) {
        return service.get(id);
    }

    @PostMapping
    public CustomerDto create(@RequestBody CustomerDto body) {
        return service.create(body);
    }

    @PutMapping("/{id}")
    public CustomerDto update(@PathVariable Long id, @RequestBody CustomerDto body) {
        return service.update(id, body);
    }
}