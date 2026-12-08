package congnghephanmem.backend.service;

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
}
