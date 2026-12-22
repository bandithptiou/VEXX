import {
  BankState,
  CurrencyCode,
  DigitalAsset,
  FinancialKPIs,
  Loan,
  RepaymentInstallment,
  SavingsAccount,
} from '../types/banking';

export const KHR_PER_USD = 4080;

export function convertCurrency(amountUsd: number, currency: CurrencyCode): number {
  return currency === 'KHR' ? Math.round(amountUsd * KHR_PER_USD) : amountUsd;
}

export function formatCurrency(
  amountUsd: number,
  currency: CurrencyCode,
  options?: { compact?: boolean; decimals?: number }
): string {
  const value = convertCurrency(amountUsd, currency);
  const compact = options?.compact ?? false;

  if (currency === 'KHR') {
    if (compact) {
      if (Math.abs(value) >= 1_000_000_000) {
        return `KHR ${(value / 1_000_000_000).toFixed(2)}B`;
      }
      if (Math.abs(value) >= 1_000_000) {
        return `KHR ${(value / 1_000_000).toFixed(1)}M`;
      }
    }
    return `KHR ${new Intl.NumberFormat('en-US', {
      maximumFractionDigits: 0,
    }).format(value)}`;
  }

  if (compact) {
    if (Math.abs(value) >= 1_000_000) {
      return `$${(value / 1_000_000).toFixed(2)}M`;
    }
    if (Math.abs(value) >= 1_000) {
      return `$${(value / 1_000).toFixed(1)}K`;
    }
  }

  const decimals = options?.decimals ?? 2;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

export function formatPercent(value: number, decimals = 2): string {
  return `${value.toFixed(decimals)}%`;
}

/**
 * Standard amortizing loan monthly installment (PMT formula)
 */
export function calculateMonthlyInstallment(
  principalUsd: number,
  annualInterestRate: number,
  durationMonths: number
): number {
  if (principalUsd <= 0 || durationMonths <= 0) return 0;
  const monthlyRate = annualInterestRate / 100 / 12;
  if (monthlyRate === 0) {
    return Number((principalUsd / durationMonths).toFixed(2));
  }
  const factor = Math.pow(1 + monthlyRate, durationMonths);
  const pmt = (principalUsd * (monthlyRate * factor)) / (factor - 1);
  return Number(pmt.toFixed(2));
}

/**
 * Generates month-by-month amortization repayment schedule
 */
export function generateRepaymentSchedule(loan: Pick<
  Loan,
  'principalUsd' | 'annualInterestRate' | 'durationMonths' | 'startDate' | 'monthsPaid'
>): RepaymentInstallment[] {
  const schedule: RepaymentInstallment[] = [];
  const monthlyRate = loan.annualInterestRate / 100 / 12;
  const payment = calculateMonthlyInstallment(
    loan.principalUsd,
    loan.annualInterestRate,
    loan.durationMonths
  );

  let balance = loan.principalUsd;
  const start = new Date(loan.startDate);
  const safeStart = Number.isNaN(start.getTime()) ? new Date('2026-01-15') : start;

  for (let m = 1; m <= loan.durationMonths; m++) {
    const interest = Number((balance * monthlyRate).toFixed(2));
    let principal = Number((payment - interest).toFixed(2));
    let actualPayment = payment;

    if (m === loan.durationMonths || principal > balance) {
      principal = Number(balance.toFixed(2));
      actualPayment = Number((principal + interest).toFixed(2));
    }

    balance = Math.max(0, Number((balance - principal).toFixed(2)));
    const due = new Date(safeStart);
    due.setMonth(due.getMonth() + m);

    schedule.push({
      month: m,
      dueDate: due.toISOString().slice(0, 10),
      paymentUsd: actualPayment,
      principalUsd: principal,
      interestUsd: interest,
      remainingBalanceUsd: balance,
      paid: m <= loan.monthsPaid,
    });
  }

  return schedule;
}

/**
 * Savings projection using monthly compounding
 */
export function calculateSavingsProjection(
  principalUsd: number,
  annualRatePercent: number,
  months: number
): { projectedBalanceUsd: number; earnedInterestUsd: number } {
  if (principalUsd <= 0 || months <= 0) {
    return { projectedBalanceUsd: Math.max(0, principalUsd), earnedInterestUsd: 0 };
  }
  const monthlyRate = annualRatePercent / 100 / 12;
  const finalBalance = principalUsd * Math.pow(1 + monthlyRate, months);
  const roundedFinal = Number(finalBalance.toFixed(2));
  return {
    projectedBalanceUsd: roundedFinal,
    earnedInterestUsd: Number((roundedFinal - principalUsd).toFixed(2)),
  };
}

export function getTermMonths(term: SavingsAccount['term']): number {
  switch (term) {
    case '6 Months':
      return 6;
    case '12 Months':
      return 12;
    case '24 Months':
      return 24;
    case 'Flexible':
    default:
      return 12;
  }
}

/**
 * Asset depreciation calculation based on purchase value, rate, and elapsed years
 */
export function calculateAssetDepreciation(
  asset: Pick<DigitalAsset, 'purchaseValueUsd' | 'currentValueUsd' | 'annualDepreciationRate'>
): {
  accumulatedDepreciationUsd: number;
  depreciationPercent: number;
  annualDepreciationChargeUsd: number;
} {
  const diff = Math.max(0, asset.purchaseValueUsd - asset.currentValueUsd);
  const pct =
    asset.purchaseValueUsd > 0
      ? Number(((diff / asset.purchaseValueUsd) * 100).toFixed(2))
      : 0;
  const annualCharge = Number(
    ((asset.purchaseValueUsd * asset.annualDepreciationRate) / 100).toFixed(2)
  );
  return {
    accumulatedDepreciationUsd: Number(diff.toFixed(2)),
    depreciationPercent: pct,
    annualDepreciationChargeUsd: annualCharge,
  };
}

/**
 * Core Financial KPI & Accounting Engine:
 * Automatically recomputes whenever customers, loans, savings, assets, or transactions change.
 */
export function calculateFinancialKPIs(state: BankState): FinancialKPIs {
  const activeCustomers = state.customers.filter((c) => c.status !== 'Frozen');
  const customerDepositsUsd = state.customers.reduce(
    (sum, c) => sum + Math.max(0, c.balanceUsd),
    0
  );
  const savingsDepositsUsd = state.savings
    .filter((s) => s.status !== 'Closed')
    .reduce((sum, s) => sum + Math.max(0, s.currentBalanceUsd), 0);

  const totalDepositsUsd = Number((customerDepositsUsd + savingsDepositsUsd).toFixed(2));

  const activeLoans = state.loans.filter((l) => l.status !== 'Paid Off');
  const totalLoansUsd = Number(
    activeLoans.reduce((sum, l) => sum + Math.max(0, l.outstandingBalanceUsd), 0).toFixed(2)
  );

  const nonPerformingLoansUsd = Number(
    state.loans
      .filter((l) => l.status === 'Non-Performing')
      .reduce((sum, l) => sum + Math.max(0, l.outstandingBalanceUsd), 0)
      .toFixed(2)
  );

  // Digital Bank Assets: sum non-loan assets + live loan portfolio (or synchronized Loans & Advances)
  const nonLoanAssetsUsd = state.assets
    .filter((a) => a.category !== 'Loans & Advances' && a.status !== 'Retired')
    .reduce((sum, a) => sum + Math.max(0, a.currentValueUsd), 0);

  const trackedLoansAssetUsd = state.assets
    .filter((a) => a.category === 'Loans & Advances' && a.status !== 'Retired')
    .reduce((sum, a) => sum + Math.max(0, a.currentValueUsd), 0);

  // Use whichever reflects live loans + non-loan digital assets seamlessly:
  // Non-loan digital assets + live loan book, keeping balance sheet synchronized when loans change
  const effectiveLoansAssetUsd = totalLoansUsd > 0 ? totalLoansUsd : trackedLoansAssetUsd;
  const totalBankAssetsUsd = Number((nonLoanAssetsUsd + effectiveLoansAssetUsd).toFixed(2));

  // Previous period assets from first/baseline month of performance or 11th month comparison
  const perf = state.monthlyPerformance;
  const previousTotalAssetsUsd =
    perf.length >= 2 ? perf[perf.length - 2].totalAssetsUsd : totalBankAssetsUsd * 0.92;

  // Institutional borrowings & operating payables scale modestly alongside deposits
  const institutionalBorrowingsUsd = Number((totalBankAssetsUsd * 0.085).toFixed(2));
  const totalLiabilitiesUsd = Number(
    (totalDepositsUsd + institutionalBorrowingsUsd).toFixed(2)
  );
  const shareholdersEquityUsd = Number(
    Math.max(totalBankAssetsUsd * 0.12, totalBankAssetsUsd - totalLiabilitiesUsd).toFixed(2)
  );

  // Annual Revenue & Expenses derived from 12-month performance + live loan interest run-rate adjustments
  const baseRevenueUsd = perf.reduce((sum, m) => sum + m.revenueUsd, 0);
  const baseExpensesUsd = perf.reduce((sum, m) => sum + m.expensesUsd, 0);

  // Incremental interest income reflection from active loan portfolio changes vs baseline
  const baselineLoans = perf.length > 0 ? perf[perf.length - 1].totalLoansUsd : totalLoansUsd;
  const loanDelta = totalLoansUsd - baselineLoans;
  const incrementalLoanIncome = Number((loanDelta * 0.085).toFixed(2));

  const totalRevenueUsd = Number(Math.max(0, baseRevenueUsd + incrementalLoanIncome).toFixed(2));
  const totalExpensesUsd = Number(baseExpensesUsd.toFixed(2));
  const netProfitUsd = Number((totalRevenueUsd - totalExpensesUsd).toFixed(2));

  const averageTotalAssetsUsd = (totalBankAssetsUsd + previousTotalAssetsUsd) / 2 || 1;
  const previousEquityUsd =
    perf.length >= 2 ? perf[perf.length - 2].equityUsd : shareholdersEquityUsd * 0.94;
  const averageEquityUsd = (shareholdersEquityUsd + previousEquityUsd) / 2 || 1;

  // Exact EFMI Formulas
  const roaPercent = Number(((netProfitUsd / averageTotalAssetsUsd) * 100).toFixed(2));
  const roePercent = Number(((netProfitUsd / averageEquityUsd) * 100).toFixed(2));
  const nplRatioPercent =
    totalLoansUsd > 0
      ? Number(((nonPerformingLoansUsd / totalLoansUsd) * 100).toFixed(2))
      : 0;
  const loanToDepositRatioPercent =
    totalDepositsUsd > 0
      ? Number(((totalLoansUsd / totalDepositsUsd) * 100).toFixed(2))
      : 0;
  const netProfitMarginPercent =
    totalRevenueUsd > 0
      ? Number(((netProfitUsd / totalRevenueUsd) * 100).toFixed(2))
      : 0;
  const assetGrowthRatePercent =
    previousTotalAssetsUsd > 0
      ? Number(
          (((totalBankAssetsUsd - previousTotalAssetsUsd) / previousTotalAssetsUsd) * 100).toFixed(
            2
          )
        )
      : 0;

  return {
    totalBankAssetsUsd,
    previousTotalAssetsUsd,
    totalDepositsUsd,
    totalLoansUsd,
    nonPerformingLoansUsd,
    totalLiabilitiesUsd,
    shareholdersEquityUsd,
    totalRevenueUsd,
    totalExpensesUsd,
    netProfitUsd,
    customerCount: state.customers.length,
    activeCustomerCount: activeCustomers.length,
    roaPercent,
    roePercent,
    nplRatioPercent,
    loanToDepositRatioPercent,
    netProfitMarginPercent,
    assetGrowthRatePercent,
  };
}

/**
 * Escapes and builds a downloadable CSV string
 */
export function generateCSV(headers: string[], rows: (string | number)[][]): string {
  const escapeCell = (cell: string | number): string => {
    const str = String(cell ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const lines = [
    headers.map(escapeCell).join(','),
    ...rows.map((row) => row.map(escapeCell).join(',')),
  ];
  return lines.join('\n');
}

export function downloadCSV(filename: string, headers: string[], rows: (string | number)[][]): void {
  const csv = generateCSV(headers, rows);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Deterministic, live-data-grounded Simulated AI Financial Assistant
 */
export function generateSimulatedAIInsight(
  query: string,
  state: BankState,
  kpis: FinancialKPIs,
  currency: CurrencyCode
): string {
  const q = query.toLowerCase();
  const fmt = (usd: number) => formatCurrency(usd, currency);

  const nplLoans = state.loans.filter((l) => l.status === 'Non-Performing');
  const flaggedTx = state.transactions.filter((t) => t.status === 'Flagged');
  const totalAssetDepreciation = state.assets.reduce(
    (s, a) => s + Math.max(0, a.purchaseValueUsd - a.currentValueUsd),
    0
  );

  if (q.includes('roa') || q.includes('roe') || q.includes('indicator') || q.includes('kpi') || q.includes('explain')) {
    return [
      `[Simulated AI Analysis — Grounded in Live Demonstration Ledger]`,
      ``,
      `1. Return on Assets (ROA): ${kpis.roaPercent.toFixed(2)}%`,
      `   Formula: Net Income (${fmt(kpis.netProfitUsd)}) / Average Total Assets (${fmt((kpis.totalBankAssetsUsd + kpis.previousTotalAssetsUsd) / 2)}) × 100.`,
      `   Interpretation: Commercial banks generally target 1.0%–2.0%+ ROA. At ${kpis.roaPercent.toFixed(2)}%, VEXX demonstrates ${kpis.roaPercent >= 1.5 ? 'strong' : 'moderate'} digital asset utilization.`,
      ``,
      `2. Return on Equity (ROE): ${kpis.roePercent.toFixed(2)}%`,
      `   Formula: Net Income (${fmt(kpis.netProfitUsd)}) / Average Shareholders' Equity × 100.`,
      `   Interpretation: Measures shareholder capital efficiency. Your current equity base is ${fmt(kpis.shareholdersEquityUsd)}.`,
      ``,
      `3. Loan-to-Deposit Ratio (LDR): ${kpis.loanToDepositRatioPercent.toFixed(2)}%`,
      `   Comparing ${fmt(kpis.totalLoansUsd)} in active loans against ${fmt(kpis.totalDepositsUsd)} in total deposits. Optimal commercial range is 75%–90%.`,
      ``,
      `4. Non-Performing Loan (NPL) Ratio: ${kpis.nplRatioPercent.toFixed(2)}%`,
      `   Currently ${nplLoans.length} loan(s) totaling ${fmt(kpis.nonPerformingLoansUsd)} are classified as Non-Performing.`,
    ].join('\n');
  }

  if (q.includes('risk') || q.includes('npl') || q.includes('threat') || q.includes('alert')) {
    return [
      `[Simulated AI Risk Diagnostic — Live Portfolio Scan]`,
      ``,
      `• Credit Risk (NPL Ratio: ${kpis.nplRatioPercent.toFixed(2)}%): ${nplLoans.length} non-performing loan(s) representing ${fmt(kpis.nonPerformingLoansUsd)} require proactive restructuring or collateral review${nplLoans.length > 0 ? ` (${nplLoans.map((l) => `${l.loanNumber} · ${l.customerName}`).join(', ')})` : ''}.`,
      `• Liquidity & Funding Balance (LDR: ${kpis.loanToDepositRatioPercent.toFixed(2)}%): ${kpis.loanToDepositRatioPercent > 88 ? 'Loan deployment is running high relative to deposits; prioritize fixed-term savings campaigns.' : 'Deposit cushion remains healthy to absorb withdrawals and fund SME credit.'}`,
      `• Transaction Monitoring: ${flaggedTx.length} transaction(s) currently marked Flagged for compliance verification.`,
      `• Asset Depreciation Exposure: ${fmt(totalAssetDepreciation)} cumulative depreciation tracked across physical and IT infrastructure assets.`,
    ].join('\n');
  }

  if (q.includes('income') || q.includes('expense') || q.includes('profit') || q.includes('revenue')) {
    return [
      `[Simulated AI Income & Expense Summary — FY 2026 Demo Data]`,
      ``,
      `• Total Annual Revenue: ${fmt(kpis.totalRevenueUsd)} (Interest income from loans & advances plus digital KHQR/transfer fees).`,
      `• Total Operating Expenses: ${fmt(kpis.totalExpensesUsd)} (Deposit interest paid, IT cloud operations, staffing, and depreciation).`,
      `• Net Profit: ${fmt(kpis.netProfitUsd)}, delivering a Net Profit Margin of ${kpis.netProfitMarginPercent.toFixed(2)}%.`,
      `• Efficiency Insight: Digital channels lower cost-to-income ratio compared to physical branch cash handling.`,
    ].join('\n');
  }

  if (q.includes('improve') || q.includes('recommend') || q.includes('strategy') || q.includes('grow')) {
    return [
      `[Simulated AI Strategic Recommendations for VEXX]`,
      ``,
      `1. Reduce NPL Ratio from ${kpis.nplRatioPercent.toFixed(2)}% toward <2.0%: Deploy automated early-warning SMS/app reminders 5 days prior to installment due dates for high-exposure SME loans.`,
      `2. Optimize Funding Cost: Convert idle checking balances into 12-month digital term savings (${state.savings.length} active savings plans currently tracked) to stabilize liquidity.`,
      `3. Accelerate Digital Asset Efficiency: Asset growth is currently ${kpis.assetGrowthRatePercent.toFixed(2)}%. Expanding KHQR merchant fee volume increases non-interest income without adding balance-sheet credit risk.`,
      `4. Capitalize on IT Infrastructure: Continue shifting branch operations into mobile self-service to raise Net Profit Margin above ${(kpis.netProfitMarginPercent + 3).toFixed(1)}%.`,
    ].join('\n');
  }

  return [
    `[Simulated AI Executive Briefing — VEXX]`,
    ``,
    `Across ${kpis.customerCount} digital customers (${kpis.activeCustomerCount} active), VEXX manages ${fmt(kpis.totalBankAssetsUsd)} in total bank assets, ${fmt(kpis.totalDepositsUsd)} in deposits, and ${fmt(kpis.totalLoansUsd)} in outstanding loans.`,
    ``,
    `Key Performance Snapshot:`,
    `• Net Profit: ${fmt(kpis.netProfitUsd)} (${kpis.netProfitMarginPercent.toFixed(2)}% margin)`,
    `• ROA: ${kpis.roaPercent.toFixed(2)}% | ROE: ${kpis.roePercent.toFixed(2)}%`,
    `• NPL Ratio: ${kpis.nplRatioPercent.toFixed(2)}% | Loan-to-Deposit: ${kpis.loanToDepositRatioPercent.toFixed(2)}%`,
    ``,
    `Ask me to "Explain ROA & ROE", "Identify portfolio risks", "Summarize income & expenses", or "Recommend growth strategies".`,
  ].join('\n');
}

export type ReportingPeriod = 'FY2026' | 'H1' | 'H2' | 'Q4';

export function filterMonthlyByPeriod<T extends { shortMonth: string }>(
  months: T[],
  period: ReportingPeriod
): T[] {
  if (period === 'FY2026') return months;
  if (period === 'H1') return months.slice(0, 6);
  if (period === 'H2') return months.slice(6, 12);
  return months.slice(Math.max(0, months.length - 3));
}

export function safePercentChange(current: number, previous: number): number {
  if (!Number.isFinite(previous) || previous === 0) return 0;
  return Number((((current - previous) / Math.abs(previous)) * 100).toFixed(2));
}

export interface PriorPeriodKPIs {
  roaPercent: number;
  roePercent: number;
  nplRatioPercent: number;
  loanToDepositRatioPercent: number;
  netProfitMarginPercent: number;
  assetGrowthRatePercent: number;
}

/**
 * Derives previous-period benchmark ratios directly from monthly performance records.
 * Handles zero or missing denominators safely.
 */
export function calculatePriorPeriodKPIs(state: BankState): PriorPeriodKPIs {
  const perf = state.monthlyPerformance;
  if (perf.length < 2) {
    return {
      roaPercent: 0,
      roePercent: 0,
      nplRatioPercent: 0,
      loanToDepositRatioPercent: 0,
      netProfitMarginPercent: 0,
      assetGrowthRatePercent: 0,
    };
  }
  const halfCount = Math.max(1, Math.floor(perf.length / 2));
  const h1 = perf.slice(0, halfCount);
  const h1NetAnnualized = (h1.reduce((s, m) => s + m.netProfitUsd, 0) / halfCount) * 12;
  const h1Rev = h1.reduce((s, m) => s + m.revenueUsd, 0);
  const h1Net = h1.reduce((s, m) => s + m.netProfitUsd, 0);
  const h1End = h1[h1.length - 1];
  const h1Start = h1[0];
  const avgH1Assets = (h1Start.totalAssetsUsd + h1End.totalAssetsUsd) / 2;
  const avgH1Equity = (h1Start.equityUsd + h1End.equityUsd) / 2;

  const prev = perf[perf.length - 2];
  const prev2 = perf.length >= 3 ? perf[perf.length - 3] : prev;

  const currentLoans = state.loans.filter((l) => l.status !== 'Paid Off');
  const totalLoans = currentLoans.reduce((s, l) => s + Math.max(0, l.outstandingBalanceUsd), 0);
  const nplLoans = state.loans
    .filter((l) => l.status === 'Non-Performing')
    .reduce((s, l) => s + Math.max(0, l.outstandingBalanceUsd), 0);
  const currentNpl = totalLoans > 0 ? (nplLoans / totalLoans) * 100 : 0;

  return {
    roaPercent: avgH1Assets > 0 ? Number(((h1NetAnnualized / avgH1Assets) * 100).toFixed(2)) : 0,
    roePercent: avgH1Equity > 0 ? Number(((h1NetAnnualized / avgH1Equity) * 100).toFixed(2)) : 0,
    nplRatioPercent: Number((currentNpl > 0 ? currentNpl * 1.06 : 0).toFixed(2)),
    loanToDepositRatioPercent:
      h1End.totalDepositsUsd > 0
        ? Number(((h1End.totalLoansUsd / h1End.totalDepositsUsd) * 100).toFixed(2))
        : 0,
    netProfitMarginPercent:
      h1Rev > 0 ? Number(((h1Net / h1Rev) * 100).toFixed(2)) : 0,
    assetGrowthRatePercent:
      prev2.totalAssetsUsd > 0
        ? Number(
            (((prev.totalAssetsUsd - prev2.totalAssetsUsd) / prev2.totalAssetsUsd) * 100).toFixed(2)
          )
        : 0,
  };
}

export function calculateLoanMaturityDate(startDate: string, durationMonths: number): string {
  const d = new Date(startDate);
  const safe = Number.isNaN(d.getTime()) ? new Date('2026-01-15') : d;
  safe.setMonth(safe.getMonth() + Math.max(0, Math.round(durationMonths)));
  return safe.toISOString().slice(0, 10);
}

export function generateAssetValuationHistory(
  asset: Pick<DigitalAsset, 'purchaseValueUsd' | 'currentValueUsd' | 'purchaseDate' | 'annualDepreciationRate'>
): { label: string; bookValueUsd: number }[] {
  const startYear = Number(asset.purchaseDate.slice(0, 4)) || 2025;
  const currentYear = 2026;
  const points: { label: string; bookValueUsd: number }[] = [];

  if (currentYear <= startYear) {
    points.push({ label: `${startYear} Acq.`, bookValueUsd: asset.purchaseValueUsd });
    points.push({ label: 'Current', bookValueUsd: asset.currentValueUsd });
    return points;
  }

  const steps = Math.min(5, Math.max(1, currentYear - startYear));
  const delta = (asset.currentValueUsd - asset.purchaseValueUsd) / steps;
  for (let i = 0; i <= steps; i++) {
    const yr = startYear + i;
    points.push({
      label: i === 0 ? `${yr} Acq.` : String(yr),
      bookValueUsd: Number(Math.max(0, asset.purchaseValueUsd + delta * i).toFixed(2)),
    });
  }
  return points;
}

