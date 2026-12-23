import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Building2,
  HeartHandshake,
  TrendingUp,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { residencyService } from '@/services/residencyService';
import { billingService } from '@/services/billingService';
import { collectionsService } from '@/services/collectionsService';
import { currentYearMonth, formatPeriod, formatVND, monthsBefore } from '@/lib/format';
import { BALANCE_STATUS_LABELS } from '@/lib/labels';
import { Badge } from '@/components/ui/Badge';
import { useRole } from '@/context/RoleContext';
import { fetchAllPages } from '@/lib/fetchAllPages';
import { canCollect, canViewReports } from '@/lib/permissions';

export const DashboardPage: React.FC = () => {
  const { role } = useRole();
  const canBilling = role === 'ADMIN' || role === 'ACCOUNTANT';
  const mayCollect = canCollect(role);
  const mayViewReports = canViewReports(role);
  const period = currentYearMonth();

  const { data: apartmentsPage } = useQuery({
    queryKey: ['dashboard', 'apartments'],
    queryFn: () => residencyService.getApartments({ page: 0, size: 1 }),
  });

  const { data: occupiedPage } = useQuery({
    queryKey: ['dashboard', 'apartments', 'occupied'],
    queryFn: () => residencyService.getApartments({ status: 'OCCUPIED', page: 0, size: 1 }),
  });

  const { data: campaignsPage } = useQuery({
    queryKey: ['dashboard', 'campaigns'],
    queryFn: () => billingService.getCampaigns({ status: 'ACTIVE', page: 0, size: 50 }),
    enabled: mayCollect,
  });

  const { data: collectionReport } = useQuery({
    queryKey: ['dashboard', 'collections', period],
    queryFn: () =>
      collectionsService.getCollectionReport({
        fromPeriod: monthsBefore(period, 4),
        toPeriod: period,
        groupBy: 'month',
      }),
    enabled: mayViewReports,
  });

  const { data: balanceRows } = useQuery({
    queryKey: ['dashboard', 'balances', period],
    queryFn: () =>
      fetchAllPages(async (page, size) =>
        (await collectionsService.getApartmentBalances({ period, page, size })).rows,
      ),
    enabled: mayViewReports,
  });

  const totalApts = apartmentsPage?.totalElements ?? 0;
  const occupiedCount = occupiedPage?.totalElements ?? 0;
  const vacantCount = totalApts - occupiedCount;

  const currentMonthBucket = collectionReport?.rows.find((r) => r.bucket === period);
  const collectionPercent = currentMonthBucket?.collectionPercent ?? 0;
  const activeCampaigns = campaignsPage?.totalElements ?? 0;

  const debtApartments = (balanceRows ?? []).filter((r) => r.outstanding > 0);
  const totalOutstanding = debtApartments.reduce((sum, r) => sum + r.outstanding, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="bm-page-title">Tổng quan vận hành BlueMoon</h1>
          <p className="bm-page-subtitle">
            Kỳ kế toán hiện tại: <span className="font-semibold text-indigo-700">{formatPeriod(period)}</span>
          </p>
        </div>
        {mayCollect && (
          <div className="flex items-center gap-2">
            <Link to="/collections/counter" className="bm-btn-primary">
              Mở quầy thu tiền
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        )}
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bm-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Tổng số căn hộ</span>
            <div className="h-9 w-9 rounded-lg bg-indigo-50 text-indigo-700 flex items-center justify-center">
              <Building2 className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-bold text-slate-900 tabular-nums">{totalApts}</div>
          <div className="mt-1.5 flex items-center gap-3 text-xs">
            <span className="text-emerald-700 font-medium">Đang ở: {occupiedCount}</span>
            <span className="text-slate-400">•</span>
            <span className="text-slate-500">Trống: {vacantCount}</span>
          </div>
        </div>

        {mayViewReports && (
          <>
            <div className="bm-card p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">Tỷ lệ thu phí tháng {formatPeriod(period)}</span>
                <div className="h-9 w-9 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
                  <TrendingUp className="h-5 w-5" />
                </div>
              </div>
              <div className="mt-3 text-2xl font-bold text-slate-900 tabular-nums">
                {collectionPercent !== null ? `${collectionPercent}%` : '—'}
              </div>
              <div className="mt-1.5 text-xs text-slate-500">
                Đã phân bổ: <span className="font-medium text-slate-700">{formatVND(currentMonthBucket?.allocatedToInvoices ?? 0)}</span>
              </div>
            </div>

            <div className="bm-card p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">Tổng công nợ còn lại</span>
                <div className="h-9 w-9 rounded-lg bg-rose-50 text-rose-700 flex items-center justify-center">
                  <AlertCircle className="h-5 w-5" />
                </div>
              </div>
              <div className="mt-3 text-2xl font-bold text-rose-700 tabular-nums">
                {formatVND(totalOutstanding)}
              </div>
              <div className="mt-1.5 text-xs text-slate-500">
                {debtApartments.length} căn hộ còn dư nợ trong kỳ
              </div>
            </div>
          </>
        )}

        {mayCollect && (
          <div className="bm-card p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">Đợt đóng góp đang mở</span>
              <div className="h-9 w-9 rounded-lg bg-sky-50 text-sky-700 flex items-center justify-center">
                <HeartHandshake className="h-5 w-5" />
              </div>
            </div>
            <div className="mt-3 text-2xl font-bold text-slate-900 tabular-nums">{activeCampaigns}</div>
            <div className="mt-1.5 text-xs text-slate-500">
              {canBilling ? (
                <Link to="/billing/campaigns" className="text-indigo-700 hover:underline font-medium">
                  Xem danh sách quỹ →
                </Link>
              ) : (
                <span>Đang tiếp nhận ủng hộ</span>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Main Grid: Chart + Debtor Quick List */}
      {mayViewReports && (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          <div className="bm-card p-5 xl:col-span-2">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  Đối chiếu Phải thu vs Thực thu theo tháng
                </h2>
                <p className="text-xs text-slate-500">
                  So sánh tổng hóa đơn phát sinh và dòng tiền thực nhận (Phí + Thu hộ + Đóng góp)
                </p>
              </div>
              {canBilling && (
                <Link to="/reports" className="text-xs font-medium text-indigo-700 hover:underline">
                  Xem chi tiết →
                </Link>
              )}
            </div>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={collectionReport?.rows ?? []} margin={{ top: 8, right: 12, left: 8, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="bucket" tick={{ fontSize: 12, fill: '#475569' }} />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    tickFormatter={(v) => `${(v / 1_000_000).toFixed(0)}tr`}
                  />
                  <Tooltip
                    formatter={(value: number) => formatVND(value)}
                    contentStyle={{ borderRadius: 10, borderColor: '#e2e8f0', fontSize: 12 }}
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="billed" name="Phải thu hóa đơn" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="allocatedToInvoices" name="Đã phân bổ hóa đơn" fill="#10b981" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="cashTotal" name="Tổng dòng tiền thực thu" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bm-card flex flex-col">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">Căn hộ còn công nợ</h2>
                <p className="text-xs text-slate-500">Kỳ {formatPeriod(period)}</p>
              </div>
              {mayCollect && (
                <Link to="/collections/counter" className="text-xs font-medium text-indigo-700 hover:underline">
                  Thu tiền
                </Link>
              )}
            </div>
            <div className="divide-y divide-slate-100 flex-1 overflow-y-auto">
              {debtApartments.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-400">
                  Không có căn hộ nào còn nợ trong kỳ này.
                </div>
              ) : (
                debtApartments.map((row) => (
                  <div key={row.apartmentId} className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-slate-50/70">
                    <div>
                      <div className="flex items-center gap-2">
                        <Link
                          to={`/residency/apartments/${row.apartmentId}`}
                          className="font-semibold text-slate-900 hover:text-indigo-700"
                        >
                          {row.apartmentCode}
                        </Link>
                        <Badge meta={BALANCE_STATUS_LABELS[row.status]} />
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        Tầng {row.floor} · {row.apartmentType}
                      </div>
                    </div>
                    <div className="text-right tabular-nums">
                      <div className="text-sm font-semibold text-rose-700">{formatVND(row.outstanding)}</div>
                      <div className="text-[11px] text-slate-400">
                        / {formatVND(row.billed)}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
