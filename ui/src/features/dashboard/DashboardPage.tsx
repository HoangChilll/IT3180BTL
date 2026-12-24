import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { residencyApi } from '@/features/residency/api';
import { billingApi } from '@/features/billing/api';
import { reportsApi } from '@/features/report/api';
import { BilledChart } from '@/features/report/BilledChart';
import type { BalanceStatus } from '@/features/report/types';
import { BuildingFacade, type FacadeUnit, type WindowLight } from '@/features/dashboard/BuildingFacade';
import { currentYearMonth, formatPeriod, formatVND, monthsBefore, todayISO } from '@/lib/format';
import { BALANCE_STATUS_LABELS } from '@/lib/labels';
import { Badge } from '@/components/ui/Badge';
import { useRole } from '@/features/staff/RoleContext';
import { fetchAllPages } from '@/lib/fetchAllPages';
import { canCollect, canOpen, canViewReports } from '@/lib/permissions';

const LIGHT_BY_BALANCE: Record<BalanceStatus, WindowLight> = {
  PAID: 'full',
  PARTIAL: 'half',
  UNPAID: 'owing',
  NOT_BILLED: 'none',
};

const BALANCE_LEGEND: { light: WindowLight; label: string }[] = [
  { light: 'full', label: 'Đã nộp đủ' },
  { light: 'half', label: 'Nộp một phần' },
  { light: 'owing', label: 'Chưa nộp' },
  { light: 'none', label: 'Chưa lập hóa đơn' },
];

const OCCUPANCY_LEGEND: { light: WindowLight; label: string }[] = [
  { light: 'full', label: 'Đang ở' },
  { light: 'none', label: 'Đang trống' },
];

const MAX_DEBTORS = 8;

const Figure: React.FC<{ label: string; children: React.ReactNode; className?: string }> = ({ label, children, className = 'text-ink-900' }) => (
  <div className="flex items-baseline justify-between gap-4 py-2.5">
    <dt className="text-ink-600">{label}</dt>
    <dd className={`text-right font-semibold tabular-nums ${className}`}>{children}</dd>
  </div>
);

