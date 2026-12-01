package com.inventory.inventory_management.auth;

import com.inventory.inventory_management.user.dto.UserDto;
import com.inventory.inventory_management.user.entity.User;
import com.inventory.inventory_management.user.repository.UserRepository;
import java.util.Optional;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private final UserRepository users;
    private final PasswordEncoder encoder;
    private final JwtService jwt;

    public AuthService(UserRepository users, PasswordEncoder encoder, JwtService jwt) {
        this.users = users;
        this.encoder = encoder;
        this.jwt = jwt;
    }

    /** Empty when the email is unknown, the account is inactive or the password is wrong. */
    @Transactional(readOnly = true)
    public Optional<LoginResponse> login(LoginRequest in) {
        if (in == null || in.email() == null || in.password() == null) {
            return Optional.empty();
        }
        return users.findByEmail(in.email().trim().toLowerCase())
                .filter(User::isActive)
                .filter(u -> encoder.matches(in.password(), u.getPasswordHash()))
                .map(u -> {
                    JwtService.Token token = jwt.issue(u);
                    return new LoginResponse(token.value(), token.expiresAt(), toDto(u));
                });
    }

    @Transactional(readOnly = true)
    public Optional<UserDto> me(Long userId) {
        return users.findById(userId).filter(User::isActive).map(this::toDto);
    }

    private UserDto toDto(User u) {
        return new UserDto(u.getId(), u.getName(), u.getEmail(), u.getRole(), u.isActive());
    }
}
