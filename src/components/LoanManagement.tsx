import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
  LabelList,
} from 'recharts';
import { Plus, CalendarDays, CheckCircle2, X, Search } from 'lucide-react';
import { CurrencyCode, Customer, Loan, LoanStatus } from '../types/banking';
import {
  calculateLoanMaturityDate,
  calculateMonthlyInstallment,
  convertCurrency,
  formatCurrency,
  generateRepaymentSchedule,
} from '../utils/financialCalculations';
import { RolePermissions } from '../config/roles';
import { EmptyState } from './ui/EmptyState';
import {
  CHART_ANIMATION,
  CHART_AXIS_TICK,
  CHART_COLORS,
  CHART_TOOLTIP_ITEM_STYLE,
  CHART_TOOLTIP_LABEL_STYLE,
  CHART_TOOLTIP_STYLE,
  formatChartAxisCurrency,
  formatChartTooltipCurrency,
} from './charts/chartTheme';
import { ChartCard, ProgressChartRow } from './charts/ChartPrimitives';

interface LoanManagementProps {
  loans: Loan[];
  customers: Customer[];
  currency: CurrencyCode;
  permissions: RolePermissions;
  openCreateSignal?: number;
  onCreateLoan: (payload: {
    customerId: string;
    purpose: string;
    principalUsd: number;
    annualInterestRate: number;
    durationMonths: number;
  }) => void;
  onUpdateLoanStatus: (loanId: string, status: LoanStatus) => void;
  onRecordPayment: (loanId: string) => void;
}

