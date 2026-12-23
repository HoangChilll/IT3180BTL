import { withMock } from '@/lib/withMock';
import { billingLive, vehicleUtilityLive } from './api.live';
import { billingMock, vehicleUtilityMock } from './api.mock';

/** Đơn giá, đợt đóng góp và hóa đơn phí (B01–B10). */
export const billingApi = withMock(billingLive, billingMock);

/** Xe gửi hầm và hóa đơn thu hộ (V2-B01–V2-B08). */
export const vehicleUtilityApi = withMock(vehicleUtilityLive, vehicleUtilityMock);
