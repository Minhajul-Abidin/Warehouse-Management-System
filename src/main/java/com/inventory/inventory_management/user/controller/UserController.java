package com.inventory.inventory_management.user.controller;

import com.inventory.inventory_management.user.dto.UserDto;
import com.inventory.inventory_management.user.service.UserService;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService service;

    public UserController(UserService service) {
        this.service = service;
    }

    @GetMapping
    public List<UserDto> all() {
        return service.findAll();
    }
}
