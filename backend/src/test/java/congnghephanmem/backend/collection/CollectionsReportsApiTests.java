package congnghephanmem.backend.collection;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import congnghephanmem.backend.support.ApiIntegrationSupport;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MvcResult;

/** Kiểm tra tích hợp phân hệ thu tiền và báo cáo (C01-C08) trên MySQL thật. */
@WithMockUser(roles = "ACCOUNTANT")
class CollectionsReportsApiTests extends ApiIntegrationSupport {

    private record SeedIds(long cashierId, long apartmentId, long invoiceId, long campaignId) {}

    private SeedIds seedBillingData() {
        db.update("INSERT INTO roles(code, name) VALUES ('CASHIER', 'Thủ quỹ')");
        db.update("""
                INSERT INTO users(username, password_hash, full_name, role_code, status)
                VALUES ('tq.test', '!DISABLED!', 'Hoàng Lan Anh', 'CASHIER', 'ACTIVE')
                """);
        long cashierId = db.queryForObject("SELECT id FROM users WHERE username = 'tq.test'", Long.class);

        db.update("""
                INSERT INTO apartments(code, floor, area, apartment_type, status)
                VALUES ('P501', 5, 75.50, '2PN', 'OCCUPIED')
                """);
        long apartmentId = db.queryForObject("SELECT id FROM apartments WHERE code = 'P501'", Long.class);

        db.update("""
                INSERT INTO fee_invoices(apartment_id, period, fee_type, title, area_snapshot, amount, generated_by)
                VALUES (?, '2026-12-01', 'MANAGEMENT', 'Phí quản lý tháng 12/2026', 75.50, 755000, ?)
                """, apartmentId, cashierId);
        long invoiceId = db.queryForObject(
                "SELECT id FROM fee_invoices WHERE apartment_id = ? AND period = '2026-12-01'", Long.class, apartmentId);

        db.update("""
                INSERT INTO donation_campaigns(name, purpose, organizer, start_date, end_date, status, created_by)
                VALUES ('Quỹ khuyến học', 'Hỗ trợ học sinh', 'Ban quản trị', '2026-12-01', '2026-12-31', 'ACTIVE', ?)
                """, cashierId);
        long campaignId = db.queryForObject(
                "SELECT id FROM donation_campaigns WHERE name = 'Quỹ khuyến học'", Long.class);

        return new SeedIds(cashierId, apartmentId, invoiceId, campaignId);
    }

