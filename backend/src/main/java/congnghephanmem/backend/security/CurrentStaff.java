package congnghephanmem.backend.security;

import congnghephanmem.backend.common.error.ApiException;
import java.util.Optional;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

/** Cán bộ đang gọi API. Mọi phân hệ lấy "người thao tác" từ đây, không nhận từ header hay body của request. */
@Component
public class CurrentStaff {

    public Optional<Long> findId() {
        var authentication = SecurityContextHolder.getContext().getAuthentication();
        return authentication != null && authentication.getPrincipal() instanceof StaffPrincipal staff
                ? Optional.of(staff.id())
                : Optional.empty();
    }

    public long id() {
        return findId().orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHENTICATED",
                "Bạn cần đăng nhập để thực hiện thao tác này"));
    }
}
