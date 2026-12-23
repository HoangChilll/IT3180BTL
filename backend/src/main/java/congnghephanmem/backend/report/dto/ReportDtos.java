package congnghephanmem.backend.report.dto;

import congnghephanmem.backend.common.page.PageResponse;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;

/**
 * DTOs for C06-C08 report endpoints.
 */
public final class ReportDtos {
    private ReportDtos() {}

    public record CollectionBucketDto(
            String bucket,
            BigDecimal billed,
            BigDecimal allocatedToInvoices,
            BigDecimal outstanding,
            BigDecimal collectionPercent,
            BigDecimal cashFees,
            BigDecimal cashUtilities,
            BigDecimal cashDonations,
            BigDecimal cashTotal
    ) {}

    public record CollectionReportResponse(
            String fromPeriod,
            String toPeriod,
            String groupBy,
            LocalDate asOf,
            List<CollectionBucketDto> rows
    ) {}

    public record BalanceRowDto(
            Long apartmentId,
            String apartmentCode,
            short floor,
            String apartmentType,
            BigDecimal billed,
            BigDecimal paidAmount,
            BigDecimal outstanding,
            String status
    ) {}

    public record ApartmentBalanceReportResponse(
            String period,
            LocalDate asOf,
            PageResponse<BalanceRowDto> rows,
            BigDecimal totalBilled,
            BigDecimal totalPaid,
            BigDecimal totalOutstanding
    ) {}

    public record DonorRowDto(
            String apartmentCode,
            String payerName,
            OffsetDateTime paymentDate,
            BigDecimal amount
    ) {}

    public record DonorApartmentDto(
            String apartmentCode,
            BigDecimal totalAmount
    ) {}

    public record DonationReportResponse(
            Long campaignId,
            String campaignName,
            String audience,
            List<DonorRowDto> entries,
            List<DonorApartmentDto> byApartment,
            BigDecimal totalAmount
    ) {}
}
