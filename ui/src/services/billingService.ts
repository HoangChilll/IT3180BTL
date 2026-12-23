import { apiClient, AppApiError, isMockEnabled } from '@/lib/axios';
import { nowISODateTime } from '@/lib/format';
import { mockDb, paginate } from '@/mock/db';
import type {
  CreateUtility,
  CreateVehicle,
  Id,
  Page,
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
