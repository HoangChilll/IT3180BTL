package congnghephanmem.backend.service;

import congnghephanmem.backend.dto.Input;
import congnghephanmem.backend.repository.DirectoryQueries;
import static congnghephanmem.backend.repository.DirectoryQueries.bad;
import java.security.Principal;
import java.time.LocalDate;
import java.util.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class ResidencyService {
    private final DirectoryQueries db;

    public ResidencyService(DirectoryQueries db) { this.db = db; }

    private static final String APARTMENT = """
            select a.id,a.code,a.floor,a.area,a.apartment_type apartmentType,a.status,
              (select resident_name from representative_history r where r.apartment_id=a.id
               and effective_date<=current_date and (end_date is null or end_date>current_date)) representativeName,
              (select count(*) from household_books b join household_memberships m on m.household_book_id=b.id
               where b.apartment_id=a.id and m.from_date<=current_date
               and (m.to_date is null or m.to_date>current_date)) residentCount
            """;

    public Object apartments(Map<String,String> query) {
        String code=query.get("code"), floor=query.get("floor"), type=query.get("apartmentType"), status=query.get("status");
        return db.page(APARTMENT + """
                 from apartments a where (? is null or locate(?,a.code)>0) and (? is null or a.floor=?)
                 and (? is null or a.apartment_type=?) and (? is null or a.status=?)
                ""","a.code,a.id",query,code,code,floor,floor,type,type,status,status);
    }

    public Map<String,Object> apartment(long id) {
        return db.one(APARTMENT + ",a.notes,a.created_at createdAt from apartments a where a.id=?",id);
    }

    public Object createApartment(Input input) {
        long id=db.insert("""
                insert into apartments(code,floor,area,apartment_type,status,notes) values(?,?,?,?,?,?)
                """,input.text("code"),input.integer("floor"),input.decimal("area"),input.text("apartmentType"),
                input.containsKey("status") ? input.text("status") : "VACANT",input.optional("notes"));
        return apartment(id);
    }

    public Object editApartment(long id, Input input) {
        var fields = new LinkedHashMap<String,Object>();
        if (input.containsKey("code")) fields.put("code",input.text("code"));
        if (input.containsKey("floor")) fields.put("floor",input.integer("floor"));
        if (input.containsKey("area")) fields.put("area",input.decimal("area"));
        if (input.containsKey("apartmentType")) fields.put("apartment_type",input.text("apartmentType"));
        if (input.containsKey("status")) fields.put("status",input.text("status"));
        if (input.containsKey("notes")) fields.put("notes",input.optional("notes"));
        db.patch("apartments",id,fields);
        return apartment(id);
    }

    private static final String BOOK = """
            select id,book_no bookNo,apartment_id apartmentId,issued_on issuedOn,
                   closed_on closedOn,source_book_id sourceBookId from household_books
            """;

    public Object books(long id, Map<String,String> query) {
        db.one("select id from apartments where id=?",id);
        return db.page(BOOK + " where apartment_id=?","issued_on desc,id desc",query,id);
    }
}
