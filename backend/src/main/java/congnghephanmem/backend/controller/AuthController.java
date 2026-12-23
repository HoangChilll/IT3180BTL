package congnghephanmem.backend.controller;

import congnghephanmem.backend.dto.request.ChangePasswordRequest;
import congnghephanmem.backend.dto.request.LoginRequest;
import congnghephanmem.backend.dto.response.SessionResponse;
import congnghephanmem.backend.entity.User;
import congnghephanmem.backend.security.CurrentStaff;
import congnghephanmem.backend.security.StaffPrincipal;
import congnghephanmem.backend.service.AuthService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** UC001: đăng nhập, đăng xuất và đổi mật khẩu. */
@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {
    private final AuthService auth;
    private final CurrentStaff currentStaff;
    private final SecurityContextRepository contexts;

    public AuthController(AuthService auth, CurrentStaff currentStaff, SecurityContextRepository contexts) {
        this.auth = auth;
        this.currentStaff = currentStaff;
        this.contexts = contexts;
    }

    @PostMapping("/login")
    public SessionResponse login(
            @Valid @RequestBody LoginRequest input, HttpServletRequest request, HttpServletResponse response) {
        User user = auth.authenticate(input);
        startSession(user, request, response);
        return AuthService.view(user);
    }

    @GetMapping("/me")
    public SessionResponse me() {
        return auth.session(currentStaff.id());
    }

    /** Các phiên khác của tài khoản bị kết thúc; phiên đang dùng được cấp lại. */
    @PostMapping("/change-password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void changePassword(@Valid @RequestBody ChangePasswordRequest input, HttpServletRequest request,
            HttpServletResponse response) {
        startSession(auth.changePassword(currentStaff.id(), input), request, response);
    }

    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void logout(HttpServletRequest request) {
        endSession(request);
    }

    /** Luôn cấp mã phiên mới để mã phiên biết trước khi đăng nhập không dùng được (session fixation). */
    private void startSession(User user, HttpServletRequest request, HttpServletResponse response) {
        endSession(request);
        var context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(StaffPrincipal.authentication(user));
        SecurityContextHolder.setContext(context);
        contexts.saveContext(context, request, response);
    }

    private static void endSession(HttpServletRequest request) {
        var session = request.getSession(false);
        if (session != null) {
            session.invalidate();
        }
        SecurityContextHolder.clearContext();
    }
}
