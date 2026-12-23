package congnghephanmem.backend.residency;

import congnghephanmem.backend.common.VnTime;
import congnghephanmem.backend.common.error.ResourceNotFoundException;
import congnghephanmem.backend.common.page.PageResponse;
import congnghephanmem.backend.common.page.Paging;
import congnghephanmem.backend.repository.RepresentativeHistoryRepository;
import congnghephanmem.backend.repository.ResidentRepository;
import congnghephanmem.backend.repository.ResidentSnapshot;
import congnghephanmem.backend.residency.dto.ResidentDtos.ResidentResponse;
import congnghephanmem.backend.residency.dto.ResidentDtos.ResidentSearchRequest;
import congnghephanmem.backend.residency.dto.ResidentDtos.ResidentSummaryResponse;
import congnghephanmem.backend.residency.dto.ResidentDtos.UpdateResidentRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Hồ sơ cư dân (A18, A19, A21). */
@Service
@Transactional
public class ResidentService {
    private final ResidentRepository residents;
    private final RepresentativeHistoryRepository representatives;

    public ResidentService(ResidentRepository residents, RepresentativeHistoryRepository representatives) {
        this.residents = residents;
        this.representatives = representatives;
    }

    @Transactional(readOnly = true)
    public PageResponse<ResidentSummaryResponse> listResidents(ResidentSearchRequest query) {
        var result =
                residents.snapshots(
                        VnTime.today(),
                        null,
                        query.q(),
                        query.apartmentId(),
                        query.householdBookId(),
                        query.residencyStatus(),
                        Paging.sortedBy("id", query.page(), query.size()));
        return PageResponse.from(result.map(ResidentSnapshot::row));
    }

    @Transactional(readOnly = true)
    public ResidentResponse getResident(long id) {
        var snapshot = residents.snapshotOf(id, VnTime.today());
        if (snapshot.isPresent()) {
            var s = snapshot.get();
            return ResidentResponse.of(
                    s.resident(), s.apartmentId(), s.relationship(), s.status(), s.bookId());
        }
        var r = residents.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Resident", id));
        return ResidentResponse.of(r, r.apartmentId, r.relationship, r.residencyStatus, null);
    }

    public ResidentResponse updateResident(long id, UpdateResidentRequest input) {
        var r = residents.lockById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Resident", id));
        // Người đại diện nhận diện bằng CCCD, nên sửa CCCD hoặc họ tên phải sửa cả bản ghi đại diện đang hiệu lực.
        for (var rep : representatives.findByCccdAndEndDateIsNull(r.cccd)) {
            if (input.fullName != null) rep.residentName = input.fullName;
            if (input.cccd != null) rep.cccd = input.cccd;
        }
        if (input.fullName != null) r.fullName = input.fullName;
        if (input.cccd != null) r.cccd = input.cccd;
        if (input.dob != null) r.dob = input.dob;
        if (input.gender != null) r.gender = input.gender;
        if (input.phone != null) r.phone = input.phone.orElse(null);
        if (input.occupation != null) r.occupation = input.occupation.orElse(null);
        return getResident(id);
    }
}
