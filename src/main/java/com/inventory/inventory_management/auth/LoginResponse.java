package com.inventory.inventory_management.auth;

import com.inventory.inventory_management.user.dto.UserDto;
import java.time.Instant;

public record LoginResponse(String token, Instant expiresAt, UserDto user) {
}
