package congnghephanmem.backend.dto.request;

import jakarta.validation.constraints.*;

public record PaginationRequest(@Min(0) Integer page, @Min(1) Integer size) {}
