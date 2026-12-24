import React from 'react';

interface Tower {
  x: number;
  floors: number;
  columns: number;
  fill: string;
}

const WINDOW_W = 16;
const WINDOW_H = 20;
const GAP_X = 14;
const GAP_Y = 18;
const GROUND = 760;

const TOWERS: Tower[] = [
  { x: 40, floors: 13, columns: 5, fill: '#17405e' },
  { x: 236, floors: 18, columns: 6, fill: '#1d4f73' },
  { x: 462, floors: 10, columns: 5, fill: '#17405e' },
];

/** Ô nào sáng đèn được tính cố định theo vị trí, để hình không đổi giữa các lần mở trang. */
const isLit = (tower: number, floor: number, column: number) => (tower * 7 + floor * 5 + column * 11 + floor * column) % 13 < 5;

/** Ba tòa nhà ban đêm ở trang đăng nhập. */
export const NightBuildings: React.FC<{ className?: string }> = ({ className }) => (
  <svg viewBox={`0 0 680 ${GROUND}`} preserveAspectRatio="xMidYMax slice" className={className} aria-hidden="true">
    <rect width="680" height={GROUND} fill="#0d2639" />
    <path d="M160 96a50 50 0 1 1-56-56 40 40 0 0 0 56 56z" fill="#f0b93a" />
    {TOWERS.map((t, i) => {
      const width = t.columns * (WINDOW_W + GAP_X) + GAP_X;
      const height = t.floors * (WINDOW_H + GAP_Y) + GAP_Y;
      return (
        <g key={t.x} transform={`translate(${t.x} ${GROUND - height})`}>
          <rect width={width} height={height} fill={t.fill} />
          {Array.from({ length: t.floors * t.columns }, (_, n) => {
            const floor = Math.floor(n / t.columns);
            const column = n % t.columns;
            return (
              <rect
                key={n}
                x={GAP_X + column * (WINDOW_W + GAP_X)}
                y={GAP_Y + floor * (WINDOW_H + GAP_Y)}
                width={WINDOW_W}
                height={WINDOW_H}
                fill={isLit(i, floor, column) ? '#f7d27a' : '#0d2639'}
              />
            );
          })}
        </g>
      );
    })}
  </svg>
);