    @Test
    void looksUpDebtsCreatesIdempotentReceiptAndExportsPdf() throws Exception {
        SeedIds seed = seedBillingData();

        mvc.perform(get("/api/v1/debts")
                        .param("apartmentCode", "P501")
                        .param("throughPeriod", "2026-12"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.apartmentCode").value("P501"))
                .andExpect(jsonPath("$.totalOutstanding").value(755000))
                .andExpect(jsonPath("$.items.length()").value(1));

        String key = "11111111-1111-4111-8111-111111111111";
        String body = """
                {
                  "apartmentId": %d,
                  "payerName": "Nguyễn Văn A",
                  "paymentMethod": "CASH",
                  "allowPublicDisclosure": true,
                  "items": [
                    {"sourceKind": "INVOICE", "sourceId": %d, "amount": 500000},
                    {"sourceKind": "DONATION", "sourceId": %d, "amount": 200000}
                  ]
                }
                """.formatted(seed.apartmentId(), seed.invoiceId(), seed.campaignId());

        MvcResult created = mvc.perform(post("/api/v1/receipts")
                        .header("Idempotency-Key", key)
                        .with(signedIn(seed.cashierId()))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.totalAmount").value(700000))
                .andExpect(jsonPath("$.cashierName").value("Hoàng Lan Anh"))
                .andExpect(jsonPath("$.items.length()").value(2))
                .andReturn();

        String receiptJson = created.getResponse().getContentAsString();
        Number receiptId = com.jayway.jsonpath.JsonPath.read(receiptJson, "$.id");
        String receiptNo = com.jayway.jsonpath.JsonPath.read(receiptJson, "$.receiptNo");

        // Gửi lại cùng Idempotency-Key trả về 200 OK và không tạo phiếu trùng.
        mvc.perform(post("/api/v1/receipts")
                        .header("Idempotency-Key", key)
                        .with(signedIn(seed.cashierId()))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(receiptId.longValue()))
                .andExpect(jsonPath("$.receiptNo").value(receiptNo));

        // Công nợ còn lại của hóa đơn phải giảm xuống 255000 (PARTIAL).
        mvc.perform(get("/api/v1/debts")
                        .param("apartmentCode", "P501")
                        .param("throughPeriod", "2026-12"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalOutstanding").value(255000))
                .andExpect(jsonPath("$.items[0].status").value("PARTIAL"));

        // Xuất PDF phiếu thu.
        MvcResult pdfResult = mvc.perform(get("/api/v1/receipts/" + receiptId + "/pdf"))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.APPLICATION_PDF))
                .andReturn();
        assertThat(new String(pdfResult.getResponse().getContentAsByteArray(), 0, 4)).isEqualTo("%PDF");
    }

    @Test
    void generatesCollectionsBalancesAndDonationsReports() throws Exception {
        SeedIds seed = seedBillingData();

        mvc.perform(post("/api/v1/receipts")
                        .header("Idempotency-Key", "22222222-2222-4222-8222-222222222222")
                        .with(signedIn(seed.cashierId()))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "apartmentId": %d,
                                  "payerName": "Nguyễn Văn A",
                                  "paymentMethod": "BANK_TRANSFER",
                                  "allowPublicDisclosure": true,
                                  "items": [
                                    {"sourceKind": "INVOICE", "sourceId": %d, "amount": 755000},
                                    {"sourceKind": "DONATION", "sourceId": %d, "amount": 300000}
                                  ]
                                }
                                """.formatted(seed.apartmentId(), seed.invoiceId(), seed.campaignId())))
                .andExpect(status().isCreated());

        mvc.perform(get("/api/v1/reports/collections")
                        .param("fromPeriod", "2026-12")
                        .param("toPeriod", "2026-12")
                        .param("groupBy", "month"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.rows[0].billed").value(755000))
                .andExpect(jsonPath("$.rows[0].allocatedToInvoices").value(755000))
                .andExpect(jsonPath("$.rows[0].outstanding").value(0));

        mvc.perform(get("/api/v1/reports/apartment-balances")
                        .param("period", "2026-12")
                        .param("status", "PAID"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.rows.items.length()").value(1))
                .andExpect(jsonPath("$.rows.items[0].apartmentCode").value("P501"))
                .andExpect(jsonPath("$.totalPaid").value(755000));

        mvc.perform(get("/api/v1/reports/donations")
                        .param("campaignId", String.valueOf(seed.campaignId()))
                        .param("audience", "bulletin"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalAmount").value(300000))
                .andExpect(jsonPath("$.entries[0].payerName").value("Nguyễn Văn A"));

        MvcResult xlsx = mvc.perform(get("/api/v1/reports/apartment-balances")
                        .param("period", "2026-12")
                        .param("format", "xlsx"))
                .andExpect(status().isOk())
                .andReturn();
        assertThat(xlsx.getResponse().getContentAsByteArray()).startsWith((byte) 0x50, (byte) 0x4B);
    }

    @Test
    void rejectsInvalidDateRangeAndPeriodRange() throws Exception {
        mvc.perform(get("/api/v1/receipts")
                        .param("fromDate", "2026-12-31")
                        .param("toDate", "2026-12-01"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_DATE_RANGE"));

        mvc.perform(get("/api/v1/reports/collections")
                        .param("fromPeriod", "2026-12")
                        .param("toPeriod", "2026-01"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_PERIOD_RANGE"));
    }

    @Test
    void rejectsIdempotencyConflictAndOverpayment() throws Exception {
        SeedIds seed = seedBillingData();
        String key = "33333333-3333-4333-8333-333333333333";

        mvc.perform(post("/api/v1/receipts")
                        .header("Idempotency-Key", key)
                        .with(signedIn(seed.cashierId()))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "apartmentId": %d,
                                  "payerName": "Nguyễn Văn A",
                                  "paymentMethod": "CASH",
                                  "items": [{"sourceKind": "INVOICE", "sourceId": %d, "amount": 200000}]
                                }
                                """.formatted(seed.apartmentId(), seed.invoiceId())))
                .andExpect(status().isCreated());

        // Dùng lại Idempotency-Key với số tiền khác -> 409 IDEMPOTENCY_CONFLICT.
        mvc.perform(post("/api/v1/receipts")
                        .header("Idempotency-Key", key)
                        .with(signedIn(seed.cashierId()))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "apartmentId": %d,
                                  "payerName": "Nguyễn Văn A",
                                  "paymentMethod": "CASH",
                                  "items": [{"sourceKind": "INVOICE", "sourceId": %d, "amount": 300000}]
                                }
                                """.formatted(seed.apartmentId(), seed.invoiceId())))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("IDEMPOTENCY_CONFLICT"));

        // Thu vượt số tiền còn nợ (còn 555000) -> 409/400 OVERPAYMENT.
        mvc.perform(post("/api/v1/receipts")
                        .header("Idempotency-Key", "44444444-4444-4444-8444-444444444444")
                        .with(signedIn(seed.cashierId()))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "apartmentId": %d,
                                  "payerName": "Nguyễn Văn A",
                                  "paymentMethod": "CASH",
                                  "items": [{"sourceKind": "INVOICE", "sourceId": %d, "amount": 600000}]
                                }
                                """.formatted(seed.apartmentId(), seed.invoiceId())))
                .andExpect(jsonPath("$.code").value("OVERPAYMENT"));
    }

    @Test
    void receiptAtMidnightBelongsToOneDayAndPrintsVietnameseLabels() throws Exception {
        SeedIds seed = seedBillingData();
        // 17:00 UTC ngày 20 là 00:00 ngày 21 theo giờ Việt Nam
        db.update("""
                INSERT INTO receipts(receipt_no, request_key, apartment_id, apartment_code_snapshot, payer_name,
                    payment_method, payment_date, total_amount, cashier_id, cashier_name_snapshot)
                VALUES ('PT-202612-0777', '22222222-2222-4222-8222-222222222222', ?, 'P501', 'A', 'CASH',
                    '2026-12-20 17:00:00', 1000, ?, 'Lan')
                """, seed.apartmentId(), seed.cashierId());
        for (String[] day : new String[][] {{"2026-12-20", "0"}, {"2026-12-21", "1"}}) {
            mvc.perform(get("/api/v1/receipts").param("fromDate", day[0]).param("toDate", day[0]))
                    .andExpect(jsonPath("$.totalElements").value(Integer.parseInt(day[1])));
        }
        long id = db.queryForObject("SELECT id FROM receipts WHERE receipt_no = 'PT-202612-0777'", Long.class);
        byte[] pdf = mvc.perform(get("/api/v1/receipts/" + id + "/pdf")).andReturn().getResponse().getContentAsByteArray();
        assertThat(new com.lowagie.text.pdf.parser.PdfTextExtractor(new com.lowagie.text.pdf.PdfReader(pdf))
                .getTextFromPage(1)).contains("Tiền mặt").doesNotContain("CASH");

        db.update("""
                INSERT INTO utility_bills(apartment_id, period, utility_type, provider, amount)
                VALUES (?, '2026-12-01', 'ELECTRICITY', 'EVN', 90000)
                """, seed.apartmentId());
        mvc.perform(get("/api/v1/debts").param("apartmentCode", "P501").param("throughPeriod", "2026-12"))
                .andExpect(jsonPath("$.items[1].label").value("Tiền điện - EVN"));
    }
}
