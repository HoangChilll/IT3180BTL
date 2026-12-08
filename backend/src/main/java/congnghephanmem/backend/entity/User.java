package congnghephanmem.backend.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.LocalDateTime;
import org.hibernate.annotations.DynamicInsert;

@Entity
@Table(name = "users")
@DynamicInsert
public class User {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id", nullable = false)
    public Long id;

    @Column(name = "username", nullable = false, length = 50)
    public String username;

    @Column(name = "password_hash", nullable = false, length = 255)
    public String passwordHash;

    @Column(name = "full_name", nullable = false, length = 100)
    public String fullName;

    @Column(name = "role_code", nullable = false, length = 32)
    public String roleCode;

    @Column(name = "status", nullable = false, length = 10)
    public String status;

    @Column(name = "failed_attempts", nullable = false)
    public Short failedAttempts;

    @Column(name = "locked_until")
    public LocalDateTime lockedUntil;

    @Column(name = "locked_reason", length = 255)
    public String lockedReason;

    @Column(name = "email", length = 254)
    public String email;

    @Column(name = "phone", length = 20)
    public String phone;

    @Column(name = "created_at", nullable = false)
    public LocalDateTime createdAt;

    @Column(name = "last_login_at")
    public LocalDateTime lastLoginAt;
}
