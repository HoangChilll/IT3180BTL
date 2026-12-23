import { apiClient } from '@/lib/axios';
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

/** Xe gửi hầm và hóa đơn thu hộ (V2-B01–V2-B08): gọi backend thật. */
export const vehicleUtilityLive = {
  // ==========================================================================
  // Quản lý Xe — Giai đoạn 2 (V2-B01–V2-B04)
  // ==========================================================================

  // V2-B01 · GET /vehicles
  async getVehicles(query: VehicleListQuery = {}): Promise<Page<VehicleDetail>> {
    const { data } = await apiClient.get<Page<VehicleDetail>>('/vehicles', { params: query });
    return data;
  },

  // V2-B02 · POST /vehicles
  async createVehicle(payload: CreateVehicle): Promise<VehicleDetail> {
    const { data } = await apiClient.post<VehicleDetail>('/vehicles', payload);
    return data;
  },

  // V2-B03 · GET /vehicles/{id}
  async getVehicleDetail(id: Id): Promise<VehicleDetail> {
    const { data } = await apiClient.get<VehicleDetail>(`/vehicles/${id}`);
    return data;
  },

  // V2-B04 · PATCH /vehicles/{id}
  async updateVehicle(id: Id, payload: UpdateVehicle): Promise<VehicleDetail> {
    const { data } = await apiClient.patch<VehicleDetail>(`/vehicles/${id}`, payload);
    return data;
  },

  // ==========================================================================
  // Hóa đơn thu hộ Điện/Nước/Internet — Giai đoạn 2 (V2-B05–V2-B08)
  // ==========================================================================

  // V2-B05 · GET /utility-bills
  async getUtilityBills(query: UtilityListQuery = {}): Promise<Page<UtilityDetail>> {
    const { data } = await apiClient.get<Page<UtilityDetail>>('/utility-bills', { params: query });
    return data;
  },

  // V2-B06 · POST /utility-bills
  async createUtilityBill(payload: CreateUtility): Promise<UtilityDetail> {
    const { data } = await apiClient.post<UtilityDetail>('/utility-bills', payload);
    return data;
  },

  // V2-B07 · GET /utility-bills/{id}
  async getUtilityBillDetail(id: Id): Promise<UtilityDetail> {
    const { data } = await apiClient.get<UtilityDetail>(`/utility-bills/${id}`);
    return data;
  },

  // V2-B08 · PATCH /utility-bills/{id}
  async updateUtilityBill(id: Id, payload: UpdateUtility): Promise<UtilityDetail> {
    const { data } = await apiClient.patch<UtilityDetail>(`/utility-bills/${id}`, payload);
    return data;
  },
};
