package congnghephanmem.backend.residency.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.time.LocalDate;

public record AddMemberRequest(
        @NotNull LocalDate fromDate,
        @NotBlank @Pattern(regexp = "HEAD|SPOUSE|CHILD|PARENT|OTHER") String relationship,
        @NotBlank @Pattern(regexp = "PERMANENT|TEMPORARY") String residencyStatus,
        Long residentId,
        @Valid NewResidentRequest newResident) {}
