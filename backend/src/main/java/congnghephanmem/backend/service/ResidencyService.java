package congnghephanmem.backend.service;

import congnghephanmem.backend.entity.*;
import congnghephanmem.backend.repository.*;
import congnghephanmem.backend.dto.*;
import congnghephanmem.backend.dto.ResidencyViews.*;
import java.time.*;
import java.util.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import static congnghephanmem.backend.dto.Input.bad;

@Service
@Transactional
public class ResidencyService {
    private final ApartmentRepository apartments;
    private final HouseholdBookRepository books;
    private final HouseholdMembershipRepository members;
    private final RepresentativeHistoryRepository representatives;
    private final ResidentRepository residents;
    private final ResidencyEventRepository events;
    private final UserRepository users;

    public ResidencyService(ApartmentRepository apartments,HouseholdBookRepository books,HouseholdMembershipRepository members,
                            RepresentativeHistoryRepository representatives,ResidentRepository residents,ResidencyEventRepository events,
                            UserRepository users) {
        this.apartments=apartments;
        this.books=books;
        this.members=members;
        this.representatives=representatives;
        this.residents=residents;
        this.events=events;
        this.users=users;
    }

    private ApartmentRow row(Apartment a) {
        var day=LocalDate.now();
        return new ApartmentRow(a.id,a.code,a.floor,a.area,a.apartmentType,a.status,
                representatives.at(a.id,day).map(r -> r.residentName).orElse(null),members.countAt(a.id,day));
    }

    @Transactional(readOnly=true)
    public ApiPage<ApartmentRow> apartments(Map<String,String> query) {
        Short floor=null;
        if (query.containsKey("floor")) {
            try { floor=Short.valueOf(query.get("floor")); }
            catch (NumberFormatException ex) { throw bad("floor"); }
        }
        var filter=Filters.<Apartment>contains(query.get("code"),"code").and(Filters.equal("floor",floor))
                .and(Filters.equal("apartmentType",query.get("apartmentType"))).and(Filters.equal("status",query.get("status")));
        return ApiPage.of(apartments.findAll(filter,ApiPage.request(query,"code")).map(this::row));
    }

    public ApartmentDetail apartment(long id) {
        var a=apartments.findById(id).orElseThrow();
        var row=row(a);
        return new ApartmentDetail(a.id,a.code,a.floor,a.area,a.apartmentType,a.status,row.representativeName(),
                row.residentCount(),a.notes,a.createdAt);
    }

    private void applyApartment(Apartment a,Input input,boolean create) {
        if (create || input.containsKey("code")) a.code=input.text("code");
        if (create || input.containsKey("floor")) {
            long floor=input.integer("floor");
            if (floor<1 || floor>30) throw bad("floor");
            a.floor=(short)floor;
        }
        if (create || input.containsKey("area")) {
            a.area=input.decimal("area");
            if (a.area.doubleValue()<30 || a.area.doubleValue()>250) throw bad("area");
        }
        if (create || input.containsKey("apartmentType")) a.apartmentType=input.choice("apartmentType","1PN","2PN","3PN","Penthouse");
        if (input.containsKey("status")) a.status=input.choice("status","VACANT","OCCUPIED");
        if (input.containsKey("notes")) a.notes=input.optional("notes");
    }

    public ApartmentDetail createApartment(Input input) {
        var a=new Apartment();
        a.status="VACANT";
        a.createdAt=LocalDateTime.now();
        applyApartment(a,input,true);
        return apartment(apartments.save(a).id);
    }

    public ApartmentDetail editApartment(long id,Input input) {
        applyApartment(apartments.findById(id).orElseThrow(),input,false);
        return apartment(id);
    }

    public ApiPage<BookRow> books(long id,Map<String,String> query) {
        if (!apartments.existsById(id)) throw new NoSuchElementException();
        return ApiPage.of(books.findByApartmentId(id,ApiPage.request(query,"id")).map(BookRow::of));
    }

