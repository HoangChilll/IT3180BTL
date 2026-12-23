package congnghephanmem.backend.repository;

import congnghephanmem.backend.entity.User;

import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

import java.util.Optional;

public interface UserRepository
        extends JpaRepository<User, Long>,
                org.springframework.data.jpa.repository.JpaSpecificationExecutor<User> {

    Optional<User> findByUsername(String username);

    /** Khóa dòng tài khoản khi đăng nhập để các lần thử song song không làm sai bộ đếm. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("from User u where u.username = :username")
    Optional<User> lockByUsername(String username);

    /** Khóa dòng trước khi sửa: UPDATE ghi mọi cột nên sửa song song có thể ghi đè mật khẩu vừa đổi. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("from User u where u.id = :id")
    Optional<User> lockById(long id);

    boolean existsByUsername(String username);
}
