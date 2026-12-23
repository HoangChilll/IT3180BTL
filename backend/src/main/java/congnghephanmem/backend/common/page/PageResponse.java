package congnghephanmem.backend.common.page;

import java.util.List;
import org.springframework.data.domain.Page;

/**
 * Standard paginated response wrapper matching the API specification.
 */
public record PageResponse<T>(
        List<T> items,
        int page,
        int size,
        long totalElements,
        int totalPages
) {
    public static <T> PageResponse<T> from(Page<T> page) {
        return new PageResponse<>(
                page.getContent(),
                page.getNumber(),
                page.getSize(),
                page.getTotalElements(),
                page.getTotalPages()
        );
    }
}
