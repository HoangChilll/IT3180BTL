import { withMock } from '@/lib/withMock';
import { residencyLive } from './api.live';
import { residencyMock } from './api.mock';

/** Căn hộ, sổ hộ, cư dân và biến động cư trú (A07–A26). */
export const residencyApi = withMock(residencyLive, residencyMock);
