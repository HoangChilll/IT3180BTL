package congnghephanmem.backend.billing;

import static congnghephanmem.backend.billing.BillingRules.emptyPatch;
import static congnghephanmem.backend.billing.BillingRules.invalid;
import static congnghephanmem.backend.billing.BillingRules.requireText;
import static congnghephanmem.backend.billing.BillingRules.required;

import congnghephanmem.backend.billing.FilteredQuery.Where;
import congnghephanmem.backend.billing.dto.CampaignDtos.Campaign;
import congnghephanmem.backend.billing.dto.CampaignDtos.CreateCampaign;
import congnghephanmem.backend.billing.dto.CampaignDtos.UpdateCampaign;
import congnghephanmem.backend.common.VnTime;
import congnghephanmem.backend.common.error.ApiException;
import congnghephanmem.backend.common.page.PageResponse;
import congnghephanmem.backend.entity.DonationCampaign;
import congnghephanmem.backend.enums.CampaignStatus;
import congnghephanmem.backend.repository.DonationCampaignRepository;
import congnghephanmem.backend.security.CurrentStaff;
import java.time.LocalDate;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Đợt đóng góp tự nguyện (B03–B06). */
@Service
@Transactional(readOnly = true)
public class CampaignService {
    private static final String ACTIVE = "ACTIVE";
    private static final String CLOSED = "CLOSED";

    private final DonationCampaignRepository campaigns;
    private final FilteredQuery query;
    private final CurrentStaff currentStaff;

    public CampaignService(DonationCampaignRepository campaigns, FilteredQuery query, CurrentStaff currentStaff) {
        this.campaigns = campaigns;
        this.query = query;
        this.currentStaff = currentStaff;
    }

    /** B03: tìm đợt đóng góp; {@code activeOn} chỉ lấy đợt đang mở có thời hạn chứa ngày đó. */
    public PageResponse<Campaign> listCampaigns(CampaignStatus status, LocalDate activeOn, Pageable pageable) {
        Where where = new Where()
                .eq("x.status", "status", status == null ? null : status.name())
                .add("x.status = 'ACTIVE' and x.startDate <= :activeOn and x.endDate >= :activeOn",
                        "activeOn", activeOn);
        Page<DonationCampaign> page = query.page(DonationCampaign.class, where, "x.startDate desc, x.id desc", pageable);
        return PageResponse.from(page.map(CampaignService::toCampaign));
    }

    /** B04 */
    public Campaign getCampaign(long id) {
        return toCampaign(campaigns.findById(id).orElseThrow(() -> campaignNotFound(id)));
    }

    /** B05: tạo đợt đóng góp ở trạng thái {@code ACTIVE}. */
    @Transactional
    public Campaign createCampaign(CreateCampaign input) {
        DonationCampaign campaign = new DonationCampaign();
        campaign.name = requireText(input.name(), "name", 255);
        campaign.purpose = requireText(input.purpose(), "purpose", 500);
        campaign.organizer = requireText(input.organizer(), "organizer", 255);
        campaign.startDate = required(input.startDate(), "startDate");
        campaign.endDate = required(input.endDate(), "endDate");
        requireDateOrder(campaign.startDate, campaign.endDate);
        campaign.status = ACTIVE;
        campaign.createdBy = currentStaff.id();
        campaign.createdAt = VnTime.nowUtc();
        return toCampaign(campaigns.saveAndFlush(campaign));
    }

    /**
     * B06: sửa thông tin hoặc đóng đợt. Khóa dòng đợt đóng góp như C02 khi thu tiền, nên khoản thu ghi sau khi
     * đóng đợt sẽ thấy trạng thái {@code CLOSED}.
     */
    @Transactional
    public Campaign updateCampaign(long id, UpdateCampaign input) {
        boolean editsInfo = input.name() != null || input.purpose() != null || input.organizer() != null
                || input.startDate() != null || input.endDate() != null;
        if (!editsInfo && input.status() == null) {
            throw emptyPatch();
        }

        DonationCampaign campaign = campaigns.findLockedById(id)
                .orElseThrow(() -> campaignNotFound(id));

        if (CLOSED.equals(campaign.status)) {
            if (editsInfo) {
                throw new ApiException(HttpStatus.CONFLICT, "CAMPAIGN_CLOSED",
                        "Đợt đóng góp đã đóng, không thể sửa thông tin");
            }
            return toCampaign(campaign);
        }

        if (input.name() != null) {
            campaign.name = requireText(input.name(), "name", 255);
        }
        if (input.purpose() != null) {
            campaign.purpose = requireText(input.purpose(), "purpose", 500);
        }
        if (input.organizer() != null) {
            campaign.organizer = requireText(input.organizer(), "organizer", 255);
        }
        LocalDate startDate = input.startDate() != null ? input.startDate() : campaign.startDate;
        LocalDate endDate = input.endDate() != null ? input.endDate() : campaign.endDate;
        requireDateOrder(startDate, endDate);
        campaign.startDate = startDate;
        campaign.endDate = endDate;
        if (input.status() != null) {
            campaign.status = CLOSED;
        }
        campaigns.flush();
        return toCampaign(campaign);
    }

    private static void requireDateOrder(LocalDate startDate, LocalDate endDate) {
        if (endDate.isBefore(startDate)) {
            throw invalid("endDate phải bằng hoặc sau startDate");
        }
    }

    private static Campaign toCampaign(DonationCampaign c) {
        return new Campaign(c.id, c.name, c.purpose, c.organizer, c.startDate, c.endDate,
                CampaignStatus.valueOf(c.status), c.createdBy, VnTime.fromUtc(c.createdAt));
    }

    private static ApiException campaignNotFound(long id) {
        return new ApiException(HttpStatus.NOT_FOUND, "CAMPAIGN_NOT_FOUND", "Không tìm thấy đợt đóng góp " + id);
    }
}
