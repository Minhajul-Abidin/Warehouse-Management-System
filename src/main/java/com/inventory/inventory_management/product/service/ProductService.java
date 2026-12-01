package com.inventory.inventory_management.product.service;

import com.inventory.inventory_management.common.BusinessException;
import com.inventory.inventory_management.common.NotFoundException;
import com.inventory.inventory_management.product.dto.ProductDto;
import com.inventory.inventory_management.product.entity.Product;
import com.inventory.inventory_management.product.repository.ProductRepository;
import java.math.BigDecimal;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ProductService {

    private final ProductRepository repo;

    public ProductService(ProductRepository repo) {
        this.repo = repo;
    }

    @Transactional(readOnly = true)
    public List<ProductDto> findAll() {
        return repo.findAll().stream().map(this::toDto).toList();
    }

    @Transactional(readOnly = true)
    public ProductDto get(Long id) {
        return toDto(find(id));
    }

    @Transactional
    public ProductDto create(ProductDto in) {
        validate(in);
        if (repo.findBySku(in.sku().trim()).isPresent()) {
            throw new BusinessException("A product with SKU " + in.sku().trim() + " already exists");
        }
        Product p = new Product();
        apply(p, in);
        return toDto(repo.save(p));
    }

    @Transactional
    public ProductDto update(Long id, ProductDto in) {
        validate(in);
        Product p = find(id);
        repo.findBySku(in.sku().trim()).ifPresent(other -> {
            if (!other.getId().equals(id)) {
                throw new BusinessException("A product with SKU " + in.sku().trim() + " already exists");
            }
        });
        apply(p, in);
        return toDto(repo.save(p));
    }

    private Product find(Long id) {
        return repo.findById(id).orElseThrow(() -> new NotFoundException("Product", id));
    }

    private void validate(ProductDto in) {
        if (in.sku() == null || in.sku().isBlank()) {
            throw new BusinessException("SKU is required");
        }
        if (in.name() == null || in.name().isBlank()) {
            throw new BusinessException("Name is required");
        }
        if (in.reorderLevel() != null && in.reorderLevel().signum() < 0) {
            throw new BusinessException("Reorder level can't be negative");
        }
        if (in.price() != null && in.price().signum() < 0) {
            throw new BusinessException("Price can't be negative");
        }
        if (in.costPrice() != null && in.costPrice().signum() < 0) {
            throw new BusinessException("Cost price can't be negative");
        }
    }

    private void apply(Product p, ProductDto in) {
        p.setSku(in.sku().trim());
        p.setName(in.name().trim());
        p.setUnit(in.unit() == null || in.unit().isBlank() ? "PCS" : in.unit().trim().toUpperCase());
        p.setReorderLevel(in.reorderLevel() == null ? BigDecimal.ZERO : in.reorderLevel());
        p.setActive(in.active() == null || in.active());
        p.setCategory(in.category() == null || in.category().isBlank() ? null : in.category().trim());
        p.setPrice(in.price() == null ? BigDecimal.ZERO : in.price());
        // not sent = keep what is stored (so older clients can't wipe it)
        if (in.costPrice() != null) {
            p.setCostPrice(in.costPrice());
        }
    }

    private ProductDto toDto(Product p) {
        return new ProductDto(p.getId(), p.getSku(), p.getName(), p.getUnit(),
                p.getReorderLevel(), p.isActive(), p.getCategory(), p.getPrice(), p.getCostPrice());
    }
}
