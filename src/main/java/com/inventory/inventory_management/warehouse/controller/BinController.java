package com.inventory.inventory_management.warehouse.controller;

import com.inventory.inventory_management.warehouse.dto.BinDto;
import com.inventory.inventory_management.warehouse.service.BinService;
import java.util.List;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/bins")
public class BinController {

    private final BinService service;

    public BinController(BinService service) {
        this.service = service;
    }

    @GetMapping
    public List<BinDto> all() {
        return service.findAll();
    }

    @GetMapping("/{id}")
    public BinDto one(@PathVariable Long id) {
        return service.get(id);
    }

    @PostMapping
    public BinDto create(@RequestBody BinDto body) {
        return service.create(body);
    }

    @PutMapping("/{id}")
    public BinDto update(@PathVariable Long id, @RequestBody BinDto body) {
        return service.update(id, body);
    }
}