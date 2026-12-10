package congnghephanmem.backend.dto.response;

import congnghephanmem.backend.dto.ApiPage;

import java.time.LocalDate;

public record RosterResponse(LocalDate asOf, ApiPage<RosterRowResponse> rows) {}
