
interface TabsProps<K extends string> {
  tabs: { key: K; label: string }[];
  active: K;
  onChange: (key: K) => void;
}

export function Tabs<K extends string>({ tabs, active, onChange }: TabsProps<K>) {
  return (
    <div className="flex gap-6 overflow-x-auto border-b border-ink-200">
      {tabs.map((t) => (
        <button
          key={t.key}
          type="button"
          aria-pressed={active === t.key}
          onClick={() => onChange(t.key)}
          className={`-mb-px whitespace-nowrap border-b-2 pb-2.5 pt-1 text-sm transition-colors ${
            active === t.key
              ? 'border-brand-600 font-semibold text-ink-900'
              : 'border-transparent text-ink-500 hover:text-ink-900'
          }`}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

/** Chọn một trong vài phương án ngắn, ví dụ tiền mặt hay chuyển khoản. */
export function Segmented<K extends string>({ tabs, active, onChange }: TabsProps<K>) {
  return (
    <div className="flex rounded-md border border-ink-300 bg-white p-0.5">
      {tabs.map((t) => (
        <button
          key={t.key}
          type="button"
          aria-pressed={active === t.key}
          onClick={() => onChange(t.key)}
          className={`flex-1 whitespace-nowrap rounded px-3 py-1.5 text-[13px] font-medium transition-colors ${
            active === t.key ? 'bg-brand-600 text-white' : 'text-ink-600 hover:bg-ink-50'
          }`}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}
