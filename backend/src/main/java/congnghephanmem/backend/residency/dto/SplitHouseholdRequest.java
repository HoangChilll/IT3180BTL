package congnghephanmem.backend.residency.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.time.LocalDate;
import java.util.List;

public record SplitHouseholdRequest(
        @NotNull Long targetApartmentId,
        @NotBlank @Size(max = 40) String bookNo,
        @NotNull LocalDate effectiveDate,
        @NotNull @Valid RepresentativeRequest representative,
        @NotNull @NotEmpty List<@NotNull @Valid MemberRelationshipRequest> members,
        @Valid RepresentativeRequest replacementRepresentative) {}
