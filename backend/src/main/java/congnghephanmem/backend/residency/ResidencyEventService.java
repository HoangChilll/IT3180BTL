package congnghephanmem.backend.residency;

import congnghephanmem.backend.common.VnTime;
import congnghephanmem.backend.common.error.InvalidRequestException;
import congnghephanmem.backend.common.error.ResourceNotFoundException;
import congnghephanmem.backend.common.page.PageResponse;
import congnghephanmem.backend.common.page.Paging;
import congnghephanmem.backend.entity.ResidencyEvent;
import congnghephanmem.backend.entity.Resident;
import congnghephanmem.backend.repository.ApartmentRepository;
import congnghephanmem.backend.repository.Filters;
import congnghephanmem.backend.repository.HouseholdBookRepository;
import congnghephanmem.backend.repository.ResidencyEventRepository;
import congnghephanmem.backend.repository.ResidentRepository;
import congnghephanmem.backend.repository.UserRepository;
import congnghephanmem.backend.residency.dto.ResidencyEventDtos.CreateResidencyEventRequest;
import congnghephanmem.backend.residency.dto.ResidencyEventDtos.EndResidencyEventRequest;
import congnghephanmem.backend.residency.dto.ResidencyEventDtos.ResidencyEventResponse;
import congnghephanmem.backend.residency.dto.ResidencyEventDtos.ResidencyEventSearchRequest;
import congnghephanmem.backend.security.CurrentStaff;
import java.time.LocalDate;
import java.util.Set;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Biến động cư trú: tạm trú, tạm vắng, chuyển đi (A22–A25). */
@Service
@Transactional
public class ResidencyEventService {
    private final ResidentRepository residents;
    private final ResidencyEventRepository events;
    private final HouseholdBookRepository books;
    private final ApartmentRepository apartments;
    private final UserRepository users;
    private final HouseholdOperations household;
    private final CurrentStaff currentStaff;

    public ResidencyEventService(
            ResidentRepository residents,
            ResidencyEventRepository events,
            HouseholdBookRepository books,
            ApartmentRepository apartments,
            UserRepository users,
            HouseholdOperations household,
            CurrentStaff currentStaff) {
        this.residents = residents;
        this.events = events;
        this.books = books;
        this.apartments = apartments;
        this.users = users;
        this.household = household;
        this.currentStaff = currentStaff;
    }

    /** Ghi tạm trú, tạm vắng hoặc chuyển đi cho cư dân đang thuộc một sổ hộ vào ngày bắt đầu. */
    public ResidencyEventResponse recordEvent(long id, CreateResidencyEventRequest input) {
        var resident = residents.lockById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Resident", id));
        LocalDate day = input.fromDate();
        var source = residents.snapshotOf(id, day)
                .orElseThrow(() -> new InvalidRequestException("fromDate"));
        if (source.bookId() == null) throw new InvalidRequestException("no membership on fromDate");

        var event = new ResidencyEvent();
        event.residentId = id;
        event.apartmentId = source.apartmentId();
        event.eventType = input.eventType();
        event.fromDate = day;
        event.reason = input.reason();
        event.recordedBy = currentStaff.id();
        event.createdAt = VnTime.nowUtc();
        if (event.eventType.equals("MOVE")) move(event, resident, source.bookId(), input);
        else declareStay(event, input);
        return ResidencyEventResponse.of(events.save(event));
    }

    /** Chuyển đi hẳn, hoặc chuyển sang sổ hộ đang mở của một căn khác trong tòa nhà. */
    private void move(ResidencyEvent event, Resident resident, long bookId, CreateResidencyEventRequest input) {
        boolean internal = input.destinationApartmentId() != null;
        if (input.toDate() != null || internal != (input.destinationRelationship() != null))
            throw new InvalidRequestException("move fields");
        LocalDate day = event.fromDate;
        var source = household.writableBook(bookId, day);
        household.endMember(source.id, resident.id, day);
        household.handleDeparture(
                source, day, Set.of(resident.cccd), input.replacementRepresentative(), event.recordedBy);
        if (internal) {
            long target = input.destinationApartmentId();
            if (target == source.apartmentId) throw new InvalidRequestException("destinationApartmentId");
            var destination = books.findByActiveApartmentId(target)
                    .orElseThrow(() -> new InvalidRequestException("destination household"));
            household.writableBook(destination.id, day);
            resident.apartmentId = target;
            household.endFinishedTemporaryStay(resident, day);
            if (!"TEMPORARY".equals(resident.residencyStatus)) resident.residencyStatus = "PERMANENT";
            household.join(destination.id, resident, day, input.destinationRelationship(), event.recordedBy);
            household.recordTemporaryEntry(resident, day, event.recordedBy);
            event.destinationApartmentId = target;
            household.refreshOccupancy(target);
        } else {
            resident.residencyStatus = "MOVED_OUT";
        }
        household.refreshOccupancy(source.apartmentId);
    }

    /** Tạm trú hoặc tạm vắng: chỉ nhận ngày kết thúc, không nhận thông tin chuyển căn. */
    private void declareStay(ResidencyEvent event, CreateResidencyEventRequest input) {
        if (input.destinationApartmentId() != null
                || input.destinationRelationship() != null
                || input.replacementRepresentative() != null)
            throw new InvalidRequestException("event fields");
        event.toDate = input.toDate();
        if (event.toDate != null && event.toDate.isBefore(event.fromDate)) throw new InvalidRequestException("toDate");
        if (event.eventType.equals("ABSENT")) requireNoOverlappingAbsence(event);
    }

    @Transactional(readOnly = true)
    public PageResponse<ResidencyEventResponse> listEvents(
            ResidencyEventSearchRequest query, LocalDate fromDate, LocalDate toDate) {
        if (fromDate != null && toDate != null && toDate.isBefore(fromDate))
            throw new InvalidRequestException("date range");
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
        return PageResponse.from(
                events.findAll(filter, Paging.sortedBy("id", query.page(), query.size()))
                        .map(ResidencyEventResponse::of));
    }

    public ResidencyEventResponse endEvent(long id, EndResidencyEventRequest input) {
        var e = events.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Residency event", id));
        LocalDate end = input.toDate();
        if (e.eventType.equals("MOVE") || end.isBefore(e.fromDate))
            throw new InvalidRequestException("toDate");
        e.toDate = end;
        if (e.eventType.equals("ABSENT")) requireNoOverlappingAbsence(e);
        return ResidencyEventResponse.of(e);
    }

    @Transactional(readOnly = true)
    public byte[] printDeclaration(long id) {
        var e = events.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Residency event", id));
        if (e.eventType.equals("MOVE")) throw new InvalidRequestException("eventType");
        return DeclarationPdf.render(
                e,
                residents.findById(e.residentId)
                        .orElseThrow(() -> new ResourceNotFoundException("Resident", e.residentId)),
                apartments.findById(e.apartmentId)
                        .orElseThrow(() -> new ResourceNotFoundException("Apartment", e.apartmentId)),
                users.findById(e.recordedBy).map(u -> u.fullName).orElse(""));
    }

    /** Một cư dân không thể có hai đợt tạm vắng trùng ngày tại cùng căn hộ. */
    private void requireNoOverlappingAbsence(ResidencyEvent absence) {
        long self = absence.id == null ? -1 : absence.id;
        if (events.overlapsAbsence(
                absence.residentId, absence.apartmentId, absence.fromDate, absence.toDate, self))
            throw new InvalidRequestException("overlapping absences");
    }
}
