package com.inventory.inventory_management.product.dto;

import java.math.BigDecimal;

/** What the API sends and receives for a product. On create, id is ignored. */
public record ProductDto(Long id, String sku, String name, String unit,
                         BigDecimal reorderLevel, Boolean active,
                         String category, BigDecimal price, BigDecimal costPrice) {}
