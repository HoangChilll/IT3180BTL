import { withMock } from '@/lib/withMock';
import { authLive, staffLive } from './api.live';
import { authMock, staffMock } from './api.mock';

/** Tài khoản cán bộ (A01–A06) và đặt lại mật khẩu. */
export const staffApi = withMock(staffLive, staffMock);

/** Đăng nhập, đăng xuất và đổi mật khẩu. */
export const authApi = withMock(authLive, authMock, ['login', 'changePassword']);
