package com.inventory.inventory_management.user.dto;

import com.inventory.inventory_management.user.entity.UserRole;

/** Deliberately has no password field, so the hash can never leak. */
public record UserDto(Long id, String name, String email, UserRole role, boolean active) {
}