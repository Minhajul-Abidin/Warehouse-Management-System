package com.inventory.inventory_management.warehouse.dto;

/** On create or update send zoneId; zoneName is filled in on the way out. */
public record BinDto(Long id, String code, Long zoneId, String zoneName, String aisle, String rack, String shelf) {
}