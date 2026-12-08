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
}
