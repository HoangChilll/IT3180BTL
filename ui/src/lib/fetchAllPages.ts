import type { Page } from '@/lib/types';

const MAX_PAGE_SIZE = 100;

/** Đọc hết các trang của một API danh sách (mỗi trang tối đa 100 dòng theo quy ước backend). */
export async function fetchAllPages<T>(
  fetchPage: (page: number, size: number) => Promise<Page<T>>,
): Promise<T[]> {
  const first = await fetchPage(0, MAX_PAGE_SIZE);
  const items = [...first.items];
  for (let page = 1; page < first.totalPages; page++) {
    items.push(...(await fetchPage(page, MAX_PAGE_SIZE)).items);
  }
  return items;
}