    public BookDetail book(long id,LocalDate asOf) {
        var b=books.findById(id).orElseThrow();
        LocalDate day=asOf==null ? LocalDate.now() : asOf;
        boolean live=!day.isBefore(b.issuedOn) && (b.closedOn==null || day.isBefore(b.closedOn));
        return new BookDetail(b.id,b.bookNo,b.apartmentId,b.issuedOn,b.closedOn,b.sourceBookId,day,
                live ? representatives.at(b.apartmentId,day).map(Representative::of).orElse(null) : null,
                live ? members.membersAt(id,day) : List.of());
    }

    @org.springframework.beans.factory.annotation.Value("${residency.audit-user-id}")
    private long auditUserId;

    private long actor() {
        if (!users.existsById(auditUserId)) throw new org.springframework.web.server.ResponseStatusException(
                org.springframework.http.HttpStatus.SERVICE_UNAVAILABLE,"Configure RESIDENCY_AUDIT_USER_ID with an existing staff ID");
        return auditUserId;
    }

    private RepresentativeHistory registerRepresentative(long apartment,LocalDate day,Input input,long actor) {
        var rep=new RepresentativeHistory();
        rep.apartmentId=apartment;
        rep.effectiveDate=day;
        rep.residentName=input.text("residentName");
        rep.cccd=input.text("cccd");
        rep.phone=input.text("phone");
        rep.note=input.optional("note");
        rep.updatedBy=actor;
        return representatives.save(rep);
    }

    private HouseholdBook openBook(long apartment,String number,LocalDate day,Long source,Input rep,long actor) {
        apartments.lockById(apartment).orElseThrow();
        if (books.findByActiveApartmentId(apartment).isPresent() || books.existsByApartmentIdAndClosedOnAfter(apartment,day))
            throw bad("overlapping household books");
        var b=new HouseholdBook();
        b.apartmentId=apartment;
        b.bookNo=number;
        b.issuedOn=day;
        b.sourceBookId=source;
        b.createdBy=actor;
        books.save(b);
        registerRepresentative(apartment,day,rep,actor);
        return b;
    }

    public BookDetail createBook(long id,Input input) {
        var day=input.date("issuedOn");
        var b=openBook(id,input.text("bookNo"),day,null,input.object("representative"),actor());
        return book(b.id,day);
    }

    public BookDetail editBook(long id,Input input) {
        var b=books.lockById(id).orElseThrow();
        apartments.lockById(b.apartmentId).orElseThrow();
        if (input.containsKey("bookNo")) b.bookNo=input.text("bookNo");
        if (input.containsKey("issuedOn")) {
            var next=input.date("issuedOn");
            if (members.existsByHouseholdBookIdAndFromDateBefore(id,next)) throw bad("issuedOn");
            if (next.isAfter(b.issuedOn) && representatives.at(b.apartmentId,b.issuedOn).isPresent())
                throw bad("issuedOn after first representative");
            b.issuedOn=next;
        }
        if (input.containsKey("closedOn")) {
            var next=input.date("closedOn");
            if (!next.isAfter(b.issuedOn) || (b.closedOn!=null && !next.equals(b.closedOn))
                    || members.existsByHouseholdBookIdAndToDateIsNull(id) || members.existsByHouseholdBookIdAndToDateAfter(id,next))
                throw bad("closedOn");
            if (b.closedOn==null) representatives.findByActiveApartmentId(b.apartmentId).ifPresent(rep -> {
                if (!next.isAfter(rep.effectiveDate)) throw bad("closedOn");
                rep.endDate=next;
            });
            b.closedOn=next;
        }
        if (books.overlaps(b.apartmentId,id,b.issuedOn,b.closedOn)) throw bad("overlapping books");
        return book(id,null);
    }

    public ApiPage<Representative> representatives(long id,LocalDate asOf,Map<String,String> query) {
        if (!apartments.existsById(id)) throw new NoSuchElementException();
        return ApiPage.of(representatives.history(id,asOf,ApiPage.request(query,"effectiveDate")).map(Representative::of));
    }

    private HouseholdBook writableBook(long id,LocalDate day) {
        var b=books.lockById(id).orElseThrow();
        if (b.closedOn!=null || day.isBefore(b.issuedOn)) throw bad("book date");
        return b;
    }

    private void endRepresentative(RepresentativeHistory rep,LocalDate day) {
        if (!day.isAfter(rep.effectiveDate)) throw bad("effectiveDate");
        rep.endDate=day;
        representatives.flush();
    }

