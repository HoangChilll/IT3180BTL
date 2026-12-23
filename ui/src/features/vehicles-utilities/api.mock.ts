import { AppApiError } from '@/lib/axios';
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
import type { vehicleUtilityLive } from './api.live';

const delay = (ms = 180) => new Promise((r) => setTimeout(r, ms));

/** Xe gửi hầm và hóa đơn thu hộ (V2-B01–V2-B08): dữ liệu mẫu trong trình duyệt, không cần backend. */
export const vehicleUtilityMock: typeof vehicleUtilityLive = {
  // ==========================================================================
  // Quản lý Xe — Giai đoạn 2 (V2-B01–V2-B04)
  // ==========================================================================

  // V2-B01 · GET /vehicles
  async getVehicles(query: VehicleListQuery = {}): Promise<Page<VehicleDetail>> {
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
  },

  // V2-B02 · POST /vehicles
  async createVehicle(payload: CreateVehicle): Promise<VehicleDetail> {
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
  },

  // V2-B03 · GET /vehicles/{id}
  async getVehicleDetail(id: Id): Promise<VehicleDetail> {
    await delay();
    const v = mockDb.vehicles.find((x) => x.id === id);
    if (!v) throw new AppApiError(404, 'VEHICLE_NOT_FOUND', 'Không tìm thấy hồ sơ xe.');
    return { ...v };
  },

  // V2-B04 · PATCH /vehicles/{id}
  async updateVehicle(id: Id, payload: UpdateVehicle): Promise<VehicleDetail> {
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
  },

  // ==========================================================================
  // Hóa đơn thu hộ Điện/Nước/Internet — Giai đoạn 2 (V2-B05–V2-B08)
  // ==========================================================================

  // V2-B05 · GET /utility-bills
  async getUtilityBills(query: UtilityListQuery = {}): Promise<Page<UtilityDetail>> {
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
  },

  // V2-B06 · POST /utility-bills
  async createUtilityBill(payload: CreateUtility): Promise<UtilityDetail> {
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
  },

  // V2-B07 · GET /utility-bills/{id}
  async getUtilityBillDetail(id: Id): Promise<UtilityDetail> {
    await delay();
    const u = mockDb.utilityBills.find((x) => x.id === id);
    if (!u) throw new AppApiError(404, 'UTILITY_NOT_FOUND', 'Không tìm thấy hóa đơn thu hộ.');
    return { ...u };
  },

  // V2-B08 · PATCH /utility-bills/{id}
  async updateUtilityBill(id: Id, payload: UpdateUtility): Promise<UtilityDetail> {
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
  },
};
