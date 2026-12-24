import { withMock } from '@/lib/withMock';
import { collectionsLive } from './api.live';
import { collectionsMock } from './api.mock';

/** Công nợ và phiếu thu (C01–C05). */
export const collectionsApi = withMock(collectionsLive, collectionsMock, ['createReceipt']);
