import React from 'react';

interface Figure {
  label: string;
  value: React.ReactNode;
  className?: string;
}

/** Vài con số đứng cạnh nhau trên một hàng, ngăn bằng vạch. */
export const Figures: React.FC<{ items: Figure[] }> = ({ items }) => (
  <dl className="flex flex-col gap-3 sm:flex-row sm:gap-0 sm:divide-x sm:divide-ink-200">
    {items.map((f) => (
      <div key={f.label} className="flex items-baseline justify-between gap-4 sm:block sm:px-6 sm:first:pl-0">
        <dt className="text-[13px] text-ink-500">{f.label}</dt>
        <dd className={`text-lg font-semibold tabular-nums sm:mt-0.5 ${f.className ?? 'text-ink-900'}`}>{f.value}</dd>
      </div>
    ))}
  </dl>
);