export function LoanManagement({
  loans,
  customers,
  currency,
  permissions,
  openCreateSignal,
  onCreateLoan,
  onUpdateLoanStatus,
  onRecordPayment,
}: LoanManagementProps) {
  const [statusFilter, setStatusFilter] = useState<'All' | LoanStatus>('All');
  const [search, setSearch] = useState('');
  const [selectedLoan, setSelectedLoan] = useState<Loan | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const [customerId, setCustomerId] = useState(customers[0]?.id ?? '');
  const [purpose, setPurpose] = useState('');
  const [principalUsd, setPrincipalUsd] = useState('25000');
  const [annualRate, setAnnualRate] = useState('9.2');
  const [durationMonths, setDurationMonths] = useState('24');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (openCreateSignal && openCreateSignal > 0 && permissions.canManageLoans) {
      setErrorMsg('');
      setModalOpen(true);
    }
  }, [openCreateSignal]);

  const previewInstallment = useMemo(() => {
    const p = Number(principalUsd);
    const r = Number(annualRate);
    const d = Number(durationMonths);
    if (Number.isNaN(p) || Number.isNaN(r) || Number.isNaN(d) || p <= 0 || d <= 0) {
      return 0;
    }
    return calculateMonthlyInstallment(p, r, d);
  }, [principalUsd, annualRate, durationMonths]);

  const filteredLoans = useMemo(() => {
    const q = search.trim().toLowerCase();
    return loans.filter((l) => {
      const matchStatus = statusFilter === 'All' || l.status === statusFilter;
      const matchQ =
        !q ||
        l.loanNumber.toLowerCase().includes(q) ||
        l.customerName.toLowerCase().includes(q) ||
        l.purpose.toLowerCase().includes(q);
      return matchStatus && matchQ;
    });
  }, [loans, statusFilter, search]);

  const totals = useMemo(() => {
    const active = loans.filter((l) => l.status !== 'Paid Off');
    const principalTotal = loans.reduce((s, l) => s + l.principalUsd, 0);
    const outstanding = active.reduce((s, l) => s + l.outstandingBalanceUsd, 0);
    const npl = loans
      .filter((l) => l.status === 'Non-Performing')
      .reduce((s, l) => s + l.outstandingBalanceUsd, 0);
    const monthlyCashflow = active.reduce((s, l) => s + l.monthlyInstallmentUsd, 0);
    return { principalTotal, outstanding, npl, monthlyCashflow, activeCount: active.length };
  }, [loans]);

  const loanStatusBars = useMemo(
    () =>
      (['Active', 'Non-Performing', 'Pending', 'Paid Off'] as LoanStatus[])
        .map((status) => ({
          status,
          value: convertCurrency(
            loans
              .filter((l) => l.status === status)
              .reduce(
                (s, l) => s + Math.max(0, status === 'Paid Off' ? l.principalUsd : l.outstandingBalanceUsd),
                0
              ),
            currency
          ),
        }))
        .filter((item) => item.value > 0),
    [loans, currency]
  );

  const scheduleForSelected = useMemo(() => {
    if (!selectedLoan) return [];
    return generateRepaymentSchedule(selectedLoan);
  }, [selectedLoan]);

  const selectedScheduleSummary = useMemo(() => {
    const totalInterest = scheduleForSelected.reduce((s, r) => s + r.interestUsd, 0);
    const paidCount = scheduleForSelected.filter((r) => r.paid).length;
    return { totalInterest, paidCount };
  }, [scheduleForSelected]);

  const handleApplyLoan = (e: React.FormEvent) => {
    e.preventDefault();
    const p = Number(principalUsd);
    const r = Number(annualRate);
    const d = Number(durationMonths);

    if (!customerId) {
      setErrorMsg('Please select a customer.');
      return;
    }
    if (purpose.trim().length < 3) {
      setErrorMsg('Please enter the loan purpose (at least 3 characters).');
      return;
    }
    if (Number.isNaN(p) || p < 500) {
      setErrorMsg('Minimum loan principal is $500.00.');
      return;
    }
    if (Number.isNaN(r) || r < 0 || r > 35) {
      setErrorMsg('Interest rate must be between 0% and 35%.');
      return;
    }
    if (Number.isNaN(d) || d < 3 || d > 120) {
      setErrorMsg('Loan duration must be between 3 and 120 months.');
      return;
    }

    onCreateLoan({
      customerId,
      purpose: purpose.trim(),
      principalUsd: Number(p.toFixed(2)),
      annualInterestRate: Number(r.toFixed(2)),
      durationMonths: Math.round(d),
    });
    setModalOpen(false);
    setPurpose('');
    setErrorMsg('');
  };

  return (
    <div className="space-y-6">
      {/* Portfolio Overview */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="vexx-card p-5">
          <div className="text-xs font-medium text-[#8E9299]">Total Originated Portfolio</div>
          <div className="mt-1.5 text-2xl font-display font-bold text-[#FFFFFF] tabular-nums">
            {formatCurrency(totals.principalTotal, currency)}
          </div>
          <div className="mt-1 text-xs text-[#8E9299]">{loans.length} total loan facilities</div>
        </div>
        <div className="vexx-card p-5">
          <div className="text-xs font-medium text-[#8E9299]">Outstanding Loan Balance</div>
          <div className="mt-1.5 text-2xl font-display font-bold text-[#FFFFFF] tabular-nums">
            {formatCurrency(totals.outstanding, currency)}
          </div>
          <div className="mt-1 text-xs text-[#8E9299]">{totals.activeCount} active / open</div>
        </div>
        <div className="vexx-card p-5">
          <div className="text-xs font-medium text-[#8E9299]">Monthly Installments</div>
          <div className="mt-1.5 text-2xl font-display font-bold text-[#DFFF35] tabular-nums">
            {formatCurrency(totals.monthlyCashflow, currency)}
          </div>
          <div className="mt-1 text-xs text-[#8E9299]">Scheduled principal + interest</div>
        </div>
        <div className="vexx-card p-5">
          <div className="text-xs font-medium text-[#8E9299]">Non-Performing Exposure</div>
          <div className="mt-1.5 text-2xl font-display font-bold text-[#F6465D] tabular-nums">
            {formatCurrency(totals.npl, currency)}
          </div>
          <div className="mt-1 text-xs text-[#8E9299]">Monitored for restructuring</div>
        </div>
      </div>

      {/* Loan Portfolio Horizontal BarChart + Repayment Progress Charts */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <ChartCard
          className="xl:col-span-6"
          title="Loan Portfolio by Status"
          subtitle={`Horizontal exposure comparison (${currency})`}
        >
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                layout="vertical"
                data={loanStatusBars}
                margin={{ top: 4, right: 64, left: 16, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={CHART_COLORS.grid} horizontal={false} />
                <XAxis
                  type="number"
                  tick={CHART_AXIS_TICK}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => formatChartAxisCurrency(v, currency)}
                />
                <YAxis
                  type="category"
                  dataKey="status"
                  tick={CHART_AXIS_TICK}
                  axisLine={false}
                  tickLine={false}
                  width={106}
                />
                <Tooltip
                  contentStyle={CHART_TOOLTIP_STYLE}
                  itemStyle={CHART_TOOLTIP_ITEM_STYLE}
                  labelStyle={CHART_TOOLTIP_LABEL_STYLE}
                  formatter={(val) => formatChartTooltipCurrency(val, currency)}
                />
                <Bar dataKey="value" name="Exposure" radius={[0, 6, 6, 0]} barSize={24} {...CHART_ANIMATION}>
                  {loanStatusBars.map((item) => (
                    <Cell
                      key={item.status}
                      fill={
                        item.status === 'Non-Performing'
                          ? CHART_COLORS.negative
                          : item.status === 'Paid Off'
                            ? CHART_COLORS.tertiary
                            : item.status === 'Pending'
                              ? CHART_COLORS.secondary
                              : CHART_COLORS.primary
                      }
                    />
                  ))}
                  <LabelList
                    dataKey="value"
                    position="right"
                    fill={CHART_COLORS.tertiary}
                    fontSize={11}
                    formatter={(v: unknown) => formatChartAxisCurrency(Number(v ?? 0), currency)}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          className="xl:col-span-6"
          title="Loan Repayment Progress"
          subtitle="Principal repaid across top active & impaired facilities"
        >
          <div className="space-y-4">
            {loans
              .filter((l) => l.status !== 'Pending')
              .slice(0, 4)
              .map((loan) => {
                const paidPct =
                  loan.principalUsd > 0
                    ? ((loan.principalUsd - loan.outstandingBalanceUsd) / loan.principalUsd) * 100
                    : 0;
                return (
                  <ProgressChartRow
                    key={loan.id}
                    label={loan.customerName}
                    meta={loan.loanNumber}
                    percent={paidPct}
                    tone={
                      loan.status === 'Non-Performing'
                        ? 'negative'
                        : loan.status === 'Paid Off'
                          ? 'neutral'
                          : 'primary'
                    }
                    valueLabel={formatCurrency(loan.outstandingBalanceUsd, currency, { compact: true })}
                  />
                );
              })}
          </div>
        </ChartCard>
      </div>

      {/* Filter & Actions */}
      <div className="vexx-card p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 flex-1">
          <div className="relative flex-1 max-w-xs">
            <Search className="w-4 h-4 text-[#636366] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <label htmlFor="loan-search" className="sr-only">
              Search loans
            </label>
            <input
              id="loan-search"
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search loan ID, borrower..."
              className="w-full pl-9 pr-3 py-2 text-xs border border-[#222224] rounded-xl focus:outline-none focus:ring-2 focus:border-[#3A3A3C] focus:ring-2 focus:ring-[#3A3A3C]/45"
            />
          </div>
          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#141414] rounded-xl w-fit">
            {(['All', 'Active', 'Non-Performing', 'Pending', 'Paid Off'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                  statusFilter === st
                    ? 'bg-[#DFFF35] text-[#000000]'
                    : 'text-[#8E9299] hover:text-[#FFFFFF]'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {permissions.canManageLoans && (
          <button
            type="button"
            onClick={() => {
              setErrorMsg('');
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#DFFF35] hover:bg-[#C5E32B] text-[#000000] text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>New Loan Application</span>
          </button>
        )}
      </div>

      {/* Loans Table with Repayment Progress Bars */}
      <div className="vexx-card overflow-hidden">
        {filteredLoans.length === 0 ? (
          <EmptyState
            title="No loans match your filter"
            description="Adjust the status tabs or search term to view active or historical loans."
            actionLabel="Show All Loans"
            onAction={() => {
              setStatusFilter('All');
              setSearch('');
            }}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#222224] bg-[#222224]/70 text-xs font-semibold text-[#8E9299]">
                  <th className="py-3 px-4">Loan ID / Maturity</th>
                  <th className="py-3 px-4">Borrower &amp; Purpose</th>
                  <th className="py-3 px-4 text-right">Rate / Installment</th>
                  <th className="py-3 px-4">Repayment Progress</th>
                  <th className="py-3 px-4 text-right">Outstanding</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#222224] text-sm">
                {filteredLoans.map((loan) => {
                  const pct =
                    loan.durationMonths > 0
                      ? Math.min(100, Math.round((loan.monthsPaid / loan.durationMonths) * 100))
                      : 0;
                  const maturityDate = calculateLoanMaturityDate(loan.startDate, loan.durationMonths);
                  return (
                    <tr key={loan.id} className="hover:bg-[#222224]/70 transition-colors">
                      <td className="py-3 px-4 font-mono text-xs whitespace-nowrap">
                        <div className="font-semibold text-[#FFFFFF]">{loan.loanNumber}</div>
                        <div className="text-[11px] text-[#636366]">Due {maturityDate}</div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-[#FFFFFF]">{loan.customerName}</div>
                        <div className="text-xs text-[#8E9299]">{loan.purpose}</div>
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                        <div className="font-semibold text-[#FFFFFF]">
                          {formatCurrency(loan.monthlyInstallmentUsd, currency)}/mo
                        </div>
                        <div className="text-[11px] text-[#636366]">
                          {loan.annualInterestRate}% APR · {formatCurrency(loan.principalUsd, currency, { compact: true })}
                        </div>
                      </td>
                      <td className="py-3 px-4 min-w-[140px]">
                        <div className="flex items-center justify-between text-[11px] font-mono text-[#8E9299] mb-1 tabular-nums">
                          <span>
                            {loan.monthsPaid}/{loan.durationMonths} mo
                          </span>
                          <span>{pct}%</span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-[#141414] overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              loan.status === 'Non-Performing'
                                ? 'bg-[#F6465D]/150'
                                : loan.status === 'Paid Off'
                                  ? 'bg-[#DFFF35]/150'
                                  : 'bg-[#DFFF35]'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs font-semibold text-[#FFFFFF] tabular-nums whitespace-nowrap">
                        {formatCurrency(loan.outstandingBalanceUsd, currency)}
                      </td>
                      <td className="py-3 px-4 text-xs font-medium whitespace-nowrap">
                        {permissions.canManageLoans ? (
                          <select
                            aria-label={`Change status for ${loan.loanNumber}`}
                            value={loan.status}
                            onChange={(e) => onUpdateLoanStatus(loan.id, e.target.value as LoanStatus)}
                            className={`text-xs font-semibold bg-[#1C1C1E] border border-[#222224] rounded-lg px-2 py-1 ${
                              loan.status === 'Non-Performing'
                                ? 'text-[#F6465D]'
                                : loan.status === 'Paid Off'
                                  ? 'text-[#8E9299]'
                                  : loan.status === 'Pending'
                                    ? 'text-[#E9B949]'
                                    : 'text-[#DFFF35]'
                            }`}
                          >
                            <option value="Active">Active</option>
                            <option value="Pending">Pending</option>
                            <option value="Non-Performing">Non-Performing</option>
                            <option value="Paid Off">Paid Off</option>
                          </select>
                        ) : (
                          <span>{loan.status}</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setSelectedLoan(loan)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#222224] bg-[#1C1C1E] text-xs font-medium text-[#FFFFFF] hover:bg-[#0A0A0A]"
                          >
                            <CalendarDays className="w-3.5 h-3.5" />
                            <span>Schedule</span>
                          </button>
                          {permissions.canManageLoans &&
                            loan.status !== 'Paid Off' &&
                            loan.outstandingBalanceUsd > 0 && (
                              <button
                                type="button"
                                onClick={() => onRecordPayment(loan.id)}
                                title="Record 1 monthly installment"
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#DFFF35]/15 text-[#DFFF35] hover:bg-[#DFFF35]/20 text-xs font-semibold"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Pay 1m</span>
                              </button>
                            )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* New Loan Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="New Loan Application"
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="bg-[#1C1C1E] border border-[#3A3A3C]/40 rounded-2xl w-full max-w-lg p-6 space-y-4 shadow-xl animate-modal-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-display font-semibold text-[#FFFFFF]">
                Originate Digital Loan
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close loan modal"
                className="p-1.5 rounded-lg text-[#8E9299] hover:bg-[#141414]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {errorMsg && (
              <div className="p-3 rounded-xl bg-[#F6465D]/15 border border-[#F6465D]/45 text-xs text-[#F6465D]">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleApplyLoan} className="space-y-3.5">
              <div>
                <label htmlFor="loan-customer" className="block text-xs font-medium text-[#FFFFFF] mb-1">
                  Borrower
                </label>
                <select
                  id="loan-customer"
                  value={customerId}
                  onChange={(e) => setCustomerId(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#3A3A3C]/40 rounded-xl bg-[#1C1C1E]"
                >
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.fullName} ({c.accountNumber})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="loan-purpose" className="block text-xs font-medium text-[#FFFFFF] mb-1">
                  Financing Purpose
                </label>
                <input
                  id="loan-purpose"
                  type="text"
                  required
                  value={purpose}
                  onChange={(e) => setPurpose(e.target.value)}
                  placeholder="e.g. Solar Warehouse Equipment"
                  className="w-full px-3 py-2 text-sm border border-[#3A3A3C]/35 rounded-xl"
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label htmlFor="loan-principal" className="block text-xs font-medium text-[#FFFFFF] mb-1">
                    Amount (USD)
                  </label>
                  <input
                    id="loan-principal"
                    type="number"
                    min="500"
                    step="100"
                    required
                    value={principalUsd}
                    onChange={(e) => setPrincipalUsd(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-[#3A3A3C]/35 rounded-xl"
                  />
                </div>
                <div>
                  <label htmlFor="loan-rate" className="block text-xs font-medium text-[#FFFFFF] mb-1">
                    APR (%)
                  </label>
                  <input
                    id="loan-rate"
                    type="number"
                    min="0"
                    max="35"
                    step="0.1"
                    required
                    value={annualRate}
                    onChange={(e) => setAnnualRate(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-[#3A3A3C]/35 rounded-xl"
                  />
                </div>
                <div>
                  <label htmlFor="loan-duration" className="block text-xs font-medium text-[#FFFFFF] mb-1">
                    Months
                  </label>
                  <input
                    id="loan-duration"
                    type="number"
                    min="3"
                    max="120"
                    required
                    value={durationMonths}
                    onChange={(e) => setDurationMonths(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-[#3A3A3C]/35 rounded-xl"
                  />
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#0A0A0A] border border-[#222224] flex items-center justify-between">
                <span className="text-xs font-medium text-[#8E9299]">
                  Calculated Monthly Installment
                </span>
                <span className="font-mono text-base font-bold text-[#DFFF35] tabular-nums">
                  {formatCurrency(previewInstallment, currency)}
                </span>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[#222224]">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-[#FFFFFF] border border-[#222224] rounded-xl hover:bg-[#0A0A0A]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-[#000000] bg-[#DFFF35] rounded-xl hover:bg-[#C5E32B]"
                >
                  Approve &amp; Originate Loan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Repayment Schedule Modal */}
      {selectedLoan && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Repayment Schedule for ${selectedLoan.loanNumber}`}
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setSelectedLoan(null)}
        >
          <div
            className="bg-[#1C1C1E] border border-[#3A3A3C]/40 rounded-2xl w-full max-w-3xl max-h-[85vh] flex flex-col overflow-hidden shadow-2xl animate-modal-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-[#222224] flex items-center justify-between">
              <div>
                <h3 className="text-base font-display font-semibold text-[#FFFFFF]">
                  Amortization Schedule · {selectedLoan.loanNumber}
                </h3>
                <p className="text-xs text-[#8E9299]">
                  {selectedLoan.customerName} · {selectedLoan.purpose} · {selectedLoan.annualInterestRate}% APR
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLoan(null)}
                aria-label="Close repayment schedule"
                className="p-1.5 rounded-lg text-[#8E9299] hover:bg-[#141414]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3 p-4 bg-[#0A0A0A] border-b border-[#222224] text-xs">
              <div>
                <div className="text-[#8E9299]">Installments Paid</div>
                <div className="font-mono font-bold text-[#FFFFFF] mt-0.5 tabular-nums">
                  {selectedScheduleSummary.paidCount} / {selectedLoan.durationMonths}
                </div>
              </div>
              <div>
                <div className="text-[#8E9299]">Total Lifetime Interest</div>
                <div className="font-mono font-bold text-[#FFFFFF] mt-0.5 tabular-nums">
                  {formatCurrency(selectedScheduleSummary.totalInterest, currency)}
                </div>
              </div>
              <div>
                <div className="text-[#8E9299]">Maturity Date</div>
                <div className="font-mono font-bold text-[#FFFFFF] mt-0.5">
                  {calculateLoanMaturityDate(selectedLoan.startDate, selectedLoan.durationMonths)}
                </div>
              </div>
            </div>

            <div className="overflow-y-auto flex-1">
              <table className="w-full text-left border-collapse">
                <thead className="sticky top-0 bg-[#1C1C1E] border-b border-[#222224] text-xs font-semibold text-[#8E9299]">
                  <tr>
                    <th className="py-2.5 px-4">Inst #</th>
                    <th className="py-2.5 px-4">Due Date</th>
                    <th className="py-2.5 px-4 text-right">Payment</th>
                    <th className="py-2.5 px-4 text-right">Principal</th>
                    <th className="py-2.5 px-4 text-right">Interest</th>
                    <th className="py-2.5 px-4 text-right">Remaining</th>
                    <th className="py-2.5 px-4 text-right">State</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#222224] text-xs font-mono tabular-nums">
                  {scheduleForSelected.map((row) => (
                    <tr key={row.month} className="hover:bg-[#0A0A0A]">
                      <td className="py-2 px-4 text-[#FFFFFF]">{row.month}</td>
                      <td className="py-2 px-4 text-[#8E9299]">{row.dueDate}</td>
                      <td className="py-2 px-4 text-right text-[#FFFFFF]">
                        {formatCurrency(row.paymentUsd, currency)}
                      </td>
                      <td className="py-2 px-4 text-right text-[#FFFFFF]">
                        {formatCurrency(row.principalUsd, currency)}
                      </td>
                      <td className="py-2 px-4 text-right text-[#8E9299]">
                        {formatCurrency(row.interestUsd, currency)}
                      </td>
                      <td className="py-2 px-4 text-right font-semibold text-[#FFFFFF]">
                        {formatCurrency(row.remainingBalanceUsd, currency)}
                      </td>
                      <td className="py-2 px-4 text-right font-sans">
                        <span className={row.paid ? 'text-[#DFFF35] font-semibold' : 'text-[#8E9299]'}>
                          {row.paid ? 'Paid' : 'Scheduled'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
