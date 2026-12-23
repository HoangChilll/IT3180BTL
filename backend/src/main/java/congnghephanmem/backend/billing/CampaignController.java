package congnghephanmem.backend.billing;

import congnghephanmem.backend.billing.dto.CampaignDtos.Campaign;
import congnghephanmem.backend.billing.dto.CampaignDtos.CreateCampaign;
import congnghephanmem.backend.billing.dto.CampaignDtos.UpdateCampaign;
import congnghephanmem.backend.common.page.PageResponse;
import congnghephanmem.backend.common.page.Paging;
import congnghephanmem.backend.enums.CampaignStatus;
import java.time.LocalDate;
import org.springframework.format.annotation.DateTimeFormat.ISO;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** API đợt đóng góp. */
@RestController
@RequestMapping("/api/v1")
public class CampaignController {
    private final CampaignService service;

    public CampaignController(CampaignService service) {
        this.service = service;
    }

    /** B03 */
    @GetMapping("/donation-campaigns")
    public PageResponse<Campaign> listCampaigns(
            @RequestParam(required = false) CampaignStatus status,
            @RequestParam(required = false) @DateTimeFormat(iso = ISO.DATE) LocalDate activeOn,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return service.listCampaigns(status, activeOn, Paging.of(page, size));
    }

    /** B04 */
    @GetMapping("/donation-campaigns/{id}")
    public Campaign getCampaign(@PathVariable long id) {
        return service.getCampaign(id);
    }

    /** B05 */
    @PostMapping("/donation-campaigns")
    @ResponseStatus(HttpStatus.CREATED)
    public Campaign createCampaign(@RequestBody CreateCampaign body) {
        return service.createCampaign(body);
    }

    /** B06 */
    @PatchMapping("/donation-campaigns/{id}")
    public Campaign updateCampaign(@PathVariable long id, @RequestBody UpdateCampaign body) {
        return service.updateCampaign(id, body);
    }
}
