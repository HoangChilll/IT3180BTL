import { withMock } from '@/lib/withMock';
import { billingLive } from './api.live';
import { billingMock } from './api.mock';

/** Đơn giá, đợt đóng góp và hóa đơn phí (B01–B10). */
export const billingApi = withMock(billingLive, billingMock);
