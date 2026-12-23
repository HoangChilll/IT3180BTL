package congnghephanmem.backend.residency;

import congnghephanmem.backend.common.VnTime;
import congnghephanmem.backend.common.error.InvalidRequestException;
import congnghephanmem.backend.common.error.ResourceNotFoundException;
import congnghephanmem.backend.entity.HouseholdBook;
import congnghephanmem.backend.entity.HouseholdMembership;
import congnghephanmem.backend.entity.RepresentativeHistory;
import congnghephanmem.backend.entity.ResidencyEvent;
import congnghephanmem.backend.entity.Resident;
import congnghephanmem.backend.repository.ApartmentRepository;
import congnghephanmem.backend.repository.HouseholdBookRepository;
import congnghephanmem.backend.repository.HouseholdMembershipRepository;
import congnghephanmem.backend.repository.RepresentativeHistoryRepository;
import congnghephanmem.backend.repository.ResidencyEventRepository;
import congnghephanmem.backend.residency.dto.HouseholdDtos.RepresentativeRequest;
import java.time.LocalDate;
import java.util.Set;
import org.springframework.stereotype.Component;

/** Các bước nhỏ dùng chung khi sửa sổ hộ và ghi biến động cư trú. Luôn chạy trong giao dịch của service gọi nó. */
@Component
class HouseholdOperations {
    private final ApartmentRepository apartments;
    private final HouseholdBookRepository books;
    private final HouseholdMembershipRepository members;
    private final RepresentativeHistoryRepository representatives;
    private final ResidencyEventRepository events;

    HouseholdOperations(
            ApartmentRepository apartments,
            HouseholdBookRepository books,
            HouseholdMembershipRepository members,
            RepresentativeHistoryRepository representatives,
            ResidencyEventRepository events) {
        this.apartments = apartments;
        this.books = books;
        this.members = members;
        this.representatives = representatives;
        this.events = events;
    }

    /** Khóa sổ hộ để sửa. Sổ phải đang mở và ngày thao tác không trước ngày cấp sổ. */
    HouseholdBook writableBook(long id, LocalDate day) {
        var b = books.lockById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Household book", id));
        if (b.closedOn != null || day.isBefore(b.issuedOn)) throw new InvalidRequestException("book date");
        return b;
    }

    /** Cho cư dân rời sổ {@code book} từ ngày {@code day}. */
    HouseholdMembership endMember(long book, long resident, LocalDate day) {
        var m = members.findByActiveResidentId(resident)
                .orElseThrow(() -> new InvalidRequestException("residentId"));
        if (m.householdBookId != book || !day.isAfter(m.fromDate))
            throw new InvalidRequestException("membership date");
        m.toDate = day;
        members.flush();
        return m;
    }

    /** Cho cư dân vào sổ từ ngày {@code day}. Một người chỉ thuộc một sổ tại một thời điểm. */
    HouseholdMembership join(
            long book, Resident resident, LocalDate day, String relation, long actor) {
        if (members.findByActiveResidentId(resident.id).isPresent()
                || members.existsByResidentIdAndToDateAfter(resident.id, day))
            throw new InvalidRequestException("overlapping memberships");
        var m = new HouseholdMembership();
        m.householdBookId = book;
        m.residentId = resident.id;
        m.relationship = relation;
        m.fromDate = day;

        m.recordedBy = actor;
        m.createdAt = VnTime.nowUtc();
        resident.relationship = relation;
        return members.save(m);
    }

    /**
     * Khi người đại diện nằm trong nhóm chuyển đi: kết thúc nhiệm kỳ và ghi người thay thế. Bắt buộc có người thay thế nếu sổ
     * vẫn còn thành viên.
     */
    void handleDeparture(
            HouseholdBook source,
            LocalDate day,
            Set<String> moved,
            RepresentativeRequest replacement,
            long user) {
        var rep = representatives.findByActiveApartmentId(source.apartmentId);
        if (rep.isEmpty() || !moved.contains(rep.get().cccd)) return;
        endRepresentative(rep.get(), day);
        if (replacement != null) {
            if (moved.contains(replacement.cccd()))
                throw new InvalidRequestException("replacementRepresentative");
            registerRepresentative(source.apartmentId, day, replacement, user);
        } else if (members.existsByHouseholdBookIdAndToDateIsNull(source.id))
            throw new InvalidRequestException("replacementRepresentative");
    }

    /** Kết thúc nhiệm kỳ đại diện vào ngày {@code day}. */
    void endRepresentative(RepresentativeHistory rep, LocalDate day) {
        if (!day.isAfter(rep.effectiveDate)) throw new InvalidRequestException("effectiveDate");
        rep.endDate = day;
        representatives.flush();
    }

    /** Ghi người đại diện mới của căn hộ, hiệu lực từ ngày {@code day}. */
    RepresentativeHistory registerRepresentative(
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

    /**
     * Cư dân đã kết thúc đợt tạm trú (A24) thì chuyển sang thường trú trước khi đổi sổ. Nếu không,
     * {@link #recordTemporaryEntry} sẽ tự mở một đợt tạm trú mới mà cán bộ không khai báo.
     */
    void endFinishedTemporaryStay(Resident r, LocalDate day) {
        if (!"TEMPORARY".equals(r.residencyStatus)) return;
        events.findFirstByResidentIdAndEventTypeAndFromDateLessThanEqualOrderByFromDateDescIdDesc(
                        r.id, "TEMPORARY", day)
                .filter(stay -> stay.toDate != null && stay.toDate.isBefore(day))
                .ifPresent(stay -> r.residencyStatus = "PERMANENT");
    }

    /** Tự mở đợt tạm trú khi một người tạm trú vào sổ. */
    void recordTemporaryEntry(Resident r, LocalDate day, long actor) {
        if (!"TEMPORARY".equals(r.residencyStatus)) return;
        var entry = new ResidencyEvent();
        entry.residentId = r.id;
        entry.apartmentId = r.apartmentId;
        entry.eventType = "TEMPORARY";
        entry.fromDate = day;
        entry.reason = "Đăng ký thành viên tạm trú";
        entry.recordedBy = actor;
        entry.createdAt = VnTime.nowUtc();
        events.save(entry);
    }

    /** Căn hộ có người đang ở thì là {@code OCCUPIED}, người cuối cùng rời đi thì về {@code VACANT}. */
    void refreshOccupancy(long apartmentId) {
        var apartment = apartments.lockById(apartmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Apartment", apartmentId));
        apartment.status = members.hasActiveMember(apartmentId) ? "OCCUPIED" : "VACANT";
    }
}
