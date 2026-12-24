import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';

export type WindowLight = 'full' | 'half' | 'owing' | 'none';

export interface FacadeUnit {
  id: number;
  code: string;
  floor: number;
  light: WindowLight;
  /** Câu đầy đủ cho trình đọc màn hình và khi rê chuột. */
  description: string;
}

const PANE: Record<WindowLight, string> = {
  full: 'border-lamp-400 bg-lamp-400',
  half: 'border-lamp-400 bg-[linear-gradient(to_top,theme(colors.lamp.400)_50%,theme(colors.brand.900)_50%)]',
  owing: 'border-lamp-400 bg-brand-900',
  none: 'border-brand-400 bg-transparent',
};

const WindowPane: React.FC<{ light: WindowLight; className?: string }> = ({ light, className = '' }) => (
  <span className={`block rounded-[2px] border ${PANE[light]} ${className}`} aria-hidden="true" />
);

/** Mã có tiền tố tòa (A-1201) thì chia theo tòa; mã trơn (P501) là một tòa duy nhất. */
const towerOf = (code: string) => /^([^-]+)-/.exec(code)?.[1] ?? '';

interface BuildingFacadeProps {
  units: FacadeUnit[];
  legend: { light: WindowLight; label: string }[];
}

/** Mặt đứng tòa nhà: mỗi căn hộ một ô cửa sổ, tầng cao ở trên. Bấm vào ô để mở hồ sơ căn. */
export const BuildingFacade: React.FC<BuildingFacadeProps> = ({ units, legend }) => {
  const towers = useMemo(() => {
    const byTower = new Map<string, Map<number, FacadeUnit[]>>();
    for (const unit of [...units].sort((a, b) => a.code.localeCompare(b.code, 'vi', { numeric: true }))) {
      const name = towerOf(unit.code);
      const floors = byTower.get(name) ?? new Map<number, FacadeUnit[]>();
      floors.set(unit.floor, [...(floors.get(unit.floor) ?? []), unit]);
      byTower.set(name, floors);
    }
    return [...byTower].map(([name, floors]) => ({ name, floors: [...floors].sort(([a], [b]) => b - a) }));
  }, [units]);

  return (
    <div className="flex h-full flex-col rounded-lg bg-brand-900 text-brand-100">
      <div className="flex max-h-[30rem] min-h-[17rem] flex-1 items-end gap-5 overflow-auto px-5 pt-6">
        {towers.map((tower) => (
          <section key={tower.name} className="my-auto mb-0 shrink-0" aria-label={tower.name ? `Tòa ${tower.name}` : 'Tòa nhà'}>
            <div className="bg-brand-700 px-3 py-3">
              {tower.floors.map(([floor, floorUnits]) => (
                <div key={floor} className="flex items-center gap-3 py-1.5">
                  <span className="w-14 shrink-0 text-[13px] tabular-nums text-brand-200">Tầng {floor}</span>
                  <div className="flex max-w-[44rem] flex-wrap gap-x-1 gap-y-2">
                    {floorUnits.map((unit) => (
                      <Link
                        key={unit.id}
                        to={`/residency/apartments/${unit.id}`}
                        title={unit.description}
                        aria-label={unit.description}
                        className="rounded px-1.5 py-1 text-center text-xs tabular-nums text-white hover:bg-brand-600 focus-visible:outline-lamp-400"
                      >
                        <WindowPane light={unit.light} className="mx-auto mb-1 h-7 w-10" />
                        {unit.code}
                      </Link>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
      <ul className="flex flex-wrap gap-x-5 gap-y-1.5 border-t border-brand-500 px-5 py-3 text-[13px]">
        {legend.map((item) => (
          <li key={item.light} className="flex items-center gap-2">
            <WindowPane light={item.light} className="h-3.5 w-3" />
            {item.label}
          </li>
        ))}
      </ul>
    </div>
  );
};
