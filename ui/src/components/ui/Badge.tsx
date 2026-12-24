import React from 'react';
import type { BadgeTone, EnumMeta } from '@/lib/labels';

/** Ô vuông trước nhãn khác nhau cả về hình lẫn màu, nên vẫn đọc được khi in đen trắng. */
const MARKERS: Record<Exclude<BadgeTone, 'plain'>, string> = {
  ok: 'border-ok-600 bg-ok-600',
  part: 'border-warn-600 bg-[linear-gradient(to_top,theme(colors.warn.400)_50%,transparent_50%)]',
  bad: 'border-bad-600 border-2',
  off: 'border-ink-300 bg-ink-100',
};

const TEXT: Record<BadgeTone, string> = {
  ok: 'text-ok-700',
  part: 'text-warn-700',
  bad: 'text-bad-700',
  off: 'text-ink-500',
  plain: 'text-ink-700',
};

interface BadgeProps {
  meta?: EnumMeta;
  label?: string;
  tone?: BadgeTone;
  className?: string;
}

/** Nhãn trạng thái có ô đánh dấu; loại (tone `plain`) chỉ là chữ. */
export const Badge: React.FC<BadgeProps> = ({ meta, label, tone = 'off', className = '' }) => {
  const finalLabel = meta?.label ?? label ?? '—';
  const finalTone = meta?.tone ?? tone;
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap text-[13px] ${TEXT[finalTone]} ${className}`}>
      {finalTone !== 'plain' && (
        <span className={`h-2.5 w-2.5 shrink-0 rounded-[2px] border ${MARKERS[finalTone]}`} aria-hidden="true" />
      )}
      {finalLabel}
    </span>
  );
};
