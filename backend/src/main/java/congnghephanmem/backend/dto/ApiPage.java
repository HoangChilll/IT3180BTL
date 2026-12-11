package congnghephanmem.backend.dto;

import org.springframework.data.domain.*;

import java.util.List;

public record ApiPage<T>(List<T> items, int page, int size, long totalElements, int totalPages) {
    public static Pageable request(Integer page, Integer size, String sort) {
        // Tối đa 100 bản ghi mỗi trang như các phân hệ khác
        return PageRequest.of(page == null ? 0 : page, size == null ? 20 : Math.min(size, 100), Sort.by(sort));
    }

    public static <T> ApiPage<T> of(Page<T> result) {
        return new ApiPage<>(
                result.getContent(),
                result.getNumber(),
                result.getSize(),
                result.getTotalElements(),
                result.getTotalPages());
    }
}
