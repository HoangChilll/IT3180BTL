package congnghephanmem.backend.residency.dto;

import jakarta.validation.constraints.*;
import java.time.LocalDate;

public record EndResidencyEventRequest(@NotNull LocalDate toDate) {}
