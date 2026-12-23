package congnghephanmem.backend.security;

import congnghephanmem.backend.entity.User;
import java.io.Serializable;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;

/**
 * Cán bộ đang đăng nhập, lưu trong phiên phía máy chủ.
 *
 * <p>Giữ {@code passwordHash} tại lúc đăng nhập để {@link StaffSessionFilter} kết thúc các phiên cũ sau khi đổi mật
 * khẩu. Đối tượng này không bao giờ được trả ra API.
 */
public record StaffPrincipal(long id, String username, String passwordHash) implements Serializable {

    public static Authentication authentication(User user) {
        return UsernamePasswordAuthenticationToken.authenticated(
                new StaffPrincipal(user.id, user.username, user.passwordHash), null, Roles.authorities(user.roleCode));
    }

    /** Không để mã băm mật khẩu lọt vào log. */
    @Override
    public String toString() {
        return "StaffPrincipal[id=" + id + ", username=" + username + "]";
    }
}
