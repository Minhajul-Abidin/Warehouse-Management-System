package com.inventory.inventory_management.user.service;

import com.inventory.inventory_management.user.dto.UserDto;
import com.inventory.inventory_management.user.repository.UserRepository;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UserService {

    private final UserRepository repo;

    public UserService(UserRepository repo) {
        this.repo = repo;
    }

    @Transactional(readOnly = true)
    public List<UserDto> findAll() {
        return repo.findAll().stream()
                .map(u -> new UserDto(u.getId(), u.getName(), u.getEmail(), u.getRole(), u.isActive()))
                .toList();
    }
}