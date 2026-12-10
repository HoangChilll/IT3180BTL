package congnghephanmem.backend.dto.request;

import jakarta.validation.constraints.*;

import java.time.LocalDate;

public record EndResidencyEventRequest(@NotNull LocalDate toDate) {}
