package congnghephanmem.backend.residency;

import congnghephanmem.backend.common.VnTime;
import congnghephanmem.backend.common.page.PageResponse;
import congnghephanmem.backend.common.page.Paging;
import congnghephanmem.backend.repository.ApartmentRepository;
import congnghephanmem.backend.repository.ResidencyEventRepository;
import congnghephanmem.backend.repository.ResidentRepository;
import congnghephanmem.backend.repository.UserRepository;
import congnghephanmem.backend.residency.dto.ResidencyEventDtos.ResidencyEventResponse;
import congnghephanmem.backend.residency.dto.RosterDtos.RosterResponse;
import congnghephanmem.backend.residency.dto.RosterDtos.RosterRowResponse;
import congnghephanmem.backend.residency.dto.RosterDtos.RosterSearchRequest;
import java.time.LocalDate;
import java.util.List;
import java.util.stream.Collectors;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Báo cáo nhân khẩu tại một ngày chốt (A26). */
@Service
@Transactional(readOnly = true)
public class RosterService {
    private static final int EXPORT_BATCH = 500;

    private final ResidentRepository residents;
    private final ResidencyEventRepository events;
    private final UserRepository users;
    private final ApartmentRepository apartments;

    public RosterService(
            ResidentRepository residents,
            ResidencyEventRepository events,
            UserRepository users,
            ApartmentRepository apartments) {
        this.residents = residents;
        this.events = events;
        this.users = users;
        this.apartments = apartments;
    }

    public RosterResponse getRoster(LocalDate asOf, RosterSearchRequest query) {
        var day = dayOf(asOf);
        var page = rosterPage(day, query.apartmentId(), query.residencyStatus(),
                Paging.sortedBy("id", query.page(), query.size()));
        return new RosterResponse(day, PageResponse.from(page));
    }

    /** Xuất mọi dòng khớp bộ lọc, đọc theo từng lô để không giữ hết dữ liệu trong bộ nhớ. */
    public byte[] exportRoster(LocalDate asOf, RosterSearchRequest query) {
        var day = dayOf(asOf);
        var staffNames = users.findAll().stream().collect(Collectors.toMap(u -> u.id, u -> u.fullName));
        var apartmentCodes = apartments.findAll().stream().collect(Collectors.toMap(a -> a.id, a -> a.code));
        return RosterExcel.render(day, staffNames, apartmentCodes, consumer -> {
            Pageable request = PageRequest.of(0, EXPORT_BATCH, Sort.by("id"));
            while (true) {
                var page = rosterPage(day, query.apartmentId(), query.residencyStatus(), request);
                page.forEach(consumer);
                if (!page.hasNext()) break;
                request = page.nextPageable();
            }
        });
    }

    /** Ngày chốt; bỏ trống thì lấy hôm nay. */
    static LocalDate dayOf(LocalDate asOf) {
        return asOf == null ? VnTime.today() : asOf;
    }

    /** Nhân khẩu tại ngày chốt, kèm các biến động của họ đến ngày đó. */
    private Page<RosterRowResponse> rosterPage(
            LocalDate day,
            Long apartment,
            String status,
            Pageable pageable) {
        var page = residents.snapshots(day, null, null, apartment, null, status, pageable);
        var ids = page.stream().map(s -> s.resident().id).toList();
        var history =
                events
                        .findByResidentIdInAndFromDateLessThanEqualOrderByFromDateDescIdDesc(
                                ids, day)
                        .stream()
                        .map(ResidencyEventResponse::of)
                        .collect(
                                Collectors.groupingBy(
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
}
