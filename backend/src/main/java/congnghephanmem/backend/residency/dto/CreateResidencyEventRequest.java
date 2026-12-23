package congnghephanmem.backend.residency.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.time.LocalDate;

public record CreateResidencyEventRequest(
        @NotBlank @Pattern(regexp = "TEMPORARY|ABSENT|MOVE") String eventType,
        @NotNull LocalDate fromDate,
        @NotBlank @Size(max = 500) String reason,
        LocalDate toDate,
        Long destinationApartmentId,
        @Pattern(regexp = "HEAD|SPOUSE|CHILD|PARENT|OTHER") String destinationRelationship,
        @Valid RepresentativeRequest replacementRepresentative) {}
