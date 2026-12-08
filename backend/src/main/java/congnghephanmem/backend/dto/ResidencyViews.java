package congnghephanmem.backend.dto;

import java.time.*;
import java.math.BigDecimal;
import java.util.List;
import congnghephanmem.backend.entity.*;

public final class ResidencyViews {
    private ResidencyViews() {}

    public record ApartmentRow(Long id,String code,Short floor,BigDecimal area,String apartmentType,String status,
                               String representativeName,long residentCount) {}
    public record ApartmentDetail(Long id,String code,Short floor,BigDecimal area,String apartmentType,String status,
                                  String representativeName,long residentCount,String notes,LocalDateTime createdAt) {}
    public record BookRow(Long id,String bookNo,Long apartmentId,LocalDate issuedOn,LocalDate closedOn,Long sourceBookId) {
        public static BookRow of(HouseholdBook b) {
            return new BookRow(b.id,b.bookNo,b.apartmentId,b.issuedOn,b.closedOn,b.sourceBookId);
        }
    }
    public record Representative(Long id,Long apartmentId,String residentName,String cccd,String phone,
                                 LocalDate effectiveDate,LocalDate endDate,String note,Long updatedBy) {
        public static Representative of(RepresentativeHistory r) {
            return new Representative(r.id,r.apartmentId,r.residentName,r.cccd,r.phone,r.effectiveDate,r.endDate,r.note,r.updatedBy);
        }
    }
    public record MemberRow(Long membershipId,Long residentId,String fullName,String relationship,LocalDate fromDate,LocalDate toDate) {}
    public record BookDetail(Long id,String bookNo,Long apartmentId,LocalDate issuedOn,LocalDate closedOn,Long sourceBookId,
                             LocalDate asOf,Representative representative,List<MemberRow> members) {}

    public record ResidentRow(Long id,Long apartmentId,String fullName,String cccd,LocalDate dob,String gender,
                              String relationship,String residencyStatus) {}

    public record ResidentSnapshot(Resident resident,Long apartmentId,String apartmentCode,Long bookId,
                                   String relationship,String status) {
        public ResidentRow row() {
            return new ResidentRow(resident.id,apartmentId,resident.fullName,resident.cccd,resident.dob,resident.gender,
                    relationship,status);
        }
    }

    public record ResidentDetail(Long id,Long apartmentId,String fullName,String cccd,LocalDate dob,String gender,String relationship,
                                 String residencyStatus,Long householdBookId,String phone,String occupation,LocalDateTime createdAt) {
        public static ResidentDetail of(Resident r,Long apartment,String relation,String status,Long book) {
            return new ResidentDetail(r.id,apartment,r.fullName,r.cccd,r.dob,r.gender,relation,status,
                    book,r.phone,r.occupation,r.createdAt);
        }
    }

    public record RosterRow(Long residentId,String fullName,String cccd,Long apartmentId,String apartmentCode,
                            Long householdBookId,String relationship,String residencyStatus,List<ResidencyEvent> events) {}
    public record RosterReport(LocalDate asOf,ApiPage<RosterRow> rows) {}
}
