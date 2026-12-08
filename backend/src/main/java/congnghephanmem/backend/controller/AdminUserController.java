package congnghephanmem.backend.controller;

import congnghephanmem.backend.repository.RoleRepository;
import congnghephanmem.backend.entity.Role;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/admin")
public class AdminUserController {
    private final RoleRepository roles;

    public AdminUserController(RoleRepository roles) {
        this.roles = roles;
    }

    @GetMapping("/roles")
    public List<Role> roles() {
        return roles.findAllByOrderByNameAsc();
    }
}
