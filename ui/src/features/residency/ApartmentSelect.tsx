import React, { useMemo } from 'react';
import { SearchSelect } from '@/components/ui/SearchSelect';
import { useApartments } from '@/features/residency/useDirectory';

interface ApartmentSelectProps {
  id?: string;
  value: number | string | null;
  /** Nhận 0 khi bỏ chọn. */
  onChange: (apartmentId: number) => void;
  placeholder?: string;
  /** Căn không được chọn, ví dụ căn nguồn khi chuyển căn. */
  excludeId?: number;
}

export const ApartmentSelect: React.FC<ApartmentSelectProps> = ({
  id,
  value,
  onChange,
  placeholder = 'Chọn căn hộ',
  excludeId,
}) => {
  const { apartments } = useApartments();
  const options = useMemo(
    () =>
      apartments
        .filter((a) => a.id !== excludeId)
        .map((a) => ({ value: a.id, label: `${a.code}, tầng ${a.floor}` })),
    [apartments, excludeId],
  );
  return <SearchSelect id={id} options={options} value={value} onChange={onChange} placeholder={placeholder} />;
};
