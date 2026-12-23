package congnghephanmem.backend.residency.dto;

import congnghephanmem.backend.common.page.PageResponse;
import java.time.LocalDate;

public record RosterResponse(LocalDate asOf, PageResponse<RosterRowResponse> rows) {}
