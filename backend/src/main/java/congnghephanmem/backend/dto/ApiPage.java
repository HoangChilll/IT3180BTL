package congnghephanmem.backend.dto;

import java.util.List;
import java.util.Map;
import org.springframework.data.domain.*;

public record ApiPage<T>(List<T> items, int page, int size, long totalItems, int totalPages) {
    public static Pageable request(Map<String,String> query, String sort) {
        try {
            int page = Integer.parseInt(query.getOrDefault("page","0"));
            int size = Integer.parseInt(query.getOrDefault("size","20"));
            return PageRequest.of(page,size,Sort.by(sort));
        } catch (IllegalArgumentException ex) { throw Input.bad("page/size"); }
    }

    public static <T> ApiPage<T> of(Page<T> result) {
        return new ApiPage<>(result.getContent(), result.getNumber(), result.getSize(),
                result.getTotalElements(), result.getTotalPages());
    }
}
