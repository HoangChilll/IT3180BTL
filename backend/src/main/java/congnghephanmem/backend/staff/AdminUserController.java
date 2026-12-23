package congnghephanmem.backend.staff;

import congnghephanmem.backend.common.page.PageResponse;
import congnghephanmem.backend.repository.RoleRepository;
import congnghephanmem.backend.staff.dto.UserDtos.CreateUserRequest;
import congnghephanmem.backend.staff.dto.UserDtos.ResetPasswordRequest;
import congnghephanmem.backend.staff.dto.UserDtos.RoleResponse;
import congnghephanmem.backend.staff.dto.UserDtos.UpdateUserRequest;
import congnghephanmem.backend.staff.dto.UserDtos.UpdateUserStatusRequest;
import congnghephanmem.backend.staff.dto.UserDtos.UserResponse;
import congnghephanmem.backend.staff.dto.UserDtos.UserSearchRequest;
import congnghephanmem.backend.staff.dto.UserDtos.UserSummaryResponse;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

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
    public List<RoleResponse> listRoles() {
        return roles.findAllByOrderByNameAsc().stream()
                .map(r -> new RoleResponse(r.code, r.name))
                .toList();
    }

    @GetMapping("/users")
    public PageResponse<UserSummaryResponse> listUsers(@Valid @ModelAttribute UserSearchRequest query) {
        return service.listUsers(query);
    }

    @GetMapping("/users/{id}")
    public UserResponse getUser(@PathVariable long id) {
        return service.getUser(id);
    }

    @PostMapping("/users")
    @ResponseStatus(HttpStatus.CREATED)
    public UserResponse createUser(@Valid @RequestBody CreateUserRequest input) {
        return service.createUser(input);
    }

    @PatchMapping("/users/{id}")
    public UserResponse updateUser(@PathVariable long id, @Valid @RequestBody UpdateUserRequest input) {
        return service.updateUser(id, input);
    }

    @PatchMapping("/users/{id}/status")
    public UserResponse updateStatus(
            @PathVariable long id, @Valid @RequestBody UpdateUserStatusRequest input) {
        return service.updateStatus(id, input);
    }

    @PostMapping("/users/{id}/password-reset")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void resetPassword(@PathVariable long id, @Valid @RequestBody ResetPasswordRequest input) {
        service.resetPassword(id, input);
    }
}
