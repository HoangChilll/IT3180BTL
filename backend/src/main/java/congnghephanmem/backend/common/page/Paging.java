package congnghephanmem.backend.common.page;

import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

/** Tham số phân trang chung: {@code page} từ 0, {@code size} mặc định 20 và tối đa 100. */
public final class Paging {
    public static final int DEFAULT_SIZE = 20;
    public static final int MAX_SIZE = 100;

    private Paging() {}

    /** Đưa tham số ngoài khoảng về giới hạn gần nhất. Số trang được chặn để offset không tràn {@code int}. */
    public static Pageable of(int page, int size) {
        int safeSize = Math.min(MAX_SIZE, Math.max(1, size));
        int safePage = Math.min(Math.max(0, page), Integer.MAX_VALUE / safeSize - 1);
        return PageRequest.of(safePage, safeSize);
    }

    /** Như {@link #of(int, int)}, nhận {@code null} khi client không gửi tham số và sắp xếp theo một trường. */
    public static Pageable sortedBy(String field, Integer page, Integer size) {
        PageRequest request = (PageRequest) of(page == null ? 0 : page, size == null ? DEFAULT_SIZE : size);
        return request.withSort(Sort.by(field));
    }
}
