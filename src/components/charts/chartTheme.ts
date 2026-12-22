import { BankState, CurrencyCode } from '../../types/banking';
import { calculateFinancialKPIs, convertCurrency } from '../../utils/financialCalculations';

/**
 * Centralized VEXX Recharts Design System Tokens
 * OKX-inspired pure black & matte neutral charcoal palette with electric lime accent
 */
export const CHART_COLORS = {
  primary: '#DFFF35',     // Electric Lime
  secondary: '#B8D629',   // Soft Lime
  limeAlt: '#9EC21E',     // Muted Lime
  tertiary: '#FFFFFF',    // Crisp White
  negative: '#F6465D',    // OKX Rose Red
  warning: '#E9B949',     // Amber
  neutral: '#8E9299',     // Cool Neutral Gray
  grid: '#222222',        // Subtle neutral hairline grid
  axis: '#8E9299',        // Secondary Text
  background: '#141414',  // Matte Charcoal Card
  tooltipBg: '#1C1C1E',   // Elevated Charcoal
  muted: '#636366',       // Muted Text
  subtle: '#2A2A2C',      // Subtle Neutral Bar
} as const;

export const DONUT_PALETTE = [
  CHART_COLORS.primary,
  CHART_COLORS.tertiary,
  CHART_COLORS.neutral,
  CHART_COLORS.secondary,
  CHART_COLORS.muted,
  CHART_COLORS.subtle,
] as const;

export const CHART_AXIS_TICK = {
  fontSize: 11,
  fill: CHART_COLORS.axis,
} as const;

export const CHART_GRID_PROPS = {
  strokeDasharray: '3 3',
  stroke: CHART_COLORS.grid,
  vertical: false,
} as const;

export const CHART_TOOLTIP_STYLE = {
  backgroundColor: CHART_COLORS.tooltipBg,
  borderColor: '#303033',
  borderRadius: '14px',
  fontSize: '12px',
  color: CHART_COLORS.tertiary,
  boxShadow: '0 12px 32px rgba(0, 0, 0, 0.7)',
} as const;

export const CHART_TOOLTIP_ITEM_STYLE = {
  color: CHART_COLORS.tertiary,
  paddingTop: '2px',
  paddingBottom: '2px',
} as const;

export const CHART_TOOLTIP_LABEL_STYLE = {
  color: CHART_COLORS.axis,
  fontWeight: 600,
  marginBottom: '4px',
} as const;

export const CHART_LEGEND_STYLE = {
  fontSize: '12px',
  color: CHART_COLORS.axis,
  paddingTop: '8px',
} as const;

export const CHART_ANIMATION = {
  isAnimationActive: true,
  animationDuration: 420,
  animationEasing: 'ease-out' as const,
} as const;

export type ChartDateRange = '3M' | '6M' | '12M';

export function sliceByDateRange<T>(rows: T[], range: ChartDateRange): T[] {
  if (range === '3M') return rows.slice(-3);
  if (range === '6M') return rows.slice(-6);
  return rows;
}

export function formatChartAxisCurrency(value: number, currency: CurrencyCode): string {
  const num = Number(value) || 0;
  if (currency === 'KHR') {
    const millions = num / 1_000_000;
    return millions >= 1000
      ? `${(millions / 1000).toFixed(1)}B`
      : `${Math.round(millions)}M`;
  }
  if (Math.abs(num) >= 1_000_000) {
    return `$${(num / 1_000_000).toFixed(1)}M`;
  }
  return `$${Math.round(num / 1000)}K`;
}

export function formatChartTooltipCurrency(value: unknown, currency: CurrencyCode): string {
  const num = Number(value ?? 0);
  const formatted = new Intl.NumberFormat('en-US', {
    style: currency === 'USD' ? 'currency' : 'decimal',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(num);
  return currency === 'KHR' ? `${formatted} KHR` : formatted;
}

export interface MonthlyKpiTrendPoint {
  month: string;
  revenue: number;
  expenses: number;
  netProfit: number;
  assets: number;
  deposits: number;
  roa: number;
  roe: number;
  npl: number;
  ldr: number;
}

/**
 * Pure helper generating live currency-aware chart & KPI trend series from BankState.
 * Adapts the latest month to reflect current loans, NPLs, deposits, and assets immediately.
 */
export function buildMonthlyChartSeries(
  state: BankState,
  currency: CurrencyCode
): MonthlyKpiTrendPoint[] {
  const perf = state.monthlyPerformance;
  const liveKpis = calculateFinancialKPIs(state);
  const activeLoansTotal = state.loans
    .filter((l) => l.status !== 'Paid Off')
    .reduce((s, l) => s + Math.max(0, l.outstandingBalanceUsd), 0);

  const liveDepositsUsd =
    state.customers.reduce((s, c) => s + Math.max(0, c.balanceUsd), 0) +
    state.savings
      .filter((s) => s.status !== 'Closed')
      .reduce((s, sv) => s + Math.max(0, sv.currentBalanceUsd), 0);

  let cumulativeNetProfitUsd = 0;

  return perf.map((m, idx) => {
    const isLatest = idx === perf.length - 1;
    cumulativeNetProfitUsd += m.netProfitUsd;
    const ytdAnnualizedNetUsd = (cumulativeNetProfitUsd / (idx + 1)) * 12;

    const totalAssetsUsd = isLatest
      ? liveKpis.totalBankAssetsUsd
      : m.totalAssetsUsd;
    const totalDepositsUsd =
      isLatest && liveDepositsUsd > 0 ? liveDepositsUsd : m.totalDepositsUsd;
    const totalLoansUsd =
      isLatest && activeLoansTotal > 0 ? activeLoansTotal : m.totalLoansUsd;

    const prevAssets = idx > 0 ? perf[idx - 1].totalAssetsUsd : totalAssetsUsd;
    const prevEquity = idx > 0 ? perf[idx - 1].equityUsd : m.equityUsd;
    const avgAssets = (totalAssetsUsd + prevAssets) / 2;
    const avgEquity = (m.equityUsd + prevEquity) / 2;

    const roa = isLatest
      ? liveKpis.roaPercent
      : avgAssets > 0
        ? Number(((ytdAnnualizedNetUsd / avgAssets) * 100).toFixed(2))
        : 0;
    const roe = isLatest
      ? liveKpis.roePercent
      : avgEquity > 0
        ? Number(((ytdAnnualizedNetUsd / avgEquity) * 100).toFixed(2))
        : 0;
    const ldr = isLatest
      ? liveKpis.loanToDepositRatioPercent
      : totalDepositsUsd > 0
        ? Number(((totalLoansUsd / totalDepositsUsd) * 100).toFixed(2))
        : 0;

    // Interpolate smooth historical NPL trajectory ending at live NPL ratio
    const historicalOffset =
      perf.length > 1 ? ((perf.length - 1 - idx) / (perf.length - 1)) * 0.55 : 0;
    const npl = isLatest
      ? liveKpis.nplRatioPercent
      : Number(Math.max(0, liveKpis.nplRatioPercent + historicalOffset).toFixed(2));

    return {
      month: m.shortMonth,
      revenue: convertCurrency(m.revenueUsd, currency),
      expenses: convertCurrency(m.expensesUsd, currency),
      netProfit: convertCurrency(m.netProfitUsd, currency),
      assets: convertCurrency(totalAssetsUsd, currency),
      deposits: convertCurrency(totalDepositsUsd, currency),
      roa,
      roe,
      npl,
      ldr,
    };
  });
}
