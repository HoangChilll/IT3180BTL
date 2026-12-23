package congnghephanmem.backend.security;

import java.util.List;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;

/** Mã vai trò trong bảng {@code roles}. */
public final class Roles {
    /** Trưởng Ban quản trị. */
    public static final String ADMIN = "ADMIN";
    /** Kế toán. */
    public static final String ACCOUNTANT = "ACCOUNTANT";
    /** Thủ quỹ. */
    public static final String CASHIER = "CASHIER";
    /** Cán bộ dân cư. */
    public static final String RESIDENT_OFFICER = "RESIDENT_OFFICER";

    private Roles() {}

    public static List<GrantedAuthority> authorities(String roleCode) {
        return List.of(new SimpleGrantedAuthority("ROLE_" + roleCode));
    }
}
