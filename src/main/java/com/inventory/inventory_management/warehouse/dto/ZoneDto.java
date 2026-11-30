package com.inventory.inventory_management.warehouse.dto;

import com.inventory.inventory_management.warehouse.entity.ZoneType;

public record ZoneDto(Long id, String name, ZoneType type) {
}