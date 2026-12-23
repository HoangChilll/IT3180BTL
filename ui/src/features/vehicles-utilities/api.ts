import { withMock } from '@/lib/withMock';
import { vehicleUtilityLive } from './api.live';
import { vehicleUtilityMock } from './api.mock';

/** Xe gửi hầm và hóa đơn thu hộ (V2-B01–V2-B08). */
export const vehicleUtilityApi = withMock(vehicleUtilityLive, vehicleUtilityMock);
