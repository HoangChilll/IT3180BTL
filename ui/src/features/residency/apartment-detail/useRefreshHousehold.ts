import { useQueryClient } from '@tanstack/react-query';

/** Làm mới mọi dữ liệu đổi theo sổ hộ: căn hộ, sổ, người đại diện và danh sách cư dân. */
export function useRefreshHousehold(): () => void {
  const qc = useQueryClient();
  return () => {
    for (const key of ['apartment', 'apartments', 'household-book', 'residents']) {
      qc.invalidateQueries({ queryKey: [key] });
    }
  };
}
