import React, { useMemo, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { Plus, X, LayoutGrid, List } from 'lucide-react';
import {
  CurrencyCode,
  Customer,
  SavingsAccount,
  SavingsTerm,
} from '../types/banking';
import {
  calculateSavingsProjection,
  convertCurrency,
  formatCurrency,
  getTermMonths,
} from '../utils/financialCalculations';
import { RolePermissions } from '../config/roles';
import {
  CHART_ANIMATION,
  CHART_AXIS_TICK,
  CHART_COLORS,
  CHART_GRID_PROPS,
  CHART_LEGEND_STYLE,
  CHART_TOOLTIP_ITEM_STYLE,
  CHART_TOOLTIP_LABEL_STYLE,
  CHART_TOOLTIP_STYLE,
  formatChartAxisCurrency,
  formatChartTooltipCurrency,
} from './charts/chartTheme';
import { ProgressChartRow } from './charts/ChartPrimitives';

interface SavingsManagementProps {
  savings: SavingsAccount[];
  customers: Customer[];
  currency: CurrencyCode;
  permissions: RolePermissions;
  onCreateSavings: (payload: {
    customerId: string;
    initialDepositUsd: number;
    annualInterestRate: number;
    term: SavingsTerm;
  }) => void;
}

export function SavingsManagement({
  savings,
  customers,
  currency,
  permissions,
  onCreateSavings,
}: SavingsManagementProps) {
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [calcPrincipal, setCalcPrincipal] = useState('50000');
  const [calcRate, setCalcRate] = useState('5.5');
  const [calcMonths, setCalcMonths] = useState('12');

  const [modalOpen, setModalOpen] = useState(false);
  const [customerId, setCustomerId] = useState(customers[0]?.id ?? '');
  const [initialDeposit, setInitialDeposit] = useState('15000');
  const [rate, setRate] = useState('5.4');
  const [term, setTerm] = useState<SavingsTerm>('12 Months');
  const [errorMsg, setErrorMsg] = useState('');

  const simResult = useMemo(() => {
    return calculateSavingsProjection(
      Math.max(0, Number(calcPrincipal) || 0),
      Math.max(0, Number(calcRate) || 0),
      Math.max(1, Number(calcMonths) || 1)
    );
  }, [calcPrincipal, calcRate, calcMonths]);

  const totals = useMemo(() => {
    const principalSum = savings.reduce((s, a) => s + a.initialDepositUsd, 0);
    const currentSum = savings.reduce((s, a) => s + a.currentBalanceUsd, 0);
    const interestEarned = currentSum - principalSum;
    const avgRate =
      savings.length > 0
        ? savings.reduce((s, a) => s + a.annualInterestRate, 0) / savings.length
        : 0;
    return { principalSum, currentSum, interestEarned, avgRate };
  }, [savings]);

  const chartData = savings.map((s) => ({
    code: s.accountCode,
    principal: convertCurrency(s.initialDepositUsd, currency),
    interest: convertCurrency(
      Math.max(0, s.currentBalanceUsd - s.initialDepositUsd),
      currency
    ),
  }));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const dep = Number(initialDeposit);
    const r = Number(rate);
    if (!customerId) {
      setErrorMsg('Please select a customer.');
      return;
    }
    if (Number.isNaN(dep) || dep < 100) {
      setErrorMsg('Minimum savings deposit is $100.00.');
      return;
    }
    if (Number.isNaN(r) || r <= 0 || r > 15) {
      setErrorMsg('Interest rate must be between 0.1% and 15%.');
      return;
    }
    onCreateSavings({
      customerId,
      initialDepositUsd: Number(dep.toFixed(2)),
      annualInterestRate: Number(r.toFixed(2)),
      term,
    });
    setModalOpen(false);
    setErrorMsg('');
  };

  return (
    <div className="space-y-6">
      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="vexx-card p-5">
          <div className="text-xs font-medium text-[#8E9299]">Total Term &amp; Digital Savings</div>
          <div className="mt-1.5 text-2xl font-display font-bold text-[#FFFFFF] tabular-nums">
            {formatCurrency(totals.currentSum, currency)}
          </div>
          <div className="mt-1 text-xs text-[#8E9299]">{savings.length} active &amp; matured plans</div>
        </div>
        <div className="vexx-card p-5">
          <div className="text-xs font-medium text-[#8E9299]">Accrued Customer Interest</div>
          <div className="mt-1.5 text-2xl font-display font-bold text-[#DFFF35] tabular-nums">
            +{formatCurrency(totals.interestEarned, currency)}
          </div>
          <div className="mt-1 text-xs text-[#8E9299]">Compounded yield earned by savers</div>
        </div>
        <div className="vexx-card p-5">
          <div className="text-xs font-medium text-[#8E9299]">Weighted Average Yield</div>
          <div className="mt-1.5 text-2xl font-display font-bold text-[#FFFFFF] tabular-nums">
            {totals.avgRate.toFixed(2)}%
          </div>
          <div className="mt-1 text-xs text-[#8E9299]">Annualized deposit interest rate</div>
        </div>
      </div>

      {/* Savings Chart + Calculator */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <section className="xl:col-span-8 rounded-2xl bg-[#141414] border border-[#222224] p-5 sm:p-6 flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-display font-semibold text-[#FFFFFF]">
                Savings Principal vs. Accrued Yield
              </h2>
              <p className="text-xs text-[#8E9299]">
                Performance breakdown across managed plans ({currency})
              </p>
            </div>
            {permissions.canManageSavings && (
              <button
                type="button"
                onClick={() => {
                  setErrorMsg('');
                  setModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#DFFF35] hover:bg-[#C5E32B] text-[#000000] text-xs font-semibold transition-colors whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>Open Savings Plan</span>
              </button>
            )}
          </div>
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 8, left: 4, bottom: 0 }}>
                <CartesianGrid {...CHART_GRID_PROPS} />
                <XAxis dataKey="code" tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} />
                <YAxis
                  tick={CHART_AXIS_TICK}
                  axisLine={false}
                  tickLine={false}
                  width={68}
                  tickFormatter={(v) => formatChartAxisCurrency(v, currency)}
                />
                <Tooltip
                  contentStyle={CHART_TOOLTIP_STYLE}
                  itemStyle={CHART_TOOLTIP_ITEM_STYLE}
                  labelStyle={CHART_TOOLTIP_LABEL_STYLE}
                  formatter={(value) => formatChartTooltipCurrency(value, currency)}
                />
                <Legend
                  wrapperStyle={CHART_LEGEND_STYLE}
                  formatter={(value) => (
                    <span style={{ color: CHART_COLORS.axis }}>{value}</span>
                  )}
                />
                <Bar dataKey="principal" name="Initial Deposit" stackId="a" fill={CHART_COLORS.primary} {...CHART_ANIMATION} />
                <Bar dataKey="interest" name="Interest Earned" stackId="a" fill={CHART_COLORS.secondary} radius={[4, 4, 0, 0]} {...CHART_ANIMATION} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Savings Maturity Progress Charts */}
          <div className="pt-4 border-t border-[#222224] space-y-3">
            <div className="text-xs font-semibold text-[#8E9299]">
              Savings Target &amp; Yield Progress (Top Plans)
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {savings.slice(0, 4).map((sav) => {
                const proj = calculateSavingsProjection(
                  sav.initialDepositUsd,
                  sav.annualInterestRate,
                  getTermMonths(sav.term)
                );
                const progressPct =
                  proj.projectedBalanceUsd > 0
                    ? (sav.currentBalanceUsd / proj.projectedBalanceUsd) * 100
                    : 0;
                return (
                  <ProgressChartRow
                    key={sav.id}
                    label={sav.customerName}
                    meta={sav.term}
                    percent={progressPct}
                    tone={sav.status === 'Matured' ? 'primary' : 'secondary'}
                    valueLabel={formatCurrency(sav.currentBalanceUsd, currency, { compact: true })}
                  />
                );
              })}
            </div>
          </div>
        </section>

        {/* Compound Interest Simulator */}
        <section className="xl:col-span-4 vexx-card p-5 sm:p-6 space-y-4">
          <div>
            <h3 className="text-base font-display font-semibold text-[#FFFFFF]">
              Interest &amp; Maturity Calculator
            </h3>
            <p className="text-xs text-[#8E9299]">
              Simulate monthly compounding returns
            </p>
          </div>

          <div className="space-y-3">
            <div>
              <label htmlFor="sav-calc-principal" className="block text-xs font-medium text-[#FFFFFF] mb-1">
                Initial Deposit (USD)
              </label>
              <input
                id="sav-calc-principal"
                type="number"
                min="0"
                step="500"
                value={calcPrincipal}
                onChange={(e) => setCalcPrincipal(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono border border-[#3A3A3C]/35 rounded-xl"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="sav-calc-rate" className="block text-xs font-medium text-[#FFFFFF] mb-1">
                  Annual Rate (%)
                </label>
                <input
                  id="sav-calc-rate"
                  type="number"
                  min="0"
                  max="15"
                  step="0.1"
                  value={calcRate}
                  onChange={(e) => setCalcRate(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono border border-[#3A3A3C]/35 rounded-xl"
                />
              </div>
              <div>
                <label htmlFor="sav-calc-months" className="block text-xs font-medium text-[#FFFFFF] mb-1">
                  Duration (Months)
                </label>
                <input
                  id="sav-calc-months"
                  type="number"
                  min="1"
                  max="120"
                  value={calcMonths}
                  onChange={(e) => setCalcMonths(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono border border-[#3A3A3C]/35 rounded-xl"
                />
              </div>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#0A0A0A] border border-[#222224] space-y-2">
            <div className="flex justify-between text-xs">
              <span className="text-[#8E9299]">Projected Maturity Value</span>
              <span className="font-mono font-bold text-[#FFFFFF] tabular-nums">
                {formatCurrency(simResult.projectedBalanceUsd, currency)}
              </span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-[#8E9299]">Total Interest Earned</span>
              <span className="font-mono font-semibold text-[#DFFF35] tabular-nums">
                +{formatCurrency(simResult.earnedInterestUsd, currency)}
              </span>
            </div>
          </div>
        </section>
      </div>

      {/* Portfolio View Switcher */}
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-sm font-display font-semibold text-[#FFFFFF]">
          Savings Portfolio ({savings.length})
        </h3>
        <div className="flex items-center p-1 bg-[#222224]/70 rounded-xl">
          <button
            type="button"
            onClick={() => setViewMode('cards')}
            aria-label="Savings card view"
            className={`p-1.5 rounded-lg transition-colors ${
              viewMode === 'cards' ? 'bg-[#DFFF35] text-[#000000]' : 'text-[#8E9299]'
            }`}
          >
            <LayoutGrid className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setViewMode('table')}
            aria-label="Savings table view"
            className={`p-1.5 rounded-lg transition-colors ${
              viewMode === 'table' ? 'bg-[#DFFF35] text-[#000000]' : 'text-[#8E9299]'
            }`}
          >
            <List className="w-4 h-4" />
          </button>
        </div>
      </div>

      {viewMode === 'cards' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {savings.map((acc) => {
            const proj = calculateSavingsProjection(
              acc.initialDepositUsd,
              acc.annualInterestRate,
              getTermMonths(acc.term)
            );
            const earned = Math.max(0, acc.currentBalanceUsd - acc.initialDepositUsd);
            return (
              <div key={acc.id} className="vexx-card p-5 space-y-3.5 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs text-[#8E9299]">{acc.accountCode}</span>
                    <span
                      className={`text-xs font-semibold ${
                        acc.status === 'Matured'
                          ? 'text-[#DFFF35]'
                          : acc.status === 'Active'
                            ? 'text-[#DFFF35]'
                            : 'text-[#8E9299]'
                      }`}
                    >
                      {acc.status}
                    </span>
                  </div>
                  <div className="text-sm font-display font-semibold text-[#FFFFFF] mt-1">
                    {acc.customerName}
                  </div>
                  <div className="mt-3 text-2xl font-display font-bold text-[#FFFFFF] tabular-nums">
                    {formatCurrency(acc.currentBalanceUsd, currency)}
                  </div>
                  <div className="text-xs font-mono text-[#DFFF35] mt-0.5 tabular-nums">
                    +{formatCurrency(earned, currency)} accrued · {acc.annualInterestRate.toFixed(2)}% APR
                  </div>
                </div>

                <div className="pt-3 border-t border-[#222224] text-xs space-y-1 text-[#8E9299]">
                  <div className="flex justify-between">
                    <span>Term</span>
                    <span className="font-medium text-[#FFFFFF]">{acc.term}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Projected Maturity</span>
                    <span className="font-mono font-semibold text-[#DFFF35] tabular-nums">
                      {formatCurrency(proj.projectedBalanceUsd, currency)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Maturity Date</span>
                    <span className="font-mono text-[#FFFFFF]">{acc.maturityDate}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="vexx-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#222224] bg-[#222224]/70 text-xs font-semibold text-[#8E9299]">
                  <th className="py-3 px-4">Savings Code</th>
                  <th className="py-3 px-4">Account Holder</th>
                  <th className="py-3 px-4">Term</th>
                  <th className="py-3 px-4 text-right">Rate</th>
                  <th className="py-3 px-4 text-right">Initial Deposit</th>
                  <th className="py-3 px-4 text-right">Current Balance</th>
                  <th className="py-3 px-4 text-right">Projected Maturity</th>
                  <th className="py-3 px-4 text-right">Maturity / Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#222224] text-sm">
                {savings.map((acc) => {
                  const proj = calculateSavingsProjection(
                    acc.initialDepositUsd,
                    acc.annualInterestRate,
                    getTermMonths(acc.term)
                  );
                  return (
                    <tr key={acc.id} className="hover:bg-[#222224]/70 transition-colors">
                      <td className="py-3 px-4 font-mono text-xs text-[#FFFFFF] whitespace-nowrap">
                        {acc.accountCode}
                      </td>
                      <td className="py-3 px-4 font-semibold text-[#FFFFFF]">{acc.customerName}</td>
                      <td className="py-3 px-4 text-xs text-[#8E9299] whitespace-nowrap">{acc.term}</td>
                      <td className="py-3 px-4 text-right font-mono text-xs text-[#FFFFFF] tabular-nums">
                        {acc.annualInterestRate.toFixed(2)}%
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs text-[#8E9299] tabular-nums whitespace-nowrap">
                        {formatCurrency(acc.initialDepositUsd, currency)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs font-semibold text-[#FFFFFF] tabular-nums whitespace-nowrap">
                        {formatCurrency(acc.currentBalanceUsd, currency)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs text-[#DFFF35] tabular-nums whitespace-nowrap">
                        {formatCurrency(proj.projectedBalanceUsd, currency)}
                      </td>
                      <td className="py-3 px-4 text-right text-xs whitespace-nowrap">
                        <span className="font-mono text-[#8E9299]">{acc.maturityDate}</span>
                        <span className="text-[#8E9299]"> · </span>
                        <span
                          className={
                            acc.status === 'Matured'
                              ? 'text-[#DFFF35] font-semibold'
                              : acc.status === 'Active'
                                ? 'text-[#DFFF35] font-semibold'
                                : 'text-[#8E9299]'
                          }
                        >
                          {acc.status}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create Savings Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Open Savings Plan"
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="bg-[#1C1C1E] border border-[#3A3A3C]/40 rounded-2xl w-full max-w-md p-6 space-y-4 shadow-xl animate-modal-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-display font-semibold text-[#FFFFFF]">
                Open Digital Savings Plan
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close savings modal"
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
            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label htmlFor="sav-customer" className="block text-xs font-medium text-[#FFFFFF] mb-1">
                  Customer
                </label>
                <select
                  id="sav-customer"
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
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="sav-deposit" className="block text-xs font-medium text-[#FFFFFF] mb-1">
                    Initial Deposit (USD)
                  </label>
                  <input
                    id="sav-deposit"
                    type="number"
                    min="100"
                    step="100"
                    required
                    value={initialDeposit}
                    onChange={(e) => setInitialDeposit(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-[#3A3A3C]/35 rounded-xl"
                  />
                </div>
                <div>
                  <label htmlFor="sav-rate" className="block text-xs font-medium text-[#FFFFFF] mb-1">
                    Interest Rate (%)
                  </label>
                  <input
                    id="sav-rate"
                    type="number"
                    min="0.1"
                    max="15"
                    step="0.1"
                    required
                    value={rate}
                    onChange={(e) => setRate(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-[#3A3A3C]/35 rounded-xl"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="sav-term" className="block text-xs font-medium text-[#FFFFFF] mb-1">
                  Account Term
                </label>
                <select
                  id="sav-term"
                  value={term}
                  onChange={(e) => setTerm(e.target.value as SavingsTerm)}
                  className="w-full px-3 py-2 text-sm border border-[#3A3A3C]/40 rounded-xl bg-[#1C1C1E]"
                >
                  <option value="Flexible">Flexible</option>
                  <option value="6 Months">6 Months</option>
                  <option value="12 Months">12 Months</option>
                  <option value="24 Months">24 Months</option>
                </select>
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
                  Create Savings Plan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
