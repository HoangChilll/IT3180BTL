package congnghephanmem.backend.security;

import congnghephanmem.backend.entity.User;
import congnghephanmem.backend.repository.UserRepository;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Đối chiếu phiên với bảng {@code users} ở mỗi request, để khóa tài khoản, đổi vai trò và đổi mật khẩu có hiệu lực
 * ngay thay vì chờ phiên hết hạn.
 *
 * <p>Khóa tạm do nhập sai mật khẩu ({@code locked_until}) chỉ chặn đăng nhập mới. Nếu cũng ngắt phiên đang mở thì
 * người ngoài chỉ cần nhập sai 5 lần là đẩy được cán bộ ra khỏi hệ thống.
 */
class StaffSessionFilter extends OncePerRequestFilter {
    private final UserRepository users;

    StaffSessionFilter(UserRepository users) {
        this.users = users;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        var authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null && authentication.getPrincipal() instanceof StaffPrincipal staff) {
            User user = users.findById(staff.id()).orElse(null);
            var context = SecurityContextHolder.createEmptyContext();
            if (user != null && "ACTIVE".equals(user.status) && user.passwordHash.equals(staff.passwordHash())) {
                context.setAuthentication(StaffPrincipal.authentication(user));
            } else {
                var session = request.getSession(false);
                if (session != null) {
                    session.invalidate();
                }
            }
            SecurityContextHolder.setContext(context);
        }
        chain.doFilter(request, response);
    }
}
