package congnghephanmem.backend.repository;

import congnghephanmem.backend.entity.Role;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RoleRepository extends JpaRepository<Role, String> {

    List<Role> findAllByOrderByNameAsc();
}
