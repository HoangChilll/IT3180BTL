import React from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { CollectionBucket } from '@/features/report/types';
import { formatPeriod, formatVND } from '@/lib/format';

const BILLED = '#adc7d9';
const COLLECTED = '#1d4f73';

const axisMoney = (value: number) =>
  value === 0 ? '0' : `${new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 }).format(value / 1_000_000)} tr`;

const LegendItem: React.FC<{ color: string; label: string }> = ({ color, label }) => (
  <span className="inline-flex items-center gap-1.5">
    <span className="h-2.5 w-2.5 rounded-[2px]" style={{ backgroundColor: color }} aria-hidden="true" />
    {label}
  </span>
);

/** Phải thu và đã thu của hóa đơn phí theo từng kỳ. */
export const BilledChart: React.FC<{ rows: CollectionBucket[]; height?: number }> = ({ rows, height = 240 }) => (
  <div>
    <div className="mb-2 flex gap-5 text-[13px] text-ink-600">
      <LegendItem color={BILLED} label="Phải thu" />
      <LegendItem color={COLLECTED} label="Đã thu" />
    </div>
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={rows} barGap={2} barCategoryGap="28%" margin={{ top: 6, right: 0, left: 0, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke="#e9edef" />
        <XAxis
          dataKey="bucket"
          tickFormatter={formatPeriod}
          tick={{ fontSize: 12, fill: '#5d6d78' }}
          tickLine={false}
          axisLine={{ stroke: '#bcc7cd' }}
        />
        <YAxis tickFormatter={axisMoney} tick={{ fontSize: 12, fill: '#5d6d78' }} tickLine={false} axisLine={false} width={52} />
        <Tooltip
          cursor={{ fill: '#f4f6f7' }}
          formatter={(value: number) => formatVND(value)}
          labelFormatter={(label: string) => `Kỳ ${formatPeriod(label)}`}
          contentStyle={{ borderRadius: 6, borderColor: '#d8dfe3', fontSize: 13 }}
          itemStyle={{ color: '#23303a' }}
        />
        <Bar dataKey="billed" name="Phải thu" fill={BILLED} radius={[2, 2, 0, 0]} maxBarSize={36} isAnimationActive={false} />
        <Bar dataKey="allocatedToInvoices" name="Đã thu" fill={COLLECTED} radius={[2, 2, 0, 0]} maxBarSize={36} isAnimationActive={false} />
      </BarChart>
    </ResponsiveContainer>
  </div>
);
