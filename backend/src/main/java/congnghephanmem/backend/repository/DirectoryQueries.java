package congnghephanmem.backend.repository;

import java.sql.Date;
import java.sql.Timestamp;
import java.time.LocalDate;
import java.util.*;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import org.springframework.web.server.ResponseStatusException;

@Repository
public class DirectoryQueries {
    private final JdbcTemplate jdbc;

    public DirectoryQueries(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public List<Map<String,Object>> rows(String sql, Object... args) {
        var rows = jdbc.queryForList(sql, args);
        for (var row : rows) {
            row.replaceAll((key, value) -> {
                if (value instanceof Date date) return date.toLocalDate();
                if (value instanceof Timestamp time) return time.toLocalDateTime();
                return value;
            });
        }
        return rows;
    }

    public Map<String,Object> one(String sql, Object... args) {
        return rows(sql, args).stream().findFirst().orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, "Record not found"));
    }

    public Map<String,Object> page(String sql, String order, Map<String,String> query, Object... args) {
        int page = number(query, "page", 0);
        int size = number(query, "size", 20);
        if (size < 1) throw bad("size");
        List<Object> parameters = new ArrayList<>(Arrays.asList(args));
        parameters.add(size);
        parameters.add((long) page * size);
        long total = jdbc.queryForObject("select count(*) from (" + sql + ") filtered", Long.class, args);
        return Map.of("items", rows(sql + " order by " + order + " limit ? offset ?", parameters.toArray()),
                "page", page, "size", size, "totalItems", total, "totalPages", (total + size - 1) / size);
    }

    private int number(Map<String,String> query, String key, int fallback) {
        try {
            int value = Integer.parseInt(query.getOrDefault(key, Integer.toString(fallback)));
            if (value >= 0) return value;
        } catch (NumberFormatException ignored) { }
        throw bad(key);
    }

    public static ResponseStatusException bad(String field) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid " + field);
    }

    public int update(String sql, Object... args) {
        try { return jdbc.update(sql, args); }
        catch (org.springframework.dao.DuplicateKeyException ex) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Duplicate record", ex);
        } catch (DataIntegrityViolationException ex) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid record", ex);
        }
    }

    /** The caller holds a transaction so LAST_INSERT_ID uses the same connection. */
    public long insert(String sql, Object... args) {
        update(sql,args);
        return jdbc.queryForObject("select last_insert_id()", Long.class);
    }

    public void patch(String table, long id, Map<String,Object> changes) {
        if (changes.isEmpty()) return;
        var values = new ArrayList<>(changes.values());
        values.add(id);
        String assignments = String.join("=?, ",changes.keySet()) + "=?";
        update("update " + table + " set " + assignments + " where id=?",values.toArray());
    }
}
