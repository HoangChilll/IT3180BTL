import { withMock } from '@/lib/withMock';
import { reportsLive } from './api.live';
import { reportsMock } from './api.mock';

/** Báo cáo thu tiền, công nợ và đóng góp (C06–C08). */
export const reportsApi = withMock(reportsLive, reportsMock);