    private HouseholdMembership endMember(long book,long resident,LocalDate day) {
        var m=members.findByActiveResidentId(resident).orElseThrow(() -> bad("residentId"));
        if (m.householdBookId!=book || !day.isAfter(m.fromDate)) throw bad("membership date");
        m.toDate=day;
        members.flush();
        return m;
    }

    private HouseholdMembership join(long book,Resident resident,LocalDate day,String relation,long actor) {
        if (members.findByActiveResidentId(resident.id).isPresent() || members.existsByResidentIdAndToDateAfter(resident.id,day))
            throw bad("overlapping memberships");
        var m=new HouseholdMembership();
        m.householdBookId=book;
        m.residentId=resident.id;
        m.relationship=relation;
        m.fromDate=day;

        m.recordedBy=actor;
        resident.relationship=relation;
        return members.save(m);
    }

    public Representative changeRepresentative(long id,Input input) {
        var day=input.date("effectiveDate");
        var b=writableBook(id,day);
        long user=actor();
        representatives.findByActiveApartmentId(b.apartmentId).ifPresent(r -> endRepresentative(r,day));
        var rep=registerRepresentative(b.apartmentId,day,input,user);
        if (input.containsKey("memberRelationships")) {
            var changes=input.objects("memberRelationships");
            for (var change:changes) endMember(id,change.integer("residentId"),day);
            for (var change:changes) {
                var resident=residents.lockById(change.integer("residentId")).orElseThrow();
                join(id,resident,day,change.text("relationship"),user);
            }
        }
        return Representative.of(rep);
    }

    private void handleDeparture(HouseholdBook source,LocalDate day,Set<String> moved,Input input,long user) {
        var rep=representatives.findByActiveApartmentId(source.apartmentId);
        if (rep.isEmpty() || !moved.contains(rep.get().cccd)) return;
        endRepresentative(rep.get(),day);
        if (input.get("replacementRepresentative")!=null) {
            var replacement=input.object("replacementRepresentative");
            if (moved.contains(replacement.text("cccd"))) throw bad("replacementRepresentative");
            registerRepresentative(source.apartmentId,day,replacement,user);
        } else if (members.existsByHouseholdBookIdAndToDateIsNull(source.id)) throw bad("replacementRepresentative");
    }

    public record SplitResult(long sourceBookId,long newBookId,long targetApartmentId,LocalDate effectiveDate,List<Long> movedResidentIds) {}

    public SplitResult split(long id,Input input) {
        var day=input.date("effectiveDate");
        var source=writableBook(id,day);
        long target=input.integer("targetApartmentId");
        var selected=input.objects("members");
        if (selected.isEmpty() || target==source.apartmentId) throw bad("split");
        long user=actor();
        var dest=openBook(target,input.text("bookNo"),day,id,input.object("representative"),user);
        var moved=new ArrayList<Long>();
        var cards=new HashSet<String>();
        for (var member:selected) {
            var r=residents.lockById(member.integer("residentId")).orElseThrow();
            endMember(id,r.id,day);
            join(dest.id,r,day,member.text("relationship"),user);
            r.apartmentId=target;
            recordTemporaryEntry(r,day,user);
            moved.add(r.id);
            cards.add(r.cccd);
        }
        handleDeparture(source,day,cards,input,user);
        return new SplitResult(id,dest.id,target,day,moved);
    }

    private Long queryId(Map<String,String> query,String key) {
        if (!query.containsKey(key)) return null;
        try { return Long.valueOf(query.get(key)); }
        catch (NumberFormatException ex) { throw bad(key); }
    }

    public ApiPage<ResidentRow> residents(Map<String,String> query) {
        var result=residents.snapshots(LocalDate.now(),null,query.get("q"),queryId(query,"apartmentId"),
                queryId(query,"householdBookId"),query.get("residencyStatus"),ApiPage.request(query,"id"));
        return ApiPage.of(result.map(ResidentSnapshot::row));
    }

