import { withMock } from '@/lib/withMock';
import { authLive } from './api.live';
import { authMock } from './api.mock';

/** Đăng nhập, đăng xuất và đổi mật khẩu. */
export const authApi = withMock(authLive, authMock);
