package congnghephanmem.backend.billing;

import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import jakarta.persistence.TypedQuery;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Component;

/** Truy vấn danh sách có bộ lọc tùy chọn và phân trang. */
@Component
class FilteredQuery {
    @PersistenceContext
    private EntityManager em;

    <T> Page<T> page(Class<T> type, Where where, String orderBy, Pageable pageable) {
        String from = " from " + type.getSimpleName() + " x" + where.jpql();
        TypedQuery<Long> count = em.createQuery("select count(x)" + from, Long.class);
        TypedQuery<T> rows = em.createQuery("select x" + from + " order by " + orderBy, type);
        where.params.forEach((name, value) -> {
            count.setParameter(name, value);
            rows.setParameter(name, value);
        });
        rows.setFirstResult((int) pageable.getOffset()).setMaxResults(pageable.getPageSize());
        return new PageImpl<>(rows.getResultList(), pageable, count.getSingleResult());
    }

    /** Điều kiện lọc tùy chọn: bỏ qua điều kiện khi giá trị lọc là {@code null} hoặc chuỗi rỗng. */
    static final class Where {
        private final List<String> clauses = new ArrayList<>();
        private final Map<String, Object> params = new LinkedHashMap<>();

        Where eq(String path, String param, Object value) {
            return add(path + " = :" + param, param, value);
        }

        Where contains(String path, String param, String value) {
            if (value == null || value.isBlank()) {
                return this;
            }
            String escaped = value.strip().toLowerCase(Locale.ROOT)
                    .replace("!", "!!").replace("%", "!%").replace("_", "!_");
            return add("lower(" + path + ") like :" + param + " escape '!'", param, "%" + escaped + "%");
        }

        Where add(String clause, String param, Object value) {
            if (value != null) {
                clauses.add(clause);
                params.put(param, value);
            }
            return this;
        }

        String jpql() {
            return clauses.isEmpty() ? "" : " where " + String.join(" and ", clauses);
        }
    }
}
