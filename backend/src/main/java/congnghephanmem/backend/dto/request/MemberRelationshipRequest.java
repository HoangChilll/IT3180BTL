package congnghephanmem.backend.dto.request;

import jakarta.validation.constraints.*;

public record MemberRelationshipRequest(
        @NotNull Long residentId,
        @NotBlank @Pattern(regexp = "HEAD|SPOUSE|CHILD|PARENT|OTHER") String relationship) {}
