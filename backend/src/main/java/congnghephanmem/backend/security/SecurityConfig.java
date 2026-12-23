package congnghephanmem.backend.security;

import static congnghephanmem.backend.security.Roles.ACCOUNTANT;
import static congnghephanmem.backend.security.Roles.ADMIN;
import static congnghephanmem.backend.security.Roles.CASHIER;
import static congnghephanmem.backend.security.Roles.RESIDENT_OFFICER;
import static org.springframework.http.HttpMethod.GET;
import static org.springframework.http.HttpMethod.POST;

import congnghephanmem.backend.common.error.ErrorResponse;
import congnghephanmem.backend.repository.UserRepository;
import jakarta.servlet.DispatcherType;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.crypto.password.DelegatingPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.crypto.password.Pbkdf2PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.AnonymousAuthenticationFilter;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;
import tools.jackson.databind.ObjectMapper;

/**
 * Xác thực bằng phiên phía máy chủ và phân quyền API theo vai trò.
 *
 * <p>Ma trận quyền theo sơ đồ use case {@code docs/03}, {@code docs/04}, {@code docs/05} và trùng với menu của giao
 * diện ({@code ui/src/lib/permissions.ts}). API không có trong danh sách bị từ chối, nên thêm API mới phải khai báo
 * quyền tại đây.
 */
@Configuration(proxyBeanMethods = false)
public class SecurityConfig {
    private static final String PBKDF2 = "pbkdf2@SpringSecurity_v5_8";

    @Bean
    SecurityFilterChain apiSecurity(
            HttpSecurity http, UserRepository users, SecurityContextRepository contexts, ObjectMapper json) {
        return http
                // Cookie phiên đặt SameSite=Strict (application.yaml) nên trang khác không gửi kèm được phiên.
                .csrf(AbstractHttpConfigurer::disable)
                .formLogin(AbstractHttpConfigurer::disable)
                .httpBasic(AbstractHttpConfigurer::disable)
                .logout(AbstractHttpConfigurer::disable)
                .requestCache(AbstractHttpConfigurer::disable)
                .securityContext(c -> c.securityContextRepository(contexts))
                .addFilterBefore(new StaffSessionFilter(users), AnonymousAuthenticationFilter.class)
                .exceptionHandling(e -> e
                        .authenticationEntryPoint((request, response, ex) -> write(json, response,
                                HttpStatus.UNAUTHORIZED, "UNAUTHENTICATED",
                                "Bạn chưa đăng nhập hoặc phiên làm việc đã kết thúc"))
                        .accessDeniedHandler((request, response, ex) -> write(json, response,
                                HttpStatus.FORBIDDEN, "FORBIDDEN",
                                "Vai trò của bạn không được phép thực hiện thao tác này")))
                .authorizeHttpRequests(a -> a
                        .dispatcherTypeMatchers(DispatcherType.ERROR).permitAll()
                        .requestMatchers(GET, "/api/v1/health").permitAll()
                        .requestMatchers(POST, "/api/v1/auth/login", "/api/v1/auth/logout").permitAll()
                        .requestMatchers("/api/v1/auth/**").authenticated()

                        // A01–A06
                        .requestMatchers("/api/v1/admin/**").hasRole(ADMIN)

                        // A07, A08: mọi vai trò cần tra căn hộ để làm nghiệp vụ của mình
                        .requestMatchers(GET, "/api/v1/apartments", "/api/v1/apartments/{id}").authenticated()
                        // A09–A26: hồ sơ căn hộ, sổ hộ và dữ liệu cá nhân của cư dân
                        .requestMatchers("/api/v1/apartments/**", "/api/v1/household-books/**",
                                "/api/v1/residents/**", "/api/v1/residency-events/**",
                                "/api/v1/residency-reports/**").hasAnyRole(ADMIN, RESIDENT_OFFICER)

                        // B03, B04: thủ quỹ chọn đợt đóng góp khi lập phiếu thu
                        .requestMatchers(GET, "/api/v1/donation-campaigns/**")
                                .hasAnyRole(ADMIN, ACCOUNTANT, CASHIER)
                        // B01–B10, V2-B05–V2-B08
                        .requestMatchers("/api/v1/fee-rates/**", "/api/v1/donation-campaigns/**",
                                "/api/v1/fee-invoices/**", "/api/v1/fee-statements/**",
                                "/api/v1/utility-bills/**").hasAnyRole(ADMIN, ACCOUNTANT)
                        // V2-B01–V2-B04
                        .requestMatchers("/api/v1/vehicles/**").hasAnyRole(ADMIN, ACCOUNTANT, RESIDENT_OFFICER)

                        // C01–C05
                        .requestMatchers("/api/v1/debts/**", "/api/v1/receipts/**")
                                .hasAnyRole(ADMIN, ACCOUNTANT, CASHIER)
                        // C06–C08
                        .requestMatchers("/api/v1/reports/**").hasAnyRole(ADMIN, ACCOUNTANT)

                        .anyRequest().denyAll())
                .build();
    }

    @Bean
    SecurityContextRepository securityContextRepository() {
        return new HttpSessionSecurityContextRepository();
    }

    /** Giữ định dạng PBKDF2 mà A04 đã dùng để mật khẩu của các tài khoản hiện có vẫn đăng nhập được. */
    @Bean
    PasswordEncoder passwordEncoder() {
        var encoder = new DelegatingPasswordEncoder(PBKDF2,
                Map.of(PBKDF2, Pbkdf2PasswordEncoder.defaultsForSpringSecurity_v5_8()));
        // Giá trị không đúng định dạng (tài khoản mẫu chưa đặt mật khẩu) thì không khớp mật khẩu nào, thay vì ném lỗi.
        encoder.setDefaultPasswordEncoderForMatches(new PasswordEncoder() {
            @Override
            public String encode(CharSequence rawPassword) {
                throw new UnsupportedOperationException();
            }

            @Override
            public boolean matches(CharSequence rawPassword, String encodedPassword) {
                return false;
            }
        });
        return encoder;
    }

    private static void write(ObjectMapper json, HttpServletResponse response, HttpStatus status, String code,
            String message) throws IOException {
        response.setStatus(status.value());
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.setCharacterEncoding(StandardCharsets.UTF_8.name());
        json.writeValue(response.getOutputStream(), new ErrorResponse(code, message, status.value()));
    }
}
