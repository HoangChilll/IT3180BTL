package congnghephanmem.backend.residency.dto;

import com.fasterxml.jackson.annotation.JsonSetter;
import com.fasterxml.jackson.annotation.Nulls;
import congnghephanmem.backend.entity.HouseholdBook;
import congnghephanmem.backend.entity.RepresentativeHistory;
import congnghephanmem.backend.residency.dto.ResidentDtos.ResidentResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.time.LocalDate;
import java.util.List;

/** Sổ hộ, người đại diện và thành viên (A11–A17, A20). */
public final class HouseholdDtos {
    private HouseholdDtos() {}

    public record HouseholdBookSummaryResponse(
            Long id,
            String bookNo,
            Long apartmentId,
            LocalDate issuedOn,
            LocalDate closedOn,
            Long sourceBookId) {
        public static HouseholdBookSummaryResponse of(HouseholdBook b) {
            return new HouseholdBookSummaryResponse(
                    b.id, b.bookNo, b.apartmentId, b.issuedOn, b.closedOn, b.sourceBookId);
        }
    }

    public record HouseholdBookResponse(
            Long id,
            String bookNo,
            Long apartmentId,
            LocalDate issuedOn,
            LocalDate closedOn,
            Long sourceBookId,
            LocalDate asOf,
            RepresentativeResponse representative,
            List<MemberResponse> members) {}

    public record OpenHouseholdBookRequest(
            @NotBlank @Size(max = 40) String bookNo,
            @NotNull LocalDate issuedOn,
            @NotNull @Valid RepresentativeRequest representative) {}

    public static class UpdateHouseholdBookRequest {
        @JsonSetter(nulls = Nulls.FAIL)
        @Size(max = 40)
        @Pattern(regexp = "(?s).*\\S.*")
        public String bookNo;

        @JsonSetter(nulls = Nulls.FAIL)
        public LocalDate issuedOn;

        @JsonSetter(nulls = Nulls.FAIL)
        public LocalDate closedOn;
    }

    public record RepresentativeRequest(
            @NotBlank @Size(max = 100) String residentName,
            @NotBlank @Pattern(regexp = "[0-9]{12}") String cccd,
            @NotBlank @Size(max = 20) String phone,
            @Size(max = 255) String note) {}

    public record RepresentativeResponse(
            Long id,
            Long apartmentId,
            String residentName,
            String cccd,
            String phone,
            LocalDate effectiveDate,
            LocalDate endDate,
            String note,
            Long updatedBy) {
        public static RepresentativeResponse of(RepresentativeHistory r) {
            return new RepresentativeResponse(
                    r.id,
                    r.apartmentId,
                    r.residentName,
                    r.cccd,
                    r.phone,
                    r.effectiveDate,
                    r.endDate,
                    r.note,
                    r.updatedBy);
        }
    }

    public record ChangeRepresentativeRequest(
            @NotNull LocalDate effectiveDate,
            @NotBlank @Size(max = 100) String residentName,
            @NotBlank @Pattern(regexp = "[0-9]{12}") String cccd,
            @NotBlank @Size(max = 20) String phone,
            @Size(max = 255) String note,
            List<@NotNull @Valid MemberRelationshipRequest> memberRelationships) {}

    public record MemberRelationshipRequest(
            @NotNull Long residentId,
            @NotBlank @Pattern(regexp = "HEAD|SPOUSE|CHILD|PARENT|OTHER") String relationship) {}

    public record SplitHouseholdRequest(
            @NotNull Long targetApartmentId,
            @NotBlank @Size(max = 40) String bookNo,
            @NotNull LocalDate effectiveDate,
            @NotNull @Valid RepresentativeRequest representative,
            @NotNull @NotEmpty List<@NotNull @Valid MemberRelationshipRequest> members,
            @Valid RepresentativeRequest replacementRepresentative) {}

    public record SplitHouseholdResponse(
            long sourceBookId,
            long newBookId,
            long targetApartmentId,
            LocalDate effectiveDate,
            List<Long> movedResidentIds) {}

    public record NewResidentRequest(
            @NotBlank @Size(max = 100) String fullName,
            @NotBlank @Pattern(regexp = "[0-9]{12}") String cccd,
            @NotNull LocalDate dob,
            @NotBlank @Pattern(regexp = "MALE|FEMALE|OTHER") String gender,
            @Size(max = 20) String phone,
            @Size(max = 100) String occupation) {}

    public record AddMemberRequest(
            @NotNull LocalDate fromDate,
            @NotBlank @Pattern(regexp = "HEAD|SPOUSE|CHILD|PARENT|OTHER") String relationship,
            @NotBlank @Pattern(regexp = "PERMANENT|TEMPORARY") String residencyStatus,
            Long residentId,
            @Valid NewResidentRequest newResident) {}

    public record MemberResponse(
            Long membershipId,
            Long residentId,
            String fullName,
            String relationship,
            LocalDate fromDate,
            LocalDate toDate) {}

    public record AddMemberResponse(
            long householdBookId, MemberResponse member, ResidentResponse resident) {}
}
