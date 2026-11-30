package com.inventory.inventory_management.warehouse.controller;

import com.inventory.inventory_management.warehouse.dto.ZoneDto;
import com.inventory.inventory_management.warehouse.service.ZoneService;
import java.util.List;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/zones")
public class ZoneController {

    private final ZoneService service;

    public ZoneController(ZoneService service) {
        this.service = service;
    }

    @GetMapping
    public List<ZoneDto> all() {
        return service.findAll();
    }

    @GetMapping("/{id}")
    public ZoneDto one(@PathVariable Long id) {
        return service.get(id);
    }

    @PostMapping
    public ZoneDto create(@RequestBody ZoneDto body) {
        return service.create(body);
    }

    @PutMapping("/{id}")
    public ZoneDto update(@PathVariable Long id, @RequestBody ZoneDto body) {
        return service.update(id, body);
    }
}