package congnghephanmem.backend.controller;

import congnghephanmem.backend.repository.RoleRepository;
import congnghephanmem.backend.entity.Role;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.Map;
import congnghephanmem.backend.service.AdminUserService;
import org.springframework.http.HttpStatus;

@RestController
@RequestMapping("/admin")
public class AdminUserController {
    private final RoleRepository roles;

    private final AdminUserService service;

    public AdminUserController(RoleRepository roles, AdminUserService service) {
        this.service = service;
        this.roles = roles;
    }

    @GetMapping("/roles")
    public List<Role> roles() {
        return roles.findAllByOrderByNameAsc();
    }

    @GetMapping("/users")
    public Object users(@RequestParam Map<String, String> query) {
        return service.users(query);
    }

    @GetMapping("/users/{id}")
    public Object detail(@PathVariable long id) {
        return service.detail(id);
    }
}
