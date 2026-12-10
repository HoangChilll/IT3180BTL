import { apiClient, AppApiError, isMockEnabled } from '@/lib/axios';
import { nowISODateTime } from '@/lib/format';
import { mockDb, paginate } from '@/services/mock/db';
import type {
  Campaign,
  CampaignListQuery,
  CreateCampaign,
  CreateRate,
  CreateUtility,
  CreateVehicle,
  GenerateInvoices,
  GenerationResult,
  Id,
  InvoiceDetail,
  InvoiceListQuery,
  InvoiceRow,
  Page,
  RateListQuery,
  RateRow,
  Statement,
  StatementQuery,
  UpdateCampaign,
  UpdateUtility,
  UpdateVehicle,
  UtilityDetail,
  UtilityListQuery,
  VehicleDetail,
  VehicleListQuery,
} from '@/types/api';

const delay = (ms = 180) => new Promise((r) => setTimeout(r, ms));

export const billingService = {
  // ==========================================================================
  // Đơn giá dịch vụ (B01–B02)
  // ==========================================================================

  // B01 · GET /fee-rates
  async getFeeRates(query: RateListQuery = {}): Promise<Page<RateRow>> {
    if (isMockEnabled()) {
      await delay();
      let list = [...mockDb.feeRates];
      if (query.category) list = list.filter((r) => r.category === query.category);
      if (query.asOf) {
        const eligible = list.filter((r) => r.effectiveDate <= query.asOf!);
        const latestByCategory = new Map<string, RateRow>();
        eligible.forEach((r) => {
          const prev = latestByCategory.get(r.category);
          if (!prev || r.effectiveDate > prev.effectiveDate) {
            latestByCategory.set(r.category, r);
          }
        });
        list = Array.from(latestByCategory.values());
      }
      return paginate(list, query.page, query.size);
    }
    const { data } = await apiClient.get<Page<RateRow>>('/fee-rates', { params: query });
    return data;
  },

  // B02 · POST /fee-rates
  async createFeeRate(payload: CreateRate): Promise<RateRow> {
    if (isMockEnabled()) {
      await delay();
      if (payload.category === 'SERVICE' && (payload.unitPrice < 2500 || payload.unitPrice > 16500)) {
        throw new AppApiError(
          400,
          'INVALID_UNIT_PRICE',
          'Đơn giá phí dịch vụ phải nằm trong khoảng 2.500 – 16.500 đ/m².',
        );
      }
      if (payload.category === 'MANAGEMENT' && payload.unitPrice < 7000) {
        throw new AppApiError(
          400,
          'INVALID_UNIT_PRICE',
          'Đơn giá phí quản lý phải tối thiểu 7.000 đ/m².',
        );
      }
      if (payload.unitPrice <= 0) {
        throw new AppApiError(400, 'INVALID_UNIT_PRICE', 'Đơn giá phải lớn hơn 0.');
      }
      if (
        mockDb.feeRates.some(
          (r) => r.category === payload.category && r.effectiveDate === payload.effectiveDate,
        )
      ) {
        throw new AppApiError(
          409,
          'DUPLICATE_RATE_DATE',
          'Đã tồn tại quyết định đơn giá cho loại phí này vào cùng ngày hiệu lực.',
        );
      }

      const created: RateRow = {
        id: ++mockDb.nextId,
        category: payload.category,
        unitPrice: payload.unitPrice,
        effectiveDate: payload.effectiveDate,
        decisionNo: payload.decisionNo,
        note: payload.note || null,
        updatedBy: 1,
        updatedAt: nowISODateTime(),
      };
      mockDb.feeRates.unshift(created);
      return created;
    }
    const { data } = await apiClient.post<RateRow>('/fee-rates', payload);
    return data;
  },

  // ==========================================================================
  // Đợt đóng góp (B03–B06)
  // ==========================================================================

  // B03 · GET /donation-campaigns
  async getCampaigns(query: CampaignListQuery = {}): Promise<Page<Campaign>> {
    if (isMockEnabled()) {
      await delay();
      let list = [...mockDb.campaigns];
      if (query.status) list = list.filter((c) => c.status === query.status);
      if (query.activeOn) {
        list = list.filter(
          (c) =>
            c.status === 'ACTIVE' &&
            c.startDate <= query.activeOn! &&
            c.endDate >= query.activeOn!,
        );
      }
      return paginate(list, query.page, query.size);
    }
    const { data } = await apiClient.get<Page<Campaign>>('/donation-campaigns', { params: query });
    return data;
  },

  // B04 · GET /donation-campaigns/{id}
  async getCampaignDetail(id: Id): Promise<Campaign> {
    if (isMockEnabled()) {
      await delay();
      const found = mockDb.campaigns.find((c) => c.id === id);
      if (!found) throw new AppApiError(404, 'CAMPAIGN_NOT_FOUND', 'Không tìm thấy đợt đóng góp.');
      return { ...found };
    }
    const { data } = await apiClient.get<Campaign>(`/donation-campaigns/${id}`);
    return data;
  },

  // B05 · POST /donation-campaigns
  async createCampaign(payload: CreateCampaign): Promise<Campaign> {
    if (isMockEnabled()) {
      await delay();
      if (payload.endDate < payload.startDate) {
        throw new AppApiError(400, 'INVALID_DATE_RANGE', 'Ngày kết thúc phải bằng hoặc sau ngày bắt đầu.');
      }
      const created: Campaign = {
        id: ++mockDb.nextId,
        ...payload,
        status: 'ACTIVE',
        createdBy: 2,
        createdAt: nowISODateTime(),
      };
      mockDb.campaigns.unshift(created);
      return created;
    }
    const { data } = await apiClient.post<Campaign>('/donation-campaigns', payload);
    return data;
  },

  // B06 · PATCH /donation-campaigns/{id}
  async updateCampaign(id: Id, payload: UpdateCampaign): Promise<Campaign> {
    if (isMockEnabled()) {
      await delay();
      const camp = mockDb.campaigns.find((c) => c.id === id);
      if (!camp) throw new AppApiError(404, 'CAMPAIGN_NOT_FOUND', 'Không tìm thấy đợt đóng góp.');
      const nextStart = payload.startDate ?? camp.startDate;
      const nextEnd = payload.endDate ?? camp.endDate;
      if (nextEnd < nextStart) {
        throw new AppApiError(400, 'INVALID_DATE_RANGE', 'Ngày kết thúc phải bằng hoặc sau ngày bắt đầu.');
      }
      Object.assign(camp, payload);
      return { ...camp };
    }
    const { data } = await apiClient.patch<Campaign>(`/donation-campaigns/${id}`, payload);
    return data;
  },

  // ==========================================================================
  // Hóa đơn phí & Bảng kê (B07–B10)
  // ==========================================================================

  // B07 · POST /fee-invoices/generate
  async generateInvoices(payload: GenerateInvoices): Promise<GenerationResult> {
    if (isMockEnabled()) {
      await delay(300);
      let createdCount = 0;
      let skippedCount = 0;
      const occupiedApts = mockDb.apartments.filter((a) => a.status === 'OCCUPIED');
      const serviceRate = mockDb.feeRates.find((r) => r.category === 'SERVICE')?.unitPrice ?? 8500;
      const mgmtRate = mockDb.feeRates.find((r) => r.category === 'MANAGEMENT')?.unitPrice ?? 7500;

      for (const apt of occupiedApts) {
        for (const feeType of ['SERVICE', 'MANAGEMENT'] as const) {
          const exists = mockDb.invoices.some(
            (inv) =>
              inv.apartmentId === apt.id &&
              inv.period === payload.period &&
              inv.feeType === feeType,
          );
          if (exists) {
            skippedCount++;
          } else {
            const unitPrice = feeType === 'SERVICE' ? serviceRate : mgmtRate;
            const amount = Math.round(apt.area * unitPrice);
            mockDb.invoices.unshift({
              id: ++mockDb.nextId,
              apartmentId: apt.id,
              apartmentCode: apt.code,
              period: payload.period,
              feeType,
              title: `${feeType === 'SERVICE' ? 'Phí dịch vụ' : 'Phí quản lý'} tháng ${payload.period.slice(5)}/${payload.period.slice(0, 4)}`,
              amount,
              paidAmount: 0,
              outstanding: amount,
              status: 'UNPAID',
              areaSnapshot: apt.area,
              generatedBy: 2,
              generatedAt: nowISODateTime(),
              lines: [
                {
                  id: ++mockDb.nextId,
                  rateId: feeType === 'SERVICE' ? 701 : 702,
                  description: `${feeType === 'SERVICE' ? 'Phí dịch vụ chung cư' : 'Phí quản lý vận hành'} (${apt.area} m²)`,
                  quantity: apt.area,
                  unitLabel: 'm²',
                  unitPrice,
                  amount,
                },
              ],
            });
            createdCount++;
          }
        }
      }
      return { period: payload.period, createdCount, skippedCount };
    }
    const { data } = await apiClient.post<GenerationResult>('/fee-invoices/generate', payload);
    return data;
  },

  // B08 · GET /fee-invoices
  async getInvoices(query: InvoiceListQuery = {}): Promise<Page<InvoiceRow>> {
    if (isMockEnabled()) {
      await delay();
      let list = [...mockDb.invoices];
      if (query.apartmentId) list = list.filter((i) => i.apartmentId === Number(query.apartmentId));
      if (query.period) list = list.filter((i) => i.period === query.period);
      if (query.feeType) list = list.filter((i) => i.feeType === query.feeType);
      if (query.status) list = list.filter((i) => i.status === query.status);
      return paginate(list, query.page, query.size);
    }
    const { data } = await apiClient.get<Page<InvoiceRow>>('/fee-invoices', { params: query });
    return data;
  },

  // B09 · GET /fee-invoices/{id}
  async getInvoiceDetail(id: Id): Promise<InvoiceDetail> {
    if (isMockEnabled()) {
      await delay();
      const inv = mockDb.invoices.find((i) => i.id === id);
      if (!inv) throw new AppApiError(404, 'INVOICE_NOT_FOUND', 'Không tìm thấy hóa đơn phí.');
      return { ...inv };
    }
    const { data } = await apiClient.get<InvoiceDetail>(`/fee-invoices/${id}`);
    return data;
  },

  // B10 · GET /fee-statements
  async getFeeStatement(query: StatementQuery): Promise<Statement> {
    if (isMockEnabled()) {
      await delay();
      const apt = mockDb.apartments.find((a) => a.id === Number(query.apartmentId));
      if (!apt) throw new AppApiError(404, 'APARTMENT_NOT_FOUND', 'Không tìm thấy căn hộ.');
      const invoices = mockDb.invoices.filter(
        (i) => i.apartmentId === apt.id && i.period === query.period,
      );
      return {
        apartmentId: apt.id,
        apartmentCode: apt.code,
        period: query.period,
        invoices,
        totalAmount: invoices.reduce((s, i) => s + i.amount, 0),
        totalPaid: invoices.reduce((s, i) => s + i.paidAmount, 0),
        totalOutstanding: invoices.reduce((s, i) => s + i.outstanding, 0),
      };
    }
    const { data } = await apiClient.get<Statement>('/fee-statements', { params: query });
    return data;
  },

  // ==========================================================================
  // Quản lý Xe — Giai đoạn 2 (V2-B01–V2-B04)
  // ==========================================================================

  // V2-B01 · GET /vehicles
  async getVehicles(query: VehicleListQuery = {}): Promise<Page<VehicleDetail>> {
    if (isMockEnabled()) {
      await delay();
      let list = [...mockDb.vehicles];
      if (query.apartmentId) list = list.filter((v) => v.apartmentId === Number(query.apartmentId));
      if (query.licensePlate) {
        const lp = query.licensePlate.toLowerCase();
        list = list.filter((v) => v.licensePlate.toLowerCase().includes(lp));
      }
      if (query.vehicleType) list = list.filter((v) => v.vehicleType === query.vehicleType);
      if (query.status) list = list.filter((v) => v.status === query.status);
      return paginate(list, query.page, query.size);
    }
    const { data } = await apiClient.get<Page<VehicleDetail>>('/vehicles', { params: query });
    return data;
  },

  // V2-B02 · POST /vehicles
  async createVehicle(payload: CreateVehicle): Promise<VehicleDetail> {
    if (isMockEnabled()) {
      await delay();
      const created: VehicleDetail = {
        id: ++mockDb.nextId,
        apartmentId: payload.apartmentId,
        vehicleType: payload.vehicleType,
        licensePlate: payload.licensePlate.toUpperCase(),
        ownerName: payload.ownerName,
        registeredDate: payload.registeredDate,
        brandModel: payload.brandModel || null,
        endDate: null,
        status: 'ACTIVE',
      };
      mockDb.vehicles.unshift(created);
      return created;
    }
    const { data } = await apiClient.post<VehicleDetail>('/vehicles', payload);
    return data;
  },

  // V2-B03 · GET /vehicles/{id}
  async getVehicleDetail(id: Id): Promise<VehicleDetail> {
    if (isMockEnabled()) {
      await delay();
      const v = mockDb.vehicles.find((x) => x.id === id);
      if (!v) throw new AppApiError(404, 'VEHICLE_NOT_FOUND', 'Không tìm thấy hồ sơ xe.');
      return { ...v };
    }
    const { data } = await apiClient.get<VehicleDetail>(`/vehicles/${id}`);
    return data;
  },

  // V2-B04 · PATCH /vehicles/{id}
  async updateVehicle(id: Id, payload: UpdateVehicle): Promise<VehicleDetail> {
    if (isMockEnabled()) {
      await delay();
      const v = mockDb.vehicles.find((x) => x.id === id);
      if (!v) throw new AppApiError(404, 'VEHICLE_NOT_FOUND', 'Không tìm thấy hồ sơ xe.');
      if (payload.status === 'INACTIVE' && !payload.endDate) {
        throw new AppApiError(400, 'END_DATE_REQUIRED', 'Khi ngừng gửi xe bắt buộc nhập ngày kết thúc.');
      }
      if (payload.endDate && payload.endDate < v.registeredDate) {
        throw new AppApiError(
          400,
          'INVALID_END_DATE',
          'Ngày ngừng gửi xe phải bằng hoặc sau ngày đăng ký.',
        );
      }
      Object.assign(v, payload);
      return { ...v };
    }
    const { data } = await apiClient.patch<VehicleDetail>(`/vehicles/${id}`, payload);
    return data;
  },

  // ==========================================================================
  // Hóa đơn thu hộ Điện/Nước/Internet — Giai đoạn 2 (V2-B05–V2-B08)
  // ==========================================================================

  // V2-B05 · GET /utility-bills
  async getUtilityBills(query: UtilityListQuery = {}): Promise<Page<UtilityDetail>> {
    if (isMockEnabled()) {
      await delay();
      let list = [...mockDb.utilityBills];
      if (query.apartmentId) list = list.filter((u) => u.apartmentId === Number(query.apartmentId));
      if (query.period) list = list.filter((u) => u.period === query.period);
      if (query.utilityType) list = list.filter((u) => u.utilityType === query.utilityType);
      if (query.provider) {
        const p = query.provider.toLowerCase();
        list = list.filter((u) => u.provider.toLowerCase().includes(p));
      }
      if (query.status) list = list.filter((u) => u.status === query.status);
      return paginate(list, query.page, query.size);
    }
    const { data } = await apiClient.get<Page<UtilityDetail>>('/utility-bills', { params: query });
    return data;
  },

  // V2-B06 · POST /utility-bills
  async createUtilityBill(payload: CreateUtility): Promise<UtilityDetail> {
    if (isMockEnabled()) {
      await delay();
      const created: UtilityDetail = {
        id: ++mockDb.nextId,
        apartmentId: payload.apartmentId,
        period: payload.period,
        utilityType: payload.utilityType,
        provider: payload.provider,
        amount: payload.amount,
        paidAmount: 0,
        outstanding: payload.amount,
        status: 'UNPAID',
        note: payload.note || null,
        createdAt: nowISODateTime(),
      };
      mockDb.utilityBills.unshift(created);
      return created;
    }
    const { data } = await apiClient.post<UtilityDetail>('/utility-bills', payload);
    return data;
  },

  // V2-B07 · GET /utility-bills/{id}
  async getUtilityBillDetail(id: Id): Promise<UtilityDetail> {
    if (isMockEnabled()) {
      await delay();
      const u = mockDb.utilityBills.find((x) => x.id === id);
      if (!u) throw new AppApiError(404, 'UTILITY_NOT_FOUND', 'Không tìm thấy hóa đơn thu hộ.');
      return { ...u };
    }
    const { data } = await apiClient.get<UtilityDetail>(`/utility-bills/${id}`);
    return data;
  },

  // V2-B08 · PATCH /utility-bills/{id}
  async updateUtilityBill(id: Id, payload: UpdateUtility): Promise<UtilityDetail> {
    if (isMockEnabled()) {
      await delay();
      const u = mockDb.utilityBills.find((x) => x.id === id);
      if (!u) throw new AppApiError(404, 'UTILITY_NOT_FOUND', 'Không tìm thấy hóa đơn thu hộ.');
      if (u.paidAmount > 0 && (payload.provider !== undefined || payload.amount !== undefined)) {
        throw new AppApiError(
          409,
          'UTILITY_ALREADY_PARTIALLY_PAID',
          'Hóa đơn đã có lượt thu tiền, chỉ cho phép sửa ghi chú.',
        );
      }
      if (payload.provider !== undefined) u.provider = payload.provider;
      if (payload.amount !== undefined) {
        u.amount = payload.amount;
        u.outstanding = Math.max(0, payload.amount - u.paidAmount);
      }
      if (payload.note !== undefined) u.note = payload.note;
      return { ...u };
    }
    const { data } = await apiClient.patch<UtilityDetail>(`/utility-bills/${id}`, payload);
    return data;
  },
};