    public ResidentDetail resident(long id) {
        var snapshot=residents.snapshots(LocalDate.now(),id,null,null,null,null,
                org.springframework.data.domain.Pageable.unpaged()).stream().findFirst();
        if (snapshot.isPresent()) {
            var s=snapshot.get();
            return ResidentDetail.of(s.resident(),s.apartmentId(),s.relationship(),s.status(),s.bookId());
        }
        var r=residents.findById(id).orElseThrow();
        return ResidentDetail.of(r,r.apartmentId,r.relationship,r.residencyStatus,null);
    }

    private void applyPersonal(Resident r,Input input,boolean create) {
        if (create || input.containsKey("fullName")) r.fullName=input.text("fullName");
        if (create || input.containsKey("cccd")) r.cccd=input.text("cccd");
        if (create || input.containsKey("dob")) r.dob=input.date("dob");
        if (create || input.containsKey("gender")) r.gender=input.choice("gender","MALE","FEMALE","OTHER");
        if (input.containsKey("phone")) r.phone=input.optional("phone");
        if (input.containsKey("occupation")) r.occupation=input.optional("occupation");
    }

    public record JoinedMember(long householdBookId,MemberRow member,ResidentDetail resident) {}

    public JoinedMember addMember(long id,Input input) {
        var day=input.date("fromDate");
        var b=writableBook(id,day);
        if (input.containsKey("residentId")==input.containsKey("newResident")) throw bad("residentId/newResident");
        Resident r;
        if (input.containsKey("residentId")) r=residents.lockById(input.integer("residentId")).orElseThrow();
        else {
            r=new Resident();
            applyPersonal(r,input.object("newResident"),true);
            r.createdAt=LocalDateTime.now();
        }
        r.apartmentId=b.apartmentId;
        r.relationship=input.text("relationship");
        r.residencyStatus=input.choice("residencyStatus","PERMANENT","TEMPORARY");
        residents.save(r);
        long user=actor();
        var m=join(id,r,day,r.relationship,user);
        recordTemporaryEntry(r,day,user);
        return new JoinedMember(id,new MemberRow(m.id,r.id,r.fullName,m.relationship,day,null),
                ResidentDetail.of(r,b.apartmentId,m.relationship,r.residencyStatus,id));
    }

    public ResidentDetail editResident(long id,Input input) {
        var r=residents.lockById(id).orElseThrow();
        applyPersonal(r,input,false);
        return resident(id);
    }

    public ResidencyEvent recordEvent(long id,Input input) {
        var r=residents.lockById(id).orElseThrow();
        LocalDate day=input.date("fromDate");
        String type=input.choice("eventType","TEMPORARY","ABSENT","MOVE");
        var source=residents.snapshots(day,id,null,null,null,null,org.springframework.data.domain.Pageable.unpaged())
                .stream().findFirst().orElseThrow(() -> bad("fromDate"));
        if (source.bookId()==null) throw bad("no membership on fromDate");
        var event=new ResidencyEvent();
        event.residentId=id;
        event.apartmentId=source.apartmentId();
        event.eventType=type;
        event.fromDate=day;
        event.reason=input.text("reason");
        event.recordedBy=actor();
        event.createdAt=LocalDateTime.now();
        if (type.equals("MOVE")) {
            if (input.containsKey("toDate") || input.containsKey("destinationApartmentId")!=input.containsKey("destinationRelationship"))
                throw bad("move fields");
            var b=writableBook(source.bookId(),day);
            endMember(b.id,id,day);
            handleDeparture(b,day,Set.of(r.cccd),input,event.recordedBy);
            if (input.containsKey("destinationApartmentId")) {
                long target=input.integer("destinationApartmentId");
                if (target==b.apartmentId) throw bad("destinationApartmentId");
                var dest=books.findByActiveApartmentId(target).orElseThrow(() -> bad("destination household"));
                writableBook(dest.id,day);
                r.apartmentId=target;
                if (!"TEMPORARY".equals(r.residencyStatus)) r.residencyStatus="PERMANENT";
                join(dest.id,r,day,input.text("destinationRelationship"),event.recordedBy);
                recordTemporaryEntry(r,day,event.recordedBy);
                event.destinationApartmentId=target;
            } else r.residencyStatus="MOVED_OUT";
        } else {
            if (input.containsKey("destinationApartmentId") || input.containsKey("destinationRelationship")
                    || input.containsKey("replacementRepresentative")) throw bad("event fields");
            if (input.containsKey("toDate")) {
                event.toDate=input.date("toDate");
                if (event.toDate.isBefore(day)) throw bad("toDate");
            }
        }
        return events.save(event);
    }

