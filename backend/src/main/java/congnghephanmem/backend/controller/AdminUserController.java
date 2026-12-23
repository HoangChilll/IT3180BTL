package congnghephanmem.backend.controller;

import congnghephanmem.backend.dto.ApiPage;
import congnghephanmem.backend.dto.request.*;
import congnghephanmem.backend.dto.response.*;
import congnghephanmem.backend.repository.RoleRepository;
import congnghephanmem.backend.service.AdminUserService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/admin")
public class AdminUserController {
    private final RoleRepository roles;

    private final AdminUserService service;

    public AdminUserController(RoleRepository roles, AdminUserService service) {
        this.service = service;
        this.roles = roles;
    }

    @GetMapping("/roles")
    public List<RoleResponse> roles() {
        return roles.findAllByOrderByNameAsc().stream()
                .map(r -> new RoleResponse(r.code, r.name))
                .toList();
    }

    @GetMapping("/users")
    public ApiPage<UserSummaryResponse> users(@Valid @ModelAttribute UserSearchRequest query) {
        return service.users(query);
    }

    @GetMapping("/users/{id}")
    public UserResponse detail(@PathVariable long id) {
        return service.detail(id);
    }

    @PostMapping("/users")
    @ResponseStatus(HttpStatus.CREATED)
    public UserResponse create(@Valid @RequestBody CreateUserRequest input) {
        return service.create(input);
    }

    @PatchMapping("/users/{id}")
    public UserResponse edit(@PathVariable long id, @Valid @RequestBody UpdateUserRequest input) {
        return service.edit(id, input);
    }

    @PatchMapping("/users/{id}/status")
    public UserResponse status(
            @PathVariable long id, @Valid @RequestBody UpdateUserStatusRequest input) {
        return service.status(id, input);
    }

    @PostMapping("/users/{id}/password-reset")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void resetPassword(@PathVariable long id, @Valid @RequestBody ResetPasswordRequest input) {
        service.resetPassword(id, input);
    }
}
