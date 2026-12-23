package congnghephanmem.backend.residency;

import congnghephanmem.backend.common.VnTime;
import congnghephanmem.backend.common.error.InvalidRequestException;
import congnghephanmem.backend.common.error.ResourceNotFoundException;
import congnghephanmem.backend.common.page.PageResponse;
import congnghephanmem.backend.common.page.PaginationRequest;
import congnghephanmem.backend.common.page.Paging;
import congnghephanmem.backend.entity.HouseholdBook;
import congnghephanmem.backend.entity.Resident;
import congnghephanmem.backend.repository.ApartmentRepository;
import congnghephanmem.backend.repository.HouseholdBookRepository;
import congnghephanmem.backend.repository.HouseholdMembershipRepository;
import congnghephanmem.backend.repository.RepresentativeHistoryRepository;
import congnghephanmem.backend.repository.ResidentRepository;
import congnghephanmem.backend.residency.dto.HouseholdDtos.AddMemberRequest;
import congnghephanmem.backend.residency.dto.HouseholdDtos.AddMemberResponse;
import congnghephanmem.backend.residency.dto.HouseholdDtos.ChangeRepresentativeRequest;
import congnghephanmem.backend.residency.dto.HouseholdDtos.HouseholdBookResponse;
import congnghephanmem.backend.residency.dto.HouseholdDtos.HouseholdBookSummaryResponse;
import congnghephanmem.backend.residency.dto.HouseholdDtos.MemberResponse;
import congnghephanmem.backend.residency.dto.HouseholdDtos.OpenHouseholdBookRequest;
import congnghephanmem.backend.residency.dto.HouseholdDtos.RepresentativeRequest;
import congnghephanmem.backend.residency.dto.HouseholdDtos.RepresentativeResponse;
import congnghephanmem.backend.residency.dto.HouseholdDtos.SplitHouseholdRequest;
import congnghephanmem.backend.residency.dto.HouseholdDtos.SplitHouseholdResponse;
import congnghephanmem.backend.residency.dto.HouseholdDtos.UpdateHouseholdBookRequest;
import congnghephanmem.backend.residency.dto.ResidentDtos.ResidentResponse;
import congnghephanmem.backend.security.CurrentStaff;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Sổ hộ, thành viên và người đại diện (A11–A17, A20). */
@Service
@Transactional
public class HouseholdService {
    private final ApartmentRepository apartments;
    private final HouseholdBookRepository books;
    private final HouseholdMembershipRepository members;
    private final RepresentativeHistoryRepository representatives;
    private final ResidentRepository residents;
    private final HouseholdOperations household;
    private final CurrentStaff currentStaff;

    public HouseholdService(
            ApartmentRepository apartments,
            HouseholdBookRepository books,
            HouseholdMembershipRepository members,
            RepresentativeHistoryRepository representatives,
            ResidentRepository residents,
            HouseholdOperations household,
            CurrentStaff currentStaff) {
        this.apartments = apartments;
        this.books = books;
        this.members = members;
        this.representatives = representatives;
        this.residents = residents;
        this.household = household;
        this.currentStaff = currentStaff;
    }

    @Transactional(readOnly = true)
    public PageResponse<HouseholdBookSummaryResponse> listBooks(long id, PaginationRequest query) {
        if (!apartments.existsById(id)) throw new ResourceNotFoundException("Apartment", id);
        return PageResponse.from(
                books.findByApartmentId(id, Paging.sortedBy("id", query.page(), query.size()))
                        .map(HouseholdBookSummaryResponse::of));
    }

