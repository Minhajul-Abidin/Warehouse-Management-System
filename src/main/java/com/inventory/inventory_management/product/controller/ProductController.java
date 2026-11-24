package com.inventory.inventory_management.product.controller;

import com.inventory.inventory_management.product.dto.ProductDto;
import com.inventory.inventory_management.product.service.ProductService;
import java.util.List;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/products")
public class ProductController {

    private final ProductService service;

    public ProductController(ProductService service) {
        this.service = service;
    }

    @GetMapping
    public List<ProductDto> all() {
        return service.findAll();
    }

    @GetMapping("/{id}")
    public ProductDto one(@PathVariable Long id) {
        return service.get(id);
    }

    @PostMapping
    public ProductDto create(@RequestBody ProductDto body) {
        return service.create(body);
    }

    @PutMapping("/{id}")
    public ProductDto update(@PathVariable Long id, @RequestBody ProductDto body) {
        return service.update(id, body);
    }
}