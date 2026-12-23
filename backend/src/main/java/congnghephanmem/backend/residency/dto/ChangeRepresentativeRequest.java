package congnghephanmem.backend.residency.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.time.LocalDate;
import java.util.List;

public record ChangeRepresentativeRequest(
        @NotNull LocalDate effectiveDate,
        @NotBlank @Size(max = 100) String residentName,
        @NotBlank @Pattern(regexp = "[0-9]{12}") String cccd,
        @NotBlank @Size(max = 20) String phone,
        @Size(max = 255) String note,
        List<@NotNull @Valid MemberRelationshipRequest> memberRelationships) {}
