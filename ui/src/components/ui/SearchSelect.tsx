import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { ChevronDown, X } from 'lucide-react';

interface SelectOption {
  value: number;
  label: string;
}

interface SearchSelectProps {
  id?: string;
  options: SelectOption[];
  /** Giá trị đang chọn; 0, '' hoặc null là chưa chọn. */
  value: number | string | null;
  onChange: (value: number) => void;
  placeholder: string;
  ariaLabel?: string;
}

const MAX_VISIBLE = 50;

const normalize = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase();

/** Ô chọn có tìm kiếm không dấu, dùng khi danh sách dài. Xóa lựa chọn thì trả về 0. */
export const SearchSelect: React.FC<SearchSelectProps> = ({
  id,
  options,
  value,
  onChange,
  placeholder,
  ariaLabel,
}) => {
  const listId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);

  const selected = options.find((o) => o.value === Number(value));
  const matches = useMemo(() => {
    const q = normalize(query.trim());
    return q ? options.filter((o) => normalize(o.label).includes(q)) : options;
  }, [options, query]);
  const visible = matches.slice(0, MAX_VISIBLE);

  const close = () => {
    setOpen(false);
    setQuery('');
    setActive(0);
  };

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) close();
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open]);

  const choose = (option: SelectOption) => {
    onChange(option.value);
    close();
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      setOpen(true);
      const step = e.key === 'ArrowDown' ? 1 : -1;
      setActive((i) => Math.max(0, Math.min(visible.length - 1, i + step)));
    } else if (e.key === 'Enter' && open) {
      e.preventDefault();
      if (visible[active]) choose(visible[active]);
    } else if (e.key === 'Escape' && open) {
      // Chỉ đóng danh sách, không đóng hộp thoại chứa nó
      e.preventDefault();
      e.nativeEvent.stopImmediatePropagation();
      close();
    } else if (e.key === 'Tab') {
      close();
    }
  };

  return (
    <div ref={rootRef} className="relative">
      <input
        id={id}
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={ariaLabel ?? placeholder}
        autoComplete="off"
        value={open ? query : (selected?.label ?? '')}
        placeholder={selected?.label ?? placeholder}
        onClick={() => setOpen(true)}
        onChange={(e) => {
          setQuery(e.target.value);
          setActive(0);
          setOpen(true);
        }}
        onKeyDown={onKeyDown}
        className="bm-input !pr-9"
      />
      {selected && !open ? (
        <button
          type="button"
          aria-label="Bỏ chọn"
          onClick={() => onChange(0)}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-400 hover:text-ink-700"
        >
          <X className="h-4 w-4" />
        </button>
      ) : (
        <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
      )}
      {open && (
        <ul
          id={listId}
          role="listbox"
          className="absolute z-20 mt-1 max-h-56 w-full overflow-y-auto rounded-md border border-ink-300 bg-white py-1 text-sm shadow-lg"
        >
          {visible.map((o, i) => (
            <li
              key={o.value}
              role="option"
              aria-selected={o.value === selected?.value}
              onPointerEnter={() => setActive(i)}
              onClick={() => choose(o)}
              className={`cursor-pointer px-3 py-1.5 ${i === active ? 'bg-brand-50 text-brand-800' : 'text-ink-700'}`}
            >
              {o.label}
            </li>
          ))}
          {visible.length === 0 && <li className="px-3 py-2 text-ink-400">Không tìm thấy</li>}
          {matches.length > MAX_VISIBLE && (
            <li className="px-3 py-1.5 text-xs text-ink-400">
              Còn {matches.length - MAX_VISIBLE} mục, gõ thêm để lọc
            </li>
          )}
        </ul>
      )}
    </div>
  );
};
