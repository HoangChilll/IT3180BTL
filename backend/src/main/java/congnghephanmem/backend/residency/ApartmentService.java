package congnghephanmem.backend.residency;

import congnghephanmem.backend.common.VnTime;
import congnghephanmem.backend.common.error.ResourceNotFoundException;
import congnghephanmem.backend.common.page.PageResponse;
import congnghephanmem.backend.common.page.Paging;
import congnghephanmem.backend.entity.Apartment;
import congnghephanmem.backend.repository.ApartmentRepository;
import congnghephanmem.backend.repository.Filters;
import congnghephanmem.backend.repository.HouseholdMembershipRepository;
import congnghephanmem.backend.repository.RepresentativeHistoryRepository;
import congnghephanmem.backend.residency.dto.ApartmentDtos.ApartmentResponse;
import congnghephanmem.backend.residency.dto.ApartmentDtos.ApartmentSearchRequest;
import congnghephanmem.backend.residency.dto.ApartmentDtos.ApartmentSummaryResponse;
import congnghephanmem.backend.residency.dto.ApartmentDtos.CreateApartmentRequest;
import congnghephanmem.backend.residency.dto.ApartmentDtos.UpdateApartmentRequest;
import java.util.HashMap;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Hồ sơ căn hộ (A07–A10). */
@Service
@Transactional
public class ApartmentService {
    private final ApartmentRepository apartments;
    private final RepresentativeHistoryRepository representatives;
    private final HouseholdMembershipRepository members;

    public ApartmentService(
            ApartmentRepository apartments,
            RepresentativeHistoryRepository representatives,
            HouseholdMembershipRepository members) {
        this.apartments = apartments;
        this.representatives = representatives;
        this.members = members;
    }

    @Transactional(readOnly = true)
    public PageResponse<ApartmentSummaryResponse> listApartments(ApartmentSearchRequest query) {
        var filter =
                Filters.<Apartment>contains(query.code(), "code")
                        .and(Filters.equal("floor", query.floor()))
                        .and(Filters.equal("apartmentType", query.apartmentType()))
                        .and(Filters.equal("status", query.status()));
        var page = apartments.findAll(filter, Paging.sortedBy("code", query.page(), query.size()));
        // Lấy đại diện và số người của cả trang trong hai truy vấn, thay vì hai truy vấn cho mỗi căn.
        var day = VnTime.today();
        var ids = page.map(a -> a.id).getContent();
        var names = new HashMap<Long, String>();
        for (var rep : representatives.atAll(ids, day)) names.putIfAbsent(rep.apartmentId, rep.residentName);
        var counts = new HashMap<Long, Long>();
        for (var row : members.countAtAll(ids, day)) counts.put(row.getApartmentId(), row.getTotal());
        return PageResponse.from(page.map(a -> row(a, names.get(a.id), counts.getOrDefault(a.id, 0L))));
    }

    @Transactional(readOnly = true)
    public ApartmentResponse getApartment(long id) {
        var a = apartments.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Apartment", id));
        var day = VnTime.today();
        return new ApartmentResponse(
                a.id,
                a.code,
                a.floor,
                a.area,
                a.apartmentType,
                a.status,
                representatives.at(a.id, day).map(r -> r.residentName).orElse(null),
                members.countAt(a.id, day),
                a.notes,
                VnTime.fromUtc(a.createdAt));
    }

    public ApartmentResponse createApartment(CreateApartmentRequest input) {
        var a = new Apartment();
        a.status = "VACANT";
        a.createdAt = VnTime.nowUtc();
        a.code = input.code().strip();
        a.floor = input.floor();
        a.area = input.area();
        a.apartmentType = input.apartmentType();
        if (input.status() != null) a.status = input.status();
        a.notes = input.notes();
        return getApartment(apartments.save(a).id);
    }

    public ApartmentResponse updateApartment(long id, UpdateApartmentRequest input) {
        var a = apartments.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Apartment", id));
        if (input.code != null) a.code = input.code.strip();
        if (input.floor != null) a.floor = input.floor;
        if (input.area != null) a.area = input.area;
        if (input.apartmentType != null) a.apartmentType = input.apartmentType;
        if (input.status != null) a.status = input.status;
        if (input.notes != null) a.notes = input.notes.orElse(null);
        return getApartment(id);
    }

    private static ApartmentSummaryResponse row(Apartment a, String representative, long occupants) {
        return new ApartmentSummaryResponse(
                a.id,
                a.code,
                a.floor,
                a.area,
                a.apartmentType,
                a.status,
                representative,
                occupants);
    }
}
