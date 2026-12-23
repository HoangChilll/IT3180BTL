import { withMock } from '@/lib/withMock';
import { staffLive } from './api.live';
import { staffMock } from './api.mock';

/** Tài khoản cán bộ (A01–A06) và đặt lại mật khẩu. */
export const staffApi = withMock(staffLive, staffMock);
