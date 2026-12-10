package congnghephanmem.backend.repository;

import org.springframework.data.jpa.domain.Specification;

import java.util.Locale;

public final class Filters {
    private Filters() {}

    public static <T> Specification<T> equal(String field, Object value) {
        return (root, query, cb) -> value == null ? null : cb.equal(root.get(field), value);
    }

    public static <T> Specification<T> contains(String value, String... fields) {
        return (root, query, cb) -> {
            if (value == null || value.isBlank()) return null;
            var predicate = cb.disjunction();
            for (String field : fields) {
                predicate =
                        cb.or(
                                predicate,
                                cb.gt(
                                        cb.locate(
                                                cb.lower(root.get(field)),
                                                value.toLowerCase(Locale.ROOT)),
                                        0));
            }
            return predicate;
        };
    }
}
