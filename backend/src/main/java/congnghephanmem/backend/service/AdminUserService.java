package congnghephanmem.backend.service;

import congnghephanmem.backend.dto.Input;
import org.springframework.security.crypto.password.Pbkdf2PasswordEncoder;

import congnghephanmem.backend.repository.DirectoryQueries;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class AdminUserService {
    private final DirectoryQueries db;

    public AdminUserService(DirectoryQueries db) {
        this.db = db;
    }

    private static final String SUMMARY = "id, username, full_name fullName, role_code roleCode, status";

    public Object users(Map<String,String> query) {
        String q = query.get("q"), role = query.get("roleCode"), status = query.get("status");
        return db.page("select " + SUMMARY + """
                 from users where (? is null or locate(?,username)>0 or locate(?,full_name)>0)
                 and (? is null or role_code=?) and (? is null or status=?)
                """, "id", query, q,q,q,role,role,status,status);
    }

    public Map<String,Object> detail(long id) {
        return db.one("select " + SUMMARY + ", email, phone, locked_reason lockedReason, created_at createdAt,"
                + " last_login_at lastLoginAt from users where id=?", id);
    }

    public Object create(Input input) {
        String password = input.text("initialPassword");
        if (password.length() < 8 || password.codePoints().noneMatch(Character::isLetter)
                || password.codePoints().noneMatch(Character::isDigit)) throw DirectoryQueries.bad("initialPassword");
        String hash = "{pbkdf2@SpringSecurity_v5_8}" +
                Pbkdf2PasswordEncoder.defaultsForSpringSecurity_v5_8().encode(password);
        long id = db.insert("""
                insert into users(username,password_hash,full_name,role_code,email,phone)
                values(?,?,?,?,?,?)
                """,input.text("username"), hash, input.text("fullName"), input.text("roleCode"),
                input.optional("email"),input.optional("phone"));
        return detail(id);
    }

    public Object edit(long id, Input input) {
        var fields = new java.util.LinkedHashMap<String,Object>();
        if (input.containsKey("fullName")) fields.put("full_name",input.text("fullName"));
        if (input.containsKey("roleCode")) fields.put("role_code",input.text("roleCode"));
        if (input.containsKey("email")) fields.put("email",input.optional("email"));
        if (input.containsKey("phone")) fields.put("phone",input.optional("phone"));
        db.patch("users",id,fields);
        return detail(id);
    }

    public Object status(long id, Input input) {
        String status = input.choice("status","ACTIVE","LOCKED");
        db.update("update users set status=?,locked_reason=? where id=?",status,
                status.equals("LOCKED") ? input.text("reason") : null,id);
        return detail(id);
    }
}
