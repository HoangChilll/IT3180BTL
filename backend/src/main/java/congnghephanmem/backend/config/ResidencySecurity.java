package congnghephanmem.backend.config;

import congnghephanmem.backend.repository.UserRepository;
import java.time.LocalDateTime;
import org.springframework.context.annotation.*;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.userdetails.*;
import org.springframework.security.crypto.factory.PasswordEncoderFactories;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.http.HttpMethod;

@Configuration
public class ResidencySecurity {
    @Bean
    UserDetailsService staffAccounts(UserRepository users) {
        return username -> {
            var account = users.findByUsername(username).orElseThrow(() -> new UsernameNotFoundException(username));
            return User.withUsername(account.username).password(account.passwordHash)
                    .roles(account.roleCode)
                    .accountLocked(!"ACTIVE".equals(account.status) || (account.lockedUntil != null
                            && account.lockedUntil.isAfter(LocalDateTime.now()))).build();
        };
    }

    @Bean
    PasswordEncoder passwordEncoder() { return PasswordEncoderFactories.createDelegatingPasswordEncoder(); }

    @Bean
    SecurityFilterChain residencyFilterChain(HttpSecurity http) throws Exception {
        return http.securityMatcher("/admin/**","/apartments/**","/household-books/**","/residents/**",
                        "/residency-events/**","/residency-reports/**")
                .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .csrf(csrf -> csrf.disable())
                .authorizeHttpRequests(auth -> auth.requestMatchers("/admin/**").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.GET,"/apartments","/apartments/{id}")
                        .hasAnyRole("ADMIN","RESIDENT_OFFICER","ACCOUNTANT")
                        .anyRequest().hasAnyRole("ADMIN","RESIDENT_OFFICER"))
                .httpBasic(Customizer.withDefaults()).build();
    }
}
