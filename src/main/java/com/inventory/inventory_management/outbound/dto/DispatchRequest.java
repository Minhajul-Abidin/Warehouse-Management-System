package com.inventory.inventory_management.outbound.dto;

public record DispatchRequest(String carrier, String trackingNumber, Long userId) {
}