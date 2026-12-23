package congnghephanmem.backend.residency.dto;

import com.fasterxml.jackson.annotation.JsonSetter;
import com.fasterxml.jackson.annotation.Nulls;
import congnghephanmem.backend.common.VnTime;
import congnghephanmem.backend.entity.Resident;
import jakarta.validation.constraints.*;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.Optional;

/** Cư dân (A18, A19, A21). */
public final class ResidentDtos {
    private ResidentDtos() {}

    public record ResidentSearchRequest(
            String q,
            Long apartmentId,
            Long householdBookId,
            @Pattern(regexp = "PERMANENT|TEMPORARY|ABSENT|MOVED_OUT") String residencyStatus,
            @Min(0) Integer page,
            @Min(1) Integer size) {}

    public record ResidentSummaryResponse(
            Long id,
            Long apartmentId,
            String fullName,
            String cccd,
            LocalDate dob,
            String gender,
            String relationship,
            String residencyStatus) {}

    public record ResidentResponse(
            Long id,
            Long apartmentId,
            String fullName,
            String cccd,
            LocalDate dob,
            String gender,
            String relationship,
            String residencyStatus,
            Long householdBookId,
            String phone,
            String occupation,
            OffsetDateTime createdAt) {
        public static ResidentResponse of(
                Resident r, Long apartment, String relation, String status, Long book) {
            return new ResidentResponse(
                    r.id,
                    apartment,
                    r.fullName,
                    r.cccd,
                    r.dob,
                    r.gender,
                    relation,
                    status,
                    book,
                    r.phone,
                    r.occupation,
                    VnTime.fromUtc(r.createdAt));
        }
    }

    public static class UpdateResidentRequest {
        @JsonSetter(nulls = Nulls.FAIL)
        @Size(max = 100)
        @Pattern(regexp = "(?s).*\\S.*")
        public String fullName;

        @JsonSetter(nulls = Nulls.FAIL)
        @Pattern(regexp = "[0-9]{12}")
        public String cccd;

        @JsonSetter(nulls = Nulls.FAIL)
        public LocalDate dob;

        @JsonSetter(nulls = Nulls.FAIL)
        @Pattern(regexp = "MALE|FEMALE|OTHER")
        public String gender;

        public Optional<@Size(max = 20) String> phone;
        public Optional<@Size(max = 100) String> occupation;
    }
}