export const DashboardPage: React.FC = () => {
  const { role } = useRole();
  const mayCollect = canCollect(role);
  const mayViewReports = canViewReports(role);
  const period = currentYearMonth();
  const today = todayISO();

  const apartmentsQuery = useQuery({
    queryKey: ['dashboard', 'apartments'],
    queryFn: () => fetchAllPages((page, size) => residencyApi.getApartments({ page, size })),
  });

  const campaignsQuery = useQuery({
    queryKey: ['dashboard', 'campaigns', today],
    queryFn: () => billingApi.getCampaigns({ status: 'ACTIVE', activeOn: today, page: 0, size: 1 }),
    enabled: mayCollect,
  });

  const reportQuery = useQuery({
    queryKey: ['dashboard', 'collections', period],
    queryFn: () =>
      reportsApi.getCollectionReport({ fromPeriod: monthsBefore(period, 4), toPeriod: period, groupBy: 'month' }),
    enabled: mayViewReports,
  });

  const balancesQuery = useQuery({
    queryKey: ['dashboard', 'balances', period],
    queryFn: () =>
      fetchAllPages(async (page, size) => (await reportsApi.getApartmentBalances({ period, page, size })).rows),
    enabled: mayViewReports,
  });

  const queries = [apartmentsQuery, ...(mayCollect ? [campaignsQuery] : []), ...(mayViewReports ? [reportQuery, balancesQuery] : [])];
  const failed = queries.filter((q) => q.isError);

  const apartments = apartmentsQuery.data;
  const balances = balancesQuery.data;
  const occupied = apartments?.filter((a) => a.status === 'OCCUPIED').length;
  const debtors = balances?.filter((r) => r.outstanding > 0).sort((a, b) => b.outstanding - a.outstanding);
  const billed = balances?.reduce((sum, r) => sum + r.billed, 0);
  const paid = balances?.reduce((sum, r) => sum + r.paidAmount, 0);
  const outstanding = debtors?.reduce((sum, r) => sum + r.outstanding, 0);
  const paidPercent = billed && paid !== undefined ? Math.floor((paid / billed) * 1000) / 10 : null;

  const units: FacadeUnit[] | undefined = mayViewReports
    ? balances?.map((r) => ({
        id: r.apartmentId,
        code: r.apartmentCode,
        floor: r.floor,
        light: LIGHT_BY_BALANCE[r.status],
        description: `Căn ${r.apartmentCode}: ${BALANCE_STATUS_LABELS[r.status].label.toLowerCase()}${
          r.outstanding > 0 ? `, còn nợ ${formatVND(r.outstanding)}` : ''
        }`,
      }))
    : apartments?.map((a) => ({
        id: a.id,
        code: a.code,
        floor: a.floor,
        light: a.status === 'OCCUPIED' ? 'full' : 'none',
        description: `Căn ${a.code}: ${a.status === 'OCCUPIED' ? 'đang ở' : 'đang trống'}`,
      }));
  const unitsFailed = mayViewReports ? balancesQuery.isError : apartmentsQuery.isError;

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="bm-page-title">
            {mayViewReports ? `Thu phí tháng ${formatPeriod(period)}` : 'Tòa nhà BlueMoon'}
          </h1>
          <p className="bm-page-subtitle">
            {mayViewReports
              ? 'Mỗi ô cửa sổ là một căn hộ, sáng đèn khi căn đã nộp đủ phí của tháng.'
              : 'Mỗi ô cửa sổ là một căn hộ, sáng đèn khi căn đang có người ở.'}
          </p>
        </div>
        {mayCollect && (
          <Link to="/collections/counter" className="bm-btn-primary">
            Thu tiền
          </Link>
        )}
      </div>

      {failed.length > 0 && (
        <p role="alert" className="rounded-md bg-bad-50 px-3 py-2.5 text-bad-800">
          Một phần số liệu chưa tải được.{' '}
          <button type="button" onClick={() => failed.forEach((q) => void q.refetch())} className="font-medium underline">
            Tải lại
          </button>
        </p>
      )}

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_21rem]">
        {units?.length ? (
          <BuildingFacade units={units} legend={mayViewReports ? BALANCE_LEGEND : OCCUPANCY_LEGEND} />
        ) : (
          <div className="flex min-h-[17rem] items-center justify-center rounded-lg bg-brand-900 text-brand-200">
            {unitsFailed ? 'Chưa tải được danh sách căn hộ' : units ? 'Chưa có căn hộ nào' : 'Đang tải danh sách căn hộ'}
          </div>
        )}

        <div>
          {mayViewReports && (
            <div className="border-b border-ink-200 pb-4">
              <div className="text-ink-600">{billed === 0 ? 'Chưa lập hóa đơn cho tháng này' : 'Đã thu trong số phải thu'}</div>
              <div className="mt-1 text-4xl font-semibold tabular-nums text-ink-900">
                {paidPercent === null ? '—' : `${paidPercent.toLocaleString('vi-VN')}%`}
              </div>
              <div className="mt-3 h-2 overflow-hidden rounded-sm bg-ink-200" aria-hidden="true">
                <div className="h-full bg-lamp-400" style={{ width: `${paidPercent ?? 0}%` }} />
              </div>
            </div>
          )}
          <dl className="divide-y divide-ink-200">
            {mayViewReports && (
              <>
                <Figure label="Phải thu">{billed === undefined ? '—' : formatVND(billed)}</Figure>
                <Figure label="Đã thu">{paid === undefined ? '—' : formatVND(paid)}</Figure>
                <Figure label="Còn nợ" className={outstanding ? 'text-bad-700' : 'text-ink-900'}>
                  {outstanding === undefined ? '—' : formatVND(outstanding)}
                </Figure>
              </>
            )}
            <Figure label="Căn đang ở">{apartments ? `${occupied} trên ${apartments.length}` : '—'}</Figure>
            {mayCollect && (
              <Figure label="Đợt đóng góp đang nhận">
                {campaignsQuery.data === undefined ? (
                  '—'
                ) : canOpen(role, '/billing/campaigns') ? (
                  <Link to="/billing/campaigns" className="bm-link">
                    {campaignsQuery.data.totalElements}
                  </Link>
                ) : (
                  campaignsQuery.data.totalElements
                )}
              </Figure>
            )}
          </dl>
        </div>
      </div>

      {mayViewReports && (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-x-10 gap-y-8 xl:grid-cols-2">
          <section>
            <div className="mb-3 flex items-baseline justify-between gap-3">
              <h2 className="bm-section-title">Căn còn nợ phí tháng này</h2>
              {debtors && debtors.length > MAX_DEBTORS && (
                <Link to="/reports" className="bm-link text-[13px]">
                  Xem cả {debtors.length} căn
                </Link>
              )}
            </div>
            {!debtors ? (
              <p className="text-ink-500">{balancesQuery.isError ? 'Chưa tải được công nợ.' : 'Đang tải công nợ'}</p>
            ) : debtors.length === 0 ? (
              <p className="text-ink-500">{billed === 0 ? 'Chưa có hóa đơn nào trong tháng.' : 'Mọi căn đã nộp đủ.'}</p>
            ) : (
              <ul className="divide-y divide-ink-200 border-y border-ink-200">
                {debtors.slice(0, MAX_DEBTORS).map((row) => (
                  <li key={row.apartmentId} className="grid grid-cols-[5rem_minmax(0,1fr)_auto_auto] items-center gap-3 py-2">
                    <Link to={`/residency/apartments/${row.apartmentId}`} className="bm-link font-semibold">
                      {row.apartmentCode}
                    </Link>
                    <Badge meta={BALANCE_STATUS_LABELS[row.status]} />
                    <span className="font-medium tabular-nums text-ink-900">{formatVND(row.outstanding)}</span>
                    <Link to={`/collections/counter?code=${encodeURIComponent(row.apartmentCode)}`} className="bm-row-action">
                      Thu
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section>
            <div className="mb-3 flex items-baseline justify-between gap-3">
              <h2 className="bm-section-title">Phí phải thu và đã thu, 5 tháng gần nhất</h2>
              <Link to="/reports" className="bm-link text-[13px]">
                Mở báo cáo
              </Link>
            </div>
            <BilledChart rows={reportQuery.data?.rows ?? []} />
          </section>
        </div>
      )}
    </div>
  );
};
