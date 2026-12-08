package congnghephanmem.backend.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

/** Preserves field presence for partial updates and validates JSON scalar types. */
public class Input extends LinkedHashMap<String,Object> {
    public String text(String key) {
        if (get(key) instanceof String value && !value.isBlank()) return value;
        throw bad(key);
    }

    public String optional(String key) {
        return get(key) == null ? null : text(key);
    }

    public String choice(String key, String... values) {
        String value = text(key);
        if (!Arrays.asList(values).contains(value)) throw bad(key);
        return value;
    }

    public LocalDate date(String key) {
        try { return LocalDate.parse(text(key)); }
        catch (DateTimeParseException ex) { throw bad(key); }
    }

    public long integer(String key) {
        if (get(key) instanceof Number n) {
            try { return new BigDecimal(n.toString()).longValueExact(); }
            catch (ArithmeticException ignored) { }
        }
        throw bad(key);
    }

    public BigDecimal decimal(String key) {
        if (get(key) instanceof Number n) return new BigDecimal(n.toString());
        throw bad(key);
    }

    private static Input object(String key, Object value) {
        if (!(value instanceof Map<?,?> map)) throw bad(key);
        Input input = new Input();
        map.forEach((k,v) -> input.put((String) k,v));
        return input;
    }

    public Input object(String key) { return object(key,get(key)); }

    public List<Input> objects(String key) {
        if (!(get(key) instanceof List<?> list)) throw bad(key);
        return list.stream().map(value -> object(key,value)).toList();
    }

    public static ResponseStatusException bad(String field) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST,"Invalid " + field);
    }
}
