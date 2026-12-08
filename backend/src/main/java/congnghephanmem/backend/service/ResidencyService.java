package congnghephanmem.backend.service;

import static congnghephanmem.backend.service.InvalidRequest.bad;

import congnghephanmem.backend.dto.*;
import congnghephanmem.backend.dto.request.*;
import congnghephanmem.backend.dto.response.*;
import congnghephanmem.backend.entity.*;
import congnghephanmem.backend.repository.*;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.*;
import java.util.*;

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

    public ResidencyService(
            ApartmentRepository apartments,
            HouseholdBookRepository books,
            HouseholdMembershipRepository members,
            RepresentativeHistoryRepository representatives,
            ResidentRepository residents,
            ResidencyEventRepository events,
            UserRepository users) {
        this.apartments = apartments;
        this.books = books;
        this.members = members;
        this.representatives = representatives;
        this.residents = residents;
        this.events = events;
        this.users = users;
    }

    private ApartmentSummaryResponse row(Apartment a) {
        var day = LocalDate.now();
        return new ApartmentSummaryResponse(
                a.id,
                a.code,
                a.floor,
                a.area,
                a.apartmentType,
                a.status,
                representatives.at(a.id, day).map(r -> r.residentName).orElse(null),
                members.countAt(a.id, day));
    }

    @Transactional(readOnly = true)
    public ApiPage<ApartmentSummaryResponse> apartments(ApartmentSearchRequest query) {
        var filter =
                Filters.<Apartment>contains(query.code(), "code")
                        .and(Filters.equal("floor", query.floor()))
                        .and(Filters.equal("apartmentType", query.apartmentType()))
                        .and(Filters.equal("status", query.status()));
        return ApiPage.of(
                apartments
                        .findAll(filter, ApiPage.request(query.page(), query.size(), "code"))
                        .map(this::row));
    }

    public ApartmentResponse apartment(long id) {
        var a = apartments.findById(id).orElseThrow();
        var row = row(a);
        return new ApartmentResponse(
                a.id,
                a.code,
                a.floor,
                a.area,
                a.apartmentType,
                a.status,
                row.representativeName(),
                row.residentCount(),
                a.notes,
                a.createdAt);
    }

    public ApartmentResponse createApartment(CreateApartmentRequest input) {
        var a = new Apartment();
        a.status = "VACANT";
        a.createdAt = LocalDateTime.now();
        a.code = input.code();
        a.floor = input.floor();
        a.area = input.area();
        a.apartmentType = input.apartmentType();
        if (input.status() != null) a.status = input.status();
        a.notes = input.notes();
        return apartment(apartments.save(a).id);
    }

    public ApartmentResponse editApartment(long id, UpdateApartmentRequest input) {
        var a = apartments.findById(id).orElseThrow();
        if (input.code != null) a.code = input.code;
        if (input.floor != null) a.floor = input.floor;
        if (input.area != null) a.area = input.area;
        if (input.apartmentType != null) a.apartmentType = input.apartmentType;
        if (input.status != null) a.status = input.status;
        if (input.notes != null) a.notes = input.notes.orElse(null);
        return apartment(id);
    }

    public ApiPage<HouseholdBookSummaryResponse> books(long id, PaginationRequest query) {
        if (!apartments.existsById(id)) throw new NoSuchElementException();
        return ApiPage.of(
                books.findByApartmentId(id, ApiPage.request(query.page(), query.size(), "id"))
                        .map(HouseholdBookSummaryResponse::of));
    }

    public HouseholdBookResponse book(long id, LocalDate asOf) {
        var b = books.findById(id).orElseThrow();
        LocalDate day = asOf == null ? LocalDate.now() : asOf;
        boolean live =
                !day.isBefore(b.issuedOn) && (b.closedOn == null || day.isBefore(b.closedOn));
        return new HouseholdBookResponse(
                b.id,
                b.bookNo,
                b.apartmentId,
                b.issuedOn,
                b.closedOn,
                b.sourceBookId,
                day,
                live
                        ? representatives
                                .at(b.apartmentId, day)
                                .map(RepresentativeResponse::of)
                                .orElse(null)
                        : null,
                live ? members.membersAt(id, day) : List.of());
    }

    @org.springframework.beans.factory.annotation.Value("${residency.audit-user-id}")
    private long auditUserId;

    private long actor() {
        if (!users.existsById(auditUserId))
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.SERVICE_UNAVAILABLE,
                    "Configure RESIDENCY_AUDIT_USER_ID with an existing staff ID");
        return auditUserId;
    }

    private RepresentativeHistory registerRepresentative(
            long apartment, LocalDate day, RepresentativeRequest input, long actor) {
        var rep = new RepresentativeHistory();
        rep.apartmentId = apartment;
        rep.effectiveDate = day;
        rep.residentName = input.residentName();
        rep.cccd = input.cccd();
        rep.phone = input.phone();
        rep.note = input.note();
        rep.updatedBy = actor;
        return representatives.save(rep);
    }

    private HouseholdBook openBook(
            long apartment,
            String number,
            LocalDate day,
            Long source,
            RepresentativeRequest rep,
            long actor) {
        apartments.lockById(apartment).orElseThrow();
        if (books.findByActiveApartmentId(apartment).isPresent()
                || books.existsByApartmentIdAndClosedOnAfter(apartment, day))
            throw bad("overlapping household books");
        var b = new HouseholdBook();
        b.apartmentId = apartment;
        b.bookNo = number;
        b.issuedOn = day;
        b.sourceBookId = source;
        b.createdBy = actor;
        b.createdAt = LocalDateTime.now();
        books.save(b);
        registerRepresentative(apartment, day, rep, actor);
        return b;
    }

    public HouseholdBookResponse createBook(long id, OpenHouseholdBookRequest input) {
        var day = input.issuedOn();
        var b = openBook(id, input.bookNo(), day, null, input.representative(), actor());
        return book(b.id, day);
    }

    public HouseholdBookResponse editBook(long id, UpdateHouseholdBookRequest input) {
        var b = books.lockById(id).orElseThrow();
        apartments.lockById(b.apartmentId).orElseThrow();
        if (input.bookNo != null) b.bookNo = input.bookNo;
        if (input.issuedOn != null) {
            var next = input.issuedOn;
            if (members.existsByHouseholdBookIdAndFromDateBefore(id, next)) throw bad("issuedOn");
            if (next.isAfter(b.issuedOn)) {
                representatives.at(b.apartmentId, b.issuedOn).ifPresent(first -> {
                    if (!first.effectiveDate.equals(b.issuedOn)
                            || (first.endDate != null && !next.isBefore(first.endDate))) {
                        throw bad("issuedOn");
                    }
                    first.effectiveDate = next;
                });
            }
            b.issuedOn = next;
        }
        if (input.closedOn != null) {
            var next = input.closedOn;
            if (!next.isAfter(b.issuedOn)
                    || (b.closedOn != null && !next.equals(b.closedOn))
                    || members.existsByHouseholdBookIdAndToDateIsNull(id)
                    || members.existsByHouseholdBookIdAndToDateAfter(id, next))
                throw bad("closedOn");
            if (b.closedOn == null)
                representatives
                        .findByActiveApartmentId(b.apartmentId)
                        .ifPresent(
                                rep -> {
                                    if (!next.isAfter(rep.effectiveDate)) throw bad("closedOn");
                                    rep.endDate = next;
                                });
            b.closedOn = next;
        }
        if (books.overlaps(b.apartmentId, id, b.issuedOn, b.closedOn))
            throw bad("overlapping books");
        return book(id, null);
    }

    public ApiPage<RepresentativeResponse> representatives(
            long id, LocalDate asOf, PaginationRequest query) {
        if (!apartments.existsById(id)) throw new NoSuchElementException();
        return ApiPage.of(
                representatives
                        .history(
                                id,
                                asOf,
                                ApiPage.request(query.page(), query.size(), "effectiveDate"))
                        .map(RepresentativeResponse::of));
    }

    private HouseholdBook writableBook(long id, LocalDate day) {
        var b = books.lockById(id).orElseThrow();
        if (b.closedOn != null || day.isBefore(b.issuedOn)) throw bad("book date");
        return b;
    }

    private void endRepresentative(RepresentativeHistory rep, LocalDate day) {
        if (!day.isAfter(rep.effectiveDate)) throw bad("effectiveDate");
        rep.endDate = day;
        representatives.flush();
    }

    private HouseholdMembership endMember(long book, long resident, LocalDate day) {
        var m = members.findByActiveResidentId(resident).orElseThrow(() -> bad("residentId"));
        if (m.householdBookId != book || !day.isAfter(m.fromDate)) throw bad("membership date");
        m.toDate = day;
        members.flush();
        return m;
    }

    private HouseholdMembership join(
            long book, Resident resident, LocalDate day, String relation, long actor) {
        if (members.findByActiveResidentId(resident.id).isPresent()
                || members.existsByResidentIdAndToDateAfter(resident.id, day))
            throw bad("overlapping memberships");
        var m = new HouseholdMembership();
        m.householdBookId = book;
        m.residentId = resident.id;
        m.relationship = relation;
        m.fromDate = day;

        m.recordedBy = actor;
        m.createdAt = LocalDateTime.now();
        resident.relationship = relation;
        return members.save(m);
    }

    public RepresentativeResponse changeRepresentative(long id, ChangeRepresentativeRequest input) {
        var day = input.effectiveDate();
        var b = writableBook(id, day);
        long user = actor();
        representatives
                .findByActiveApartmentId(b.apartmentId)
                .ifPresent(r -> endRepresentative(r, day));
        var rep =
                registerRepresentative(
                        b.apartmentId,
                        day,
                        new RepresentativeRequest(
                                input.residentName(), input.cccd(), input.phone(), input.note()),
                        user);
        if (input.memberRelationships() != null) {
            var changes = input.memberRelationships();
            for (var change : changes) endMember(id, change.residentId(), day);
            for (var change : changes) {
                var resident = residents.lockById(change.residentId()).orElseThrow();
                join(id, resident, day, change.relationship(), user);
            }
        }
        return RepresentativeResponse.of(rep);
    }

    private void handleDeparture(
            HouseholdBook source,
            LocalDate day,
            Set<String> moved,
            RepresentativeRequest replacement,
            long user) {
        var rep = representatives.findByActiveApartmentId(source.apartmentId);
        if (rep.isEmpty() || !moved.contains(rep.get().cccd)) return;
        endRepresentative(rep.get(), day);
        if (replacement != null) {
            if (moved.contains(replacement.cccd())) throw bad("replacementRepresentative");
            registerRepresentative(source.apartmentId, day, replacement, user);
        } else if (members.existsByHouseholdBookIdAndToDateIsNull(source.id))
            throw bad("replacementRepresentative");
    }

    public SplitHouseholdResponse split(long id, SplitHouseholdRequest input) {
        var day = input.effectiveDate();
        var source = writableBook(id, day);
        long target = input.targetApartmentId();
        var selected = input.members();
        if (selected.isEmpty() || target == source.apartmentId) throw bad("split");
        long user = actor();
        var dest = openBook(target, input.bookNo(), day, id, input.representative(), user);
        var moved = new ArrayList<Long>();
        var cards = new HashSet<String>();
        for (var member : selected) {
            var r = residents.lockById(member.residentId()).orElseThrow();
            endMember(id, r.id, day);
            join(dest.id, r, day, member.relationship(), user);
            r.apartmentId = target;
            recordTemporaryEntry(r, day, user);
            moved.add(r.id);
            cards.add(r.cccd);
        }
        handleDeparture(source, day, cards, input.replacementRepresentative(), user);
        return new SplitHouseholdResponse(id, dest.id, target, day, moved);
    }

    public ApiPage<ResidentSummaryResponse> residents(ResidentSearchRequest query) {
        var result =
                residents.snapshots(
                        LocalDate.now(),
                        null,
                        query.q(),
                        query.apartmentId(),
                        query.householdBookId(),
                        query.residencyStatus(),
                        ApiPage.request(query.page(), query.size(), "id"));
        return ApiPage.of(result.map(ResidentSnapshot::row));
    }

    public ResidentResponse resident(long id) {
        var snapshot =
                residents
                        .snapshots(
                                LocalDate.now(),
                                id,
                                null,
                                null,
                                null,
                                null,
                                org.springframework.data.domain.Pageable.unpaged())
                        .stream()
                        .findFirst();
        if (snapshot.isPresent()) {
            var s = snapshot.get();
            return ResidentResponse.of(
                    s.resident(), s.apartmentId(), s.relationship(), s.status(), s.bookId());
        }
        var r = residents.findById(id).orElseThrow();
        return ResidentResponse.of(r, r.apartmentId, r.relationship, r.residencyStatus, null);
    }

    public AddMemberResponse addMember(long id, AddMemberRequest input) {
        var day = input.fromDate();
        var b = writableBook(id, day);
        if ((input.residentId() != null) == (input.newResident() != null))
            throw bad("residentId/newResident");
        Resident r;
        if (input.residentId() != null) r = residents.lockById(input.residentId()).orElseThrow();
        else {
            r = new Resident();
            var person = input.newResident();
            r.fullName = person.fullName();
            r.cccd = person.cccd();
            r.dob = person.dob();
            r.gender = person.gender();
            r.phone = person.phone();
            r.occupation = person.occupation();
            r.createdAt = LocalDateTime.now();
        }
        r.apartmentId = b.apartmentId;
        r.relationship = input.relationship();
        r.residencyStatus = input.residencyStatus();
        residents.save(r);
        long user = actor();
        var m = join(id, r, day, r.relationship, user);
        recordTemporaryEntry(r, day, user);
        return new AddMemberResponse(
                id,
                new MemberResponse(m.id, r.id, r.fullName, m.relationship, day, null),
                ResidentResponse.of(r, b.apartmentId, m.relationship, r.residencyStatus, id));
    }

    public ResidentResponse editResident(long id, UpdateResidentRequest input) {
        var r = residents.lockById(id).orElseThrow();
        if (input.fullName != null) r.fullName = input.fullName;
        if (input.cccd != null) r.cccd = input.cccd;
        if (input.dob != null) r.dob = input.dob;
        if (input.gender != null) r.gender = input.gender;
        if (input.phone != null) r.phone = input.phone.orElse(null);
        if (input.occupation != null) r.occupation = input.occupation.orElse(null);
        return resident(id);
    }

    public ResidencyEventResponse recordEvent(long id, CreateResidencyEventRequest input) {
        var r = residents.lockById(id).orElseThrow();
        LocalDate day = input.fromDate();
        String type = input.eventType();
        var source =
                residents
                        .snapshots(
                                day,
                                id,
                                null,
                                null,
                                null,
                                null,
                                org.springframework.data.domain.Pageable.unpaged())
                        .stream()
                        .findFirst()
                        .orElseThrow(() -> bad("fromDate"));
        if (source.bookId() == null) throw bad("no membership on fromDate");
        var event = new ResidencyEvent();
        event.residentId = id;
        event.apartmentId = source.apartmentId();
        event.eventType = type;
        event.fromDate = day;
        event.reason = input.reason();
        event.recordedBy = actor();
        event.createdAt = LocalDateTime.now();
        if (type.equals("MOVE")) {
            if ((input.toDate() != null)
                    || (input.destinationApartmentId() != null)
                            != (input.destinationRelationship() != null)) throw bad("move fields");
            var b = writableBook(source.bookId(), day);
            endMember(b.id, id, day);
            handleDeparture(
                    b, day, Set.of(r.cccd), input.replacementRepresentative(), event.recordedBy);
            if (input.destinationApartmentId() != null) {
                long target = input.destinationApartmentId();
                if (target == b.apartmentId) throw bad("destinationApartmentId");
                var dest =
                        books.findByActiveApartmentId(target)
                                .orElseThrow(() -> bad("destination household"));
                writableBook(dest.id, day);
                r.apartmentId = target;
                if (!"TEMPORARY".equals(r.residencyStatus)) r.residencyStatus = "PERMANENT";
                join(dest.id, r, day, input.destinationRelationship(), event.recordedBy);
                recordTemporaryEntry(r, day, event.recordedBy);
                event.destinationApartmentId = target;
            } else r.residencyStatus = "MOVED_OUT";
        } else {
            if ((input.destinationApartmentId() != null)
                    || (input.destinationRelationship() != null)
                    || (input.replacementRepresentative() != null)) throw bad("event fields");
            if (input.toDate() != null) {
                event.toDate = input.toDate();
                if (event.toDate.isBefore(day)) throw bad("toDate");
            }
        }
        return ResidencyEventResponse.of(events.save(event));
    }

    public ApiPage<ResidencyEventResponse> eventHistory(
            ResidencyEventSearchRequest query, LocalDate fromDate, LocalDate toDate) {
        if (fromDate != null && toDate != null && toDate.isBefore(fromDate))
            throw bad("date range");
        var filter =
                Filters.<ResidencyEvent>equal("residentId", query.residentId())
                        .and(Filters.equal("apartmentId", query.apartmentId()))
                        .and(Filters.equal("eventType", query.eventType()))
                        .and(
                                (root, q, cb) ->
                                        fromDate == null
                                                ? null
                                                : cb.greaterThanOrEqualTo(
                                                        root.get("fromDate"), fromDate))
                        .and(
                                (root, q, cb) ->
                                        toDate == null
                                                ? null
                                                : cb.lessThanOrEqualTo(
                                                        root.get("fromDate"), toDate));
        return ApiPage.of(
                events.findAll(filter, ApiPage.request(query.page(), query.size(), "id"))
                        .map(ResidencyEventResponse::of));
    }

    public ResidencyEventResponse endEvent(long id, EndResidencyEventRequest input) {
        var e = events.findById(id).orElseThrow();
        LocalDate end = input.toDate();
        if (e.eventType.equals("MOVE") || end.isBefore(e.fromDate)) throw bad("toDate");
        e.toDate = end;
        return ResidencyEventResponse.of(e);
    }

    public org.springframework.http.ResponseEntity<byte[]> declaration(long id, String format) {
        if (!"pdf".equalsIgnoreCase(format)) throw bad("format");
        var e = events.findById(id).orElseThrow();
        if (e.eventType.equals("MOVE")) throw bad("eventType");
        return ResidencyExports.declaration(
                e,
                residents.findById(e.residentId).orElseThrow(),
                apartments.findById(e.apartmentId).orElseThrow());
    }

    private org.springframework.data.domain.Page<RosterRowResponse> rosterPage(
            LocalDate day,
            Long apartment,
            String status,
            org.springframework.data.domain.Pageable pageable) {
        var page = residents.snapshots(day, null, null, apartment, null, status, pageable);
        var ids = page.stream().map(s -> s.resident().id).toList();
        var history =
                events
                        .findByResidentIdInAndFromDateLessThanEqualOrderByFromDateDescIdDesc(
                                ids, day)
                        .stream()
                        .map(ResidencyEventResponse::of)
                        .collect(
                                java.util.stream.Collectors.groupingBy(
                                        ResidencyEventResponse::residentId));
        return page.map(
                s ->
                        new RosterRowResponse(
                                s.resident().id,
                                s.resident().fullName,
                                s.resident().cccd,
                                s.apartmentId(),
                                s.apartmentCode(),
                                s.bookId(),
                                s.relationship(),
                                s.status(),
                                history.getOrDefault(s.resident().id, List.of())));
    }

    @Transactional(readOnly = true)
    public org.springframework.http.ResponseEntity<?> roster(
            LocalDate asOf, String format, RosterSearchRequest query) {
        var day = asOf == null ? LocalDate.now() : asOf;
        Long apartment = query.apartmentId();
        String status = query.residencyStatus();
        if ("json".equals(format)) {
            var page =
                    rosterPage(
                            day,
                            apartment,
                            status,
                            ApiPage.request(query.page(), query.size(), "id"));
            return org.springframework.http.ResponseEntity.ok(
                    new RosterResponse(day, ApiPage.of(page)));
        }
        if (!"xlsx".equals(format)) throw bad("format");
        return ResidencyExports.roster(
                day,
                consumer -> {
                    var request = ApiPage.request(0, 500, "id");
                    while (true) {
                        var page = rosterPage(day, apartment, status, request);
                        page.forEach(consumer);
                        if (!page.hasNext()) break;
                        request = page.nextPageable();
                    }
                });
    }

    private void recordTemporaryEntry(Resident r, LocalDate day, long actor) {
        if (!"TEMPORARY".equals(r.residencyStatus)) return;
        var entry = new ResidencyEvent();
        entry.residentId = r.id;
        entry.apartmentId = r.apartmentId;
        entry.eventType = "TEMPORARY";
        entry.fromDate = day;
        entry.reason = "Đăng ký thành viên tạm trú";
        entry.recordedBy = actor;
        entry.createdAt = LocalDateTime.now();
        events.save(entry);
    }
}
