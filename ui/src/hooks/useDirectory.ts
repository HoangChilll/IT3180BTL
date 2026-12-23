import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchAllPages } from '@/lib/fetchAllPages';
import { residencyService } from '@/services/residencyService';

/** Toàn bộ căn hộ, dùng cho ô chọn và để đổi ID thành mã căn. */
export function useApartments(enabled = true) {
  const { data } = useQuery({
    queryKey: ['apartments', 'directory'],
    queryFn: () => fetchAllPages((page, size) => residencyService.getApartments({ page, size })),
    enabled,
  });
  return useMemo(() => {
    const apartments = data ?? [];
    return { apartments, codeById: new Map(apartments.map((a) => [a.id, a.code])) };
  }, [data]);
}

/** Toàn bộ cư dân, dùng cho ô chọn và để đổi ID thành họ tên. */
export function useResidents(enabled = true) {
  const { data } = useQuery({
    queryKey: ['residents', 'directory'],
    queryFn: () => fetchAllPages((page, size) => residencyService.getResidents({ page, size })),
    enabled,
  });
  return useMemo(() => {
    const residents = data ?? [];
    return { residents, residentById: new Map(residents.map((r) => [r.id, r])) };
  }, [data]);
}