    @Transactional(readOnly = true)
    public HouseholdBookResponse getBook(long id, LocalDate asOf) {
        var b = books.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Household book", id));
        LocalDate day = asOf == null ? VnTime.today() : asOf;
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

    public HouseholdBookResponse createBook(long id, OpenHouseholdBookRequest input) {
        var day = input.issuedOn();
        var b = openBook(id, input.bookNo(), day, null, input.representative(), currentStaff.id());
        return getBook(b.id, day);
    }

    public HouseholdBookResponse updateBook(long id, UpdateHouseholdBookRequest input) {
        var b = books.lockById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Household book", id));
        apartments.lockById(b.apartmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Apartment", b.apartmentId));
        if (input.bookNo != null) b.bookNo = input.bookNo.strip();
        if (input.issuedOn != null) changeIssuedDate(b, input.issuedOn);
        if (input.closedOn != null) closeBook(b, input.closedOn);
        if (books.overlaps(b.apartmentId, id, b.issuedOn, b.closedOn))
            throw new InvalidRequestException("overlapping books");
        return getBook(id, null);
    }

    /** Đổi ngày cấp sổ và dời theo ngày bắt đầu của người đại diện đầu tiên. */
    private void changeIssuedDate(HouseholdBook b, LocalDate next) {
        if (members.existsByHouseholdBookIdAndFromDateBefore(b.id, next))
            throw new InvalidRequestException("issuedOn");
        // Ngày cấp phải trước ngày đóng sổ và không được chồng lên sổ khác của cùng căn hộ.
        if ((b.closedOn != null && !next.isBefore(b.closedOn))
                || books.overlaps(b.apartmentId, b.id, next, b.closedOn))
            throw new InvalidRequestException("issuedOn");
        if (next.isBefore(b.issuedOn)) extendFirstRepresentative(b.apartmentId, b.issuedOn, next);
        if (next.isAfter(b.issuedOn)) {
            representatives.at(b.apartmentId, b.issuedOn).ifPresent(first -> {
                if (!first.effectiveDate.equals(b.issuedOn)
                        || (first.endDate != null && !next.isBefore(first.endDate))) {
                    throw new InvalidRequestException("issuedOn");
                }
                first.effectiveDate = next;
            });
        }
        b.issuedOn = next;
    }

    /** Đóng sổ khi không còn thành viên, đồng thời kết thúc nhiệm kỳ đại diện. */
    private void closeBook(HouseholdBook b, LocalDate next) {
        if (!next.isAfter(b.issuedOn)
                || (b.closedOn != null && !next.equals(b.closedOn))
                || members.existsByHouseholdBookIdAndToDateIsNull(b.id)
                || members.existsByHouseholdBookIdAndToDateAfter(b.id, next))
            throw new InvalidRequestException("closedOn");
        if (b.closedOn == null)
            representatives
                    .findByActiveApartmentId(b.apartmentId)
                    .ifPresent(
                            rep -> {
                                if (!next.isAfter(rep.effectiveDate))
                                    throw new InvalidRequestException("closedOn");
                                rep.endDate = next;
                            });
        b.closedOn = next;
    }

    @Transactional(readOnly = true)
    public PageResponse<RepresentativeResponse> listRepresentatives(
            long id, LocalDate asOf, PaginationRequest query) {
        if (!apartments.existsById(id)) throw new ResourceNotFoundException("Apartment", id);
        return PageResponse.from(
                representatives
                        .history(
                                id,
                                asOf,
                                Paging.sortedBy("effectiveDate", query.page(), query.size()))
                        .map(RepresentativeResponse::of));
    }

    public RepresentativeResponse changeRepresentative(long id, ChangeRepresentativeRequest input) {
        var day = input.effectiveDate();
        var b = household.writableBook(id, day);
        long user = currentStaff.id();
        representatives
                .findByActiveApartmentId(b.apartmentId)
                .ifPresent(r -> household.endRepresentative(r, day));
        var rep =
                household.registerRepresentative(
                        b.apartmentId,
                        day,
                        new RepresentativeRequest(
                                input.residentName(), input.cccd(), input.phone(), input.note()),
                        user);
        if (input.memberRelationships() != null) {
            var changes = input.memberRelationships();
            for (var change : changes) household.endMember(id, change.residentId(), day);
            for (var change : changes) {
                var resident = residents.lockById(change.residentId())
                        .orElseThrow(() -> new ResourceNotFoundException("Resident", change.residentId()));
                household.join(id, resident, day, change.relationship(), user);
            }
        }
        return RepresentativeResponse.of(rep);
    }

    public SplitHouseholdResponse splitBook(long id, SplitHouseholdRequest input) {
        var day = input.effectiveDate();
        var source = household.writableBook(id, day);
        long target = input.targetApartmentId();
        var selected = input.members();
        if (selected.isEmpty() || target == source.apartmentId) throw new InvalidRequestException("split");
        long user = currentStaff.id();
        var dest = openBook(target, input.bookNo(), day, id, input.representative(), user);
        var moved = new ArrayList<Long>();
        var cards = new HashSet<String>();
        for (var member : selected) {
            var r = residents.lockById(member.residentId())
                    .orElseThrow(() -> new ResourceNotFoundException("Resident", member.residentId()));
            household.endFinishedTemporaryStay(r, day);
            household.endMember(id, r.id, day);
            household.join(dest.id, r, day, member.relationship(), user);
            r.apartmentId = target;
            household.recordTemporaryEntry(r, day, user);
            moved.add(r.id);
            cards.add(r.cccd);
        }
        household.handleDeparture(source, day, cards, input.replacementRepresentative(), user);
        household.refreshOccupancy(source.apartmentId);
        household.refreshOccupancy(target);
        return new SplitHouseholdResponse(id, dest.id, target, day, moved);
    }

    public AddMemberResponse addMember(long id, AddMemberRequest input) {
        var day = input.fromDate();
        var b = household.writableBook(id, day);
        if ((input.residentId() != null) == (input.newResident() != null))
            throw new InvalidRequestException("residentId/newResident");
        Resident r;
        if (input.residentId() != null) {
            r = residents.lockById(input.residentId())
                    .orElseThrow(() -> new ResourceNotFoundException("Resident", input.residentId()));
        } else {
            r = new Resident();
            var person = input.newResident();
            r.fullName = person.fullName();
            r.cccd = person.cccd();
            r.dob = person.dob();
            r.gender = person.gender();
            r.phone = person.phone();
            r.occupation = person.occupation();
            r.createdAt = VnTime.nowUtc();
        }
        r.apartmentId = b.apartmentId;
        r.relationship = input.relationship();
        r.residencyStatus = input.residencyStatus();
        residents.save(r);
        long user = currentStaff.id();
        var m = household.join(id, r, day, r.relationship, user);
        household.recordTemporaryEntry(r, day, user);
        household.refreshOccupancy(b.apartmentId);
        return new AddMemberResponse(
                id,
                new MemberResponse(m.id, r.id, r.fullName, m.relationship, day, null),
                ResidentResponse.of(r, b.apartmentId, m.relationship, r.residencyStatus, id));
    }

    private HouseholdBook openBook(
            long apartment,
            String number,
            LocalDate day,
            Long source,
            RepresentativeRequest rep,
            long actor) {
        apartments.lockById(apartment)
                .orElseThrow(() -> new ResourceNotFoundException("Apartment", apartment));
        if (books.findByActiveApartmentId(apartment).isPresent()
                || books.existsByApartmentIdAndClosedOnAfter(apartment, day))
            throw new InvalidRequestException("overlapping household books");
        var b = new HouseholdBook();
        b.apartmentId = apartment;
        b.bookNo = number.strip();
        b.issuedOn = day;
        b.sourceBookId = source;
        b.createdBy = actor;
        b.createdAt = VnTime.nowUtc();
        books.save(b);
        household.registerRepresentative(apartment, day, rep, actor);
        return b;
    }

    /**
     * Khi lùi ngày cấp sổ từ {@code issuedOn} về {@code next}, cho người đại diện đầu tiên của sổ bắt đầu sớm hơn để
     * những ngày được thêm vẫn có người đại diện. Chỉ lùi đến ngày kết thúc muộn nhất của các người đại diện trước đó
     * còn giao với khoảng mới, để lịch sử đại diện không bị chồng lên nhau.
     */
    private void extendFirstRepresentative(long apartmentId, LocalDate issuedOn, LocalDate next) {
        var first = representatives.at(apartmentId, issuedOn)
                .filter(rep -> rep.effectiveDate.equals(issuedOn));
        if (first.isEmpty()) return;
        var from = next;
        for (var rep : representatives.findByApartmentIdOrderByEffectiveDateDesc(apartmentId)) {
            if (!rep.effectiveDate.isBefore(issuedOn) || (rep.endDate != null && !rep.endDate.isAfter(next)))
                continue;
            if (rep.endDate == null) return;
            if (rep.endDate.isAfter(from)) from = rep.endDate;
        }
        if (from.isBefore(issuedOn)) first.get().effectiveDate = from;
    }
}