    public ApiPage<ResidencyEvent> eventHistory(Map<String,String> query, LocalDate fromDate, LocalDate toDate) {
        if (fromDate!=null && toDate!=null && toDate.isBefore(fromDate)) throw bad("date range");
        var filter=Filters.<ResidencyEvent>equal("residentId",queryId(query,"residentId"))
                .and(Filters.equal("apartmentId",queryId(query,"apartmentId"))).and(Filters.equal("eventType",query.get("eventType")))
                .and((root,q,cb) -> fromDate==null ? null : cb.greaterThanOrEqualTo(root.get("fromDate"),fromDate))
                .and((root,q,cb) -> toDate==null ? null : cb.lessThanOrEqualTo(root.get("fromDate"),toDate));
        return ApiPage.of(events.findAll(filter,ApiPage.request(query,"id")));
    }

    public ResidencyEvent endEvent(long id,Input input) {
        var e=events.findById(id).orElseThrow();
        LocalDate end=input.date("toDate");
        if (e.eventType.equals("MOVE") || end.isBefore(e.fromDate)) throw bad("toDate");
        e.toDate=end;
        return e;
    }

    public org.springframework.http.ResponseEntity<byte[]> declaration(long id,String format) {
        if (!"pdf".equalsIgnoreCase(format)) throw bad("format");
        var e=events.findById(id).orElseThrow();
        if (e.eventType.equals("MOVE")) throw bad("eventType");
        return ResidencyExports.declaration(e,residents.findById(e.residentId).orElseThrow(),
                apartments.findById(e.apartmentId).orElseThrow());
    }

    private org.springframework.data.domain.Page<RosterRow> rosterPage(LocalDate day,Long apartment,String status,
            org.springframework.data.domain.Pageable pageable) {
        var page=residents.snapshots(day,null,null,apartment,null,status,pageable);
        var ids=page.stream().map(s -> s.resident().id).toList();
        var history=events.findByResidentIdInAndFromDateLessThanEqualOrderByFromDateDescIdDesc(ids,day)
                .stream().collect(java.util.stream.Collectors.groupingBy(e -> e.residentId));
        return page.map(s -> new RosterRow(s.resident().id,s.resident().fullName,s.resident().cccd,s.apartmentId(),
                s.apartmentCode(),s.bookId(),s.relationship(),s.status(),history.getOrDefault(s.resident().id,List.of())));
    }

    @Transactional(readOnly=true)
    public org.springframework.http.ResponseEntity<?> roster(LocalDate asOf,String format,Map<String,String> query) {
        var day=asOf==null ? LocalDate.now() : asOf;
        Long apartment=queryId(query,"apartmentId");
        String status=query.get("residencyStatus");
        if ("json".equals(format)) {
            var page=rosterPage(day,apartment,status,ApiPage.request(query,"id"));
            return org.springframework.http.ResponseEntity.ok(new RosterReport(day,ApiPage.of(page)));
        }
        if (!"xlsx".equals(format)) throw bad("format");
        return ResidencyExports.roster(day,consumer -> {
            var request=ApiPage.request(Map.of("size","500"),"id");
            while (true) {
                var page=rosterPage(day,apartment,status,request);
                page.forEach(consumer);
                if (!page.hasNext()) break;
                request=page.nextPageable();
            }
        });
    }

    private void recordTemporaryEntry(Resident r,LocalDate day,long actor) {
        if (!"TEMPORARY".equals(r.residencyStatus)) return;
        var entry=new ResidencyEvent();
        entry.residentId=r.id;
        entry.apartmentId=r.apartmentId;
        entry.eventType="TEMPORARY";
        entry.fromDate=day;
        entry.reason="Đăng ký thành viên tạm trú";
        entry.recordedBy=actor;
        entry.createdAt=LocalDateTime.now();
        events.save(entry);
    }
}
