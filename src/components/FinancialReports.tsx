import React, { useMemo, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { BankState, CurrencyCode, FinancialKPIs } from '../types/banking';
import {
  calculateAssetDepreciation,
  convertCurrency,
  downloadCSV,
  filterMonthlyByPeriod,
  formatCurrency,
  formatPercent,
  ReportingPeriod,
} from '../utils/financialCalculations';
import { RolePermissions } from '../config/roles';

type ReportTab =
  | 'income'
  | 'balance'
  | 'cashflow'
  | 'monthly'
  | 'assets'
  | 'loans';

interface FinancialReportsProps {
  state: BankState;
  kpis: FinancialKPIs;
  currency: CurrencyCode;
  permissions: RolePermissions;
}

const TABS: { id: ReportTab; label: string }[] = [
  { id: 'income', label: 'Income Statement' },
  { id: 'balance', label: 'Balance Sheet' },
  { id: 'cashflow', label: 'Cash Flow Summary' },
  { id: 'monthly', label: 'Monthly Performance' },
  { id: 'assets', label: 'Asset Valuation' },
  { id: 'loans', label: 'Loan Portfolio' },
];

const PERIOD_LABELS: Record<ReportingPeriod, string> = {
  FY2026: 'Full Year 2026',
  H1: 'H1 2026 (Jan–Jun)',
  H2: 'H2 2026 (Jul–Dec)',
  Q4: 'Q4 2026 (Oct–Dec)',
};

export function FinancialReports({
  state,
  kpis,
  currency,
  permissions,
}: FinancialReportsProps) {
  const [activeTab, setActiveTab] = useState<ReportTab>('income');
  const [period, setPeriod] = useState<ReportingPeriod>('FY2026');
  const [exportNote, setExportNote] = useState('');

  const periodMonths = useMemo(
    () => filterMonthlyByPeriod(state.monthlyPerformance, period),
    [state.monthlyPerformance, period]
  );

  const periodTotals = useMemo(() => {
    const rev = periodMonths.reduce((s, m) => s + m.revenueUsd, 0);
    const interest = periodMonths.reduce((s, m) => s + m.interestIncomeUsd, 0);
    const fee = periodMonths.reduce((s, m) => s + m.feeIncomeUsd, 0);
    const exp = periodMonths.reduce((s, m) => s + m.expensesUsd, 0);
    const net = rev - exp;
    const margin = rev > 0 ? (net / rev) * 100 : 0;
    return { rev, interest, fee, exp, net, margin };
  }, [periodMonths]);

  const incomeBreakdown = useMemo(() => {
    const baseRev = period === 'FY2026' ? kpis.totalRevenueUsd : periodTotals.rev;
    const baseExp = period === 'FY2026' ? kpis.totalExpensesUsd : periodTotals.exp;
    const netProfit = baseRev - baseExp;
    const margin = baseRev > 0 ? (netProfit / baseRev) * 100 : 0;
    const otherDelta = Math.max(0, baseRev - (periodTotals.interest + periodTotals.fee));

    return {
      totalRevenue: baseRev,
      totalExpenses: baseExp,
      netProfit,
      margin,
      adjustedInterest: periodTotals.interest + otherDelta,
      feeIncome: periodTotals.fee,
      depositInterestExpense: baseExp * 0.42,
      itAndOperations: baseExp * 0.34,
      staffAndAdmin: baseExp * 0.16,
      depreciationExpense: baseExp * 0.08,
    };
  }, [period, periodTotals, kpis]);

  const balanceSheet = useMemo(() => {
    const sumCat = (cat: string) =>
      state.assets
        .filter((a) => a.category === cat && a.status !== 'Retired')
        .reduce((s, a) => s + a.currentValueUsd, 0);

    return {
      cash: sumCat('Cash & Cash Equivalents'),
      loans: kpis.totalLoansUsd,
      property: sumCat('Buildings & Properties'),
      equipment: sumCat('Equipment'),
      itInfra: sumCat('IT Infrastructure'),
      investments: sumCat('Investments'),
      deposits: kpis.totalDepositsUsd,
      borrowings: Math.max(0, kpis.totalLiabilitiesUsd - kpis.totalDepositsUsd),
      equity: kpis.shareholdersEquityUsd,
    };
  }, [state.assets, kpis]);

  const cashFlow = useMemo(() => {
    const depositsInflow = state.transactions
      .filter((t) => t.type === 'Deposit' && t.status === 'Completed')
      .reduce((s, t) => s + t.amountUsd, 0);
    const withdrawalsOutflow = state.transactions
      .filter((t) => t.type === 'Withdrawal' && t.status === 'Completed')
      .reduce((s, t) => s + t.amountUsd, 0);
    const operatingNet = incomeBreakdown.netProfit + incomeBreakdown.depreciationExpense;
    const netDepositFlow = depositsInflow - withdrawalsOutflow;
    const capexOutflow = state.assets
      .filter((a) => a.category === 'IT Infrastructure' || a.category === 'Equipment')
      .reduce((s, a) => s + a.purchaseValueUsd * 0.15, 0);

    return {
      operatingNet,
      depositsInflow,
      withdrawalsOutflow,
      netDepositFlow,
      capexOutflow,
      netCashChange: operatingNet + netDepositFlow - capexOutflow,
    };
  }, [state.transactions, state.assets, incomeBreakdown]);

  const handleExportCSV = () => {
    const cLabel = currency;
    const conv = (usd: number) => convertCurrency(usd, currency);

    if (activeTab === 'income') {
      downloadCSV(
        `vexx_income_statement_${period.toLowerCase()}_${cLabel.toLowerCase()}.csv`,
        ['Line Item', `Amount (${cLabel})`, 'Category'],
        [
          ['Interest Income (Loans & Advances)', conv(incomeBreakdown.adjustedInterest), 'Revenue'],
          ['Digital Fees & KHQR Income', conv(incomeBreakdown.feeIncome), 'Revenue'],
          ['Total Revenue', conv(incomeBreakdown.totalRevenue), 'Revenue Total'],
          ['Interest Expense on Deposits', conv(incomeBreakdown.depositInterestExpense), 'Expense'],
          ['IT Infrastructure & Cloud Ops', conv(incomeBreakdown.itAndOperations), 'Expense'],
          ['Personnel & Digital Governance', conv(incomeBreakdown.staffAndAdmin), 'Expense'],
          ['Asset Depreciation', conv(incomeBreakdown.depreciationExpense), 'Expense'],
          ['Total Operating Expenses', conv(incomeBreakdown.totalExpenses), 'Expense Total'],
          ['Net Profit', conv(incomeBreakdown.netProfit), 'Bottom Line'],
        ]
      );
    } else if (activeTab === 'balance') {
      downloadCSV(
        `vexx_balance_sheet_${cLabel.toLowerCase()}.csv`,
        ['Section', 'Account', `Amount (${cLabel})`],
        [
          ['Assets', 'Cash & Cash Equivalents', conv(balanceSheet.cash)],
          ['Assets', 'Loans & Advances (Net)', conv(balanceSheet.loans)],
          ['Assets', 'Buildings & Properties', conv(balanceSheet.property)],
          ['Assets', 'Equipment', conv(balanceSheet.equipment)],
          ['Assets', 'IT Infrastructure', conv(balanceSheet.itInfra)],
          ['Assets', 'Treasury & Bond Investments', conv(balanceSheet.investments)],
          ['Assets', 'Total Bank Assets', conv(kpis.totalBankAssetsUsd)],
          ['Liabilities', 'Customer & Savings Deposits', conv(balanceSheet.deposits)],
          ['Liabilities', 'Institutional Borrowings & Reserves', conv(balanceSheet.borrowings)],
          ['Liabilities', 'Total Liabilities', conv(kpis.totalLiabilitiesUsd)],
          ['Equity', "Shareholders' Equity & Retained Earnings", conv(balanceSheet.equity)],
        ]
      );
    } else if (activeTab === 'cashflow') {
      downloadCSV(
        `vexx_cash_flow_${period.toLowerCase()}_${cLabel.toLowerCase()}.csv`,
        ['Cash Flow Category', 'Line Item', `Amount (${cLabel})`],
        [
          ['Operating', 'Net Profit + Non-Cash Depreciation', conv(cashFlow.operatingNet)],
          ['Financing / Deposits', 'Customer Deposit Inflows (Simulated)', conv(cashFlow.depositsInflow)],
          ['Financing / Deposits', 'Customer Withdrawal Outflows (Simulated)', conv(-cashFlow.withdrawalsOutflow)],
          ['Investing', 'Digital & Equipment Capital Outlay', conv(-cashFlow.capexOutflow)],
          ['Summary', 'Net Cash Movement', conv(cashFlow.netCashChange)],
        ]
      );
    } else if (activeTab === 'monthly') {
      downloadCSV(
        `vexx_monthly_performance_${period.toLowerCase()}_${cLabel.toLowerCase()}.csv`,
        ['Month', `Revenue (${cLabel})`, `Expenses (${cLabel})`, `Net Profit (${cLabel})`, `Total Assets (${cLabel})`, `Deposits (${cLabel})`, `Loans (${cLabel})`],
        periodMonths.map((m) => [
          m.month,
          conv(m.revenueUsd),
          conv(m.expensesUsd),
          conv(m.netProfitUsd),
          conv(m.totalAssetsUsd),
          conv(m.totalDepositsUsd),
          conv(m.totalLoansUsd),
        ])
      );
    } else if (activeTab === 'assets') {
      downloadCSV(
        `vexx_asset_valuation_${cLabel.toLowerCase()}.csv`,
        ['Asset Code', 'Name', 'Category', `Purchase Value (${cLabel})`, `Current Value (${cLabel})`, `Accumulated Depreciation (${cLabel})`, 'Status'],
        state.assets.map((a) => {
          const dep = calculateAssetDepreciation(a);
          return [
            a.assetCode,
            a.name,
            a.category,
            conv(a.purchaseValueUsd),
            conv(a.currentValueUsd),
            conv(dep.accumulatedDepreciationUsd),
            a.status,
          ];
        })
      );
    } else {
      downloadCSV(
        `vexx_loan_portfolio_${cLabel.toLowerCase()}.csv`,
        ['Loan Number', 'Customer', 'Purpose', `Principal (${cLabel})`, 'APR (%)', 'Months Paid', 'Duration (m)', `Outstanding (${cLabel})`, 'Status'],
        state.loans.map((l) => [
          l.loanNumber,
          l.customerName,
          l.purpose,
          conv(l.principalUsd),
          l.annualInterestRate,
          l.monthsPaid,
          l.durationMonths,
          conv(l.outstandingBalanceUsd),
          l.status,
        ])
      );
    }
    setExportNote(
      `Exported ${TABS.find((t) => t.id === activeTab)?.label} (${PERIOD_LABELS[period]} · ${currency}).`
    );
  };

  return (
    <div className="space-y-5">
      {/* Toolbar (hidden when printing) */}
      <div className="vexx-card p-4 space-y-3 no-print">
        <div className="flex flex-wrap gap-1 p-1 bg-[#141414] rounded-xl">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveTab(tab.id);
                setExportNote('');
              }}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                activeTab === tab.id
                  ? 'bg-[#DFFF35] text-[#000000]'
                  : 'text-[#8E9299] hover:text-[#FFFFFF]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-1 border-t border-[#222224]">
          <div className="flex items-center gap-2">
            <label htmlFor="report-period" className="text-xs font-medium text-[#8E9299]">
              Reporting Period
            </label>
            <select
              id="report-period"
              value={period}
              onChange={(e) => setPeriod(e.target.value as ReportingPeriod)}
              className="px-3 py-1.5 text-xs font-semibold border border-[#3A3A3C]/40 rounded-xl bg-[#1C1C1E] text-[#FFFFFF]"
            >
              {(Object.keys(PERIOD_LABELS) as ReportingPeriod[]).map((p) => (
                <option key={p} value={p}>
                  {PERIOD_LABELS[p]}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#222224] bg-[#1C1C1E] hover:bg-[#0A0A0A] text-[#FFFFFF] text-xs font-semibold transition-colors whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Report</span>
            </button>
            {permissions.canExportReports && (
              <button
                type="button"
                onClick={handleExportCSV}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#DFFF35] hover:bg-[#C5E32B] text-[#000000] text-xs font-semibold transition-colors whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export CSV</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {exportNote && (
        <div className="p-3 rounded-xl bg-[#DFFF35]/15 border border-[#DFFF35]/40 text-xs font-medium text-[#DFFF35] no-print">
          {exportNote}
        </div>
      )}

      {/* Statement Body */}
      <div className="vexx-card overflow-hidden print-flat">
        <div className="px-6 py-4 border-b border-[#222224] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h2 className="text-base font-display font-semibold text-[#FFFFFF]">
              VEXX · {TABS.find((t) => t.id === activeTab)?.label}
            </h2>
            <p className="text-xs text-[#8E9299]">
              {PERIOD_LABELS[period]} · Currency: {currency} · Unaudited Demonstration Data
            </p>
          </div>
          <span className="text-[11px] font-mono text-[#636366]">
            Generated {new Date().toISOString().slice(0, 10)}
          </span>
        </div>

        {activeTab === 'income' && (
          <div className="p-5 sm:p-6 overflow-x-auto">
            <table className="w-full text-sm border-collapse min-w-[460px]">
              <tbody className="divide-y divide-[#222224]">
                <tr className="bg-[#0A0A0A] font-semibold text-[#FFFFFF]">
                  <td className="py-2.5 px-4">Operating Revenue</td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                    {formatCurrency(incomeBreakdown.totalRevenue, currency)}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 px-6 text-[#8E9299]">Interest Income (Digital Loans &amp; Advances)</td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[#FFFFFF]">
                    {formatCurrency(incomeBreakdown.adjustedInterest, currency)}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 px-6 text-[#8E9299]">Digital Payment &amp; KHQR Transaction Fees</td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[#FFFFFF]">
                    {formatCurrency(incomeBreakdown.feeIncome, currency)}
                  </td>
                </tr>
                <tr className="bg-[#0A0A0A] font-semibold text-[#FFFFFF]">
                  <td className="py-2.5 px-4">Operating Expenses</td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                    {formatCurrency(incomeBreakdown.totalExpenses, currency)}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 px-6 text-[#8E9299]">Interest Paid on Savings &amp; Term Deposits</td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[#FFFFFF]">
                    {formatCurrency(incomeBreakdown.depositInterestExpense, currency)}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 px-6 text-[#8E9299]">IT Infrastructure, Cloud &amp; Cybersecurity</td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[#FFFFFF]">
                    {formatCurrency(incomeBreakdown.itAndOperations, currency)}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 px-6 text-[#8E9299]">Staffing &amp; Governance Administration</td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[#FFFFFF]">
                    {formatCurrency(incomeBreakdown.staffAndAdmin, currency)}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 px-6 text-[#8E9299]">Depreciation of Physical &amp; IT Assets</td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[#FFFFFF]">
                    {formatCurrency(incomeBreakdown.depreciationExpense, currency)}
                  </td>
                </tr>
                <tr className="bg-[#DFFF35] text-[#000000] font-semibold">
                  <td className="py-3 px-4">
                    Net Profit ({formatPercent(incomeBreakdown.margin)} Margin)
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums">
                    {formatCurrency(incomeBreakdown.netProfit, currency)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'balance' && (
          <div className="p-5 sm:p-6 overflow-x-auto">
            <table className="w-full text-sm border-collapse min-w-[460px]">
              <tbody className="divide-y divide-[#222224]">
                <tr className="bg-[#0A0A0A] font-semibold text-[#FFFFFF]">
                  <td className="py-2.5 px-4">Assets</td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                    {formatCurrency(kpis.totalBankAssetsUsd, currency)}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 px-6 text-[#8E9299]">Cash &amp; Cash Equivalents</td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums">{formatCurrency(balanceSheet.cash, currency)}</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-6 text-[#8E9299]">Loans &amp; Advances (Live Portfolio)</td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums">{formatCurrency(balanceSheet.loans, currency)}</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-6 text-[#8E9299]">Buildings &amp; Properties</td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums">{formatCurrency(balanceSheet.property, currency)}</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-6 text-[#8E9299]">Equipment</td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums">{formatCurrency(balanceSheet.equipment, currency)}</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-6 text-[#8E9299]">IT Infrastructure</td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums">{formatCurrency(balanceSheet.itInfra, currency)}</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-6 text-[#8E9299]">Treasury &amp; Financial Investments</td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums">{formatCurrency(balanceSheet.investments, currency)}</td>
                </tr>
                <tr className="bg-[#0A0A0A] font-semibold text-[#FFFFFF]">
                  <td className="py-2.5 px-4">Liabilities &amp; Shareholders&apos; Equity</td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                    {formatCurrency(kpis.totalLiabilitiesUsd + kpis.shareholdersEquityUsd, currency)}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 px-6 text-[#8E9299]">Customer &amp; Savings Deposits</td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums">{formatCurrency(balanceSheet.deposits, currency)}</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-6 text-[#8E9299]">Institutional Borrowings &amp; Reserves</td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums">{formatCurrency(balanceSheet.borrowings, currency)}</td>
                </tr>
                <tr className="bg-[#DFFF35] text-[#000000] font-semibold">
                  <td className="py-3 px-4">Shareholders&apos; Equity</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums">{formatCurrency(balanceSheet.equity, currency)}</td>
                </tr>
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'cashflow' && (
          <div className="p-5 sm:p-6 overflow-x-auto">
            <table className="w-full text-sm border-collapse min-w-[460px]">
              <tbody className="divide-y divide-[#222224]">
                <tr className="bg-[#0A0A0A] font-semibold text-[#FFFFFF]">
                  <td className="py-2.5 px-4">Operating Cash Flows</td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                    {formatCurrency(cashFlow.operatingNet, currency)}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 px-6 text-[#8E9299]">Net Profit + Non-Cash Depreciation Add-Back</td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums">{formatCurrency(cashFlow.operatingNet, currency)}</td>
                </tr>
                <tr className="bg-[#0A0A0A] font-semibold text-[#FFFFFF]">
                  <td className="py-2.5 px-4">Customer Deposit &amp; Withdrawal Flows</td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                    {formatCurrency(cashFlow.netDepositFlow, currency)}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 px-6 text-[#8E9299]">Completed Deposit Inflows</td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[#DFFF35]">
                    +{formatCurrency(cashFlow.depositsInflow, currency)}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 px-6 text-[#8E9299]">Completed Withdrawal Outflows</td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[#F6465D]">
                    -{formatCurrency(cashFlow.withdrawalsOutflow, currency)}
                  </td>
                </tr>
                <tr className="bg-[#0A0A0A] font-semibold text-[#FFFFFF]">
                  <td className="py-2.5 px-4">Digital Capital Expenditure</td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[#F6465D]">
                    -{formatCurrency(cashFlow.capexOutflow, currency)}
                  </td>
                </tr>
                <tr className="bg-[#DFFF35] text-[#000000] font-semibold">
                  <td className="py-3 px-4">Net Simulated Cash Position Change</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums">
                    {formatCurrency(cashFlow.netCashChange, currency)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'monthly' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#222224] bg-[#0A0A0A] font-semibold text-[#8E9299]">
                  <th className="py-3 px-4">Month</th>
                  <th className="py-3 px-4 text-right">Revenue</th>
                  <th className="py-3 px-4 text-right">Expenses</th>
                  <th className="py-3 px-4 text-right">Net Profit</th>
                  <th className="py-3 px-4 text-right">Total Assets</th>
                  <th className="py-3 px-4 text-right">Deposits</th>
                  <th className="py-3 px-4 text-right">Loans</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#222224] font-mono tabular-nums">
                {periodMonths.map((m) => (
                  <tr key={m.month} className="hover:bg-[#0A0A0A]">
                    <td className="py-2.5 px-4 font-sans font-medium text-[#FFFFFF]">{m.month}</td>
                    <td className="py-2.5 px-4 text-right">{formatCurrency(m.revenueUsd, currency)}</td>
                    <td className="py-2.5 px-4 text-right">{formatCurrency(m.expensesUsd, currency)}</td>
                    <td className="py-2.5 px-4 text-right font-semibold text-[#DFFF35]">{formatCurrency(m.netProfitUsd, currency)}</td>
                    <td className="py-2.5 px-4 text-right">{formatCurrency(m.totalAssetsUsd, currency)}</td>
                    <td className="py-2.5 px-4 text-right">{formatCurrency(m.totalDepositsUsd, currency)}</td>
                    <td className="py-2.5 px-4 text-right">{formatCurrency(m.totalLoansUsd, currency)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'assets' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#222224] bg-[#0A0A0A] font-semibold text-[#8E9299]">
                  <th className="py-3 px-4">Code</th>
                  <th className="py-3 px-4">Asset</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4 text-right">Purchase Value</th>
                  <th className="py-3 px-4 text-right">Current Value</th>
                  <th className="py-3 px-4 text-right">Depreciation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#222224] font-mono tabular-nums">
                {state.assets.map((a) => {
                  const dep = calculateAssetDepreciation(a);
                  return (
                    <tr key={a.id} className="hover:bg-[#0A0A0A]">
                      <td className="py-2.5 px-4">{a.assetCode}</td>
                      <td className="py-2.5 px-4 font-sans font-medium text-[#FFFFFF]">{a.name}</td>
                      <td className="py-2.5 px-4 font-sans text-[#8E9299]">{a.category}</td>
                      <td className="py-2.5 px-4 text-right">{formatCurrency(a.purchaseValueUsd, currency)}</td>
                      <td className="py-2.5 px-4 text-right font-semibold">{formatCurrency(a.currentValueUsd, currency)}</td>
                      <td className="py-2.5 px-4 text-right text-[#E9B949]">{formatCurrency(dep.accumulatedDepreciationUsd, currency)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'loans' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#222224] bg-[#0A0A0A] font-semibold text-[#8E9299]">
                  <th className="py-3 px-4">Loan ID</th>
                  <th className="py-3 px-4">Borrower</th>
                  <th className="py-3 px-4 text-right">Principal</th>
                  <th className="py-3 px-4 text-right">APR</th>
                  <th className="py-3 px-4 text-right">Installment</th>
                  <th className="py-3 px-4 text-right">Outstanding</th>
                  <th className="py-3 px-4 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#222224] font-mono tabular-nums">
                {state.loans.map((l) => (
                  <tr key={l.id} className="hover:bg-[#0A0A0A]">
                    <td className="py-2.5 px-4">{l.loanNumber}</td>
                    <td className="py-2.5 px-4 font-sans font-medium text-[#FFFFFF]">{l.customerName}</td>
                    <td className="py-2.5 px-4 text-right">{formatCurrency(l.principalUsd, currency)}</td>
                    <td className="py-2.5 px-4 text-right">{l.annualInterestRate}%</td>
                    <td className="py-2.5 px-4 text-right">{formatCurrency(l.monthlyInstallmentUsd, currency)}</td>
                    <td className="py-2.5 px-4 text-right font-semibold">{formatCurrency(l.outstandingBalanceUsd, currency)}</td>
                    <td className="py-2.5 px-4 text-right font-sans">{l.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="px-6 py-3 bg-[#0A0A0A] border-t border-[#222224] text-[11px] text-[#8E9299]">
          Notice: Figures displayed above are derived from fictional demonstration records for university EFMI analysis and do not represent audited financial statements.
        </div>
      </div>
    </div>
  );
}
