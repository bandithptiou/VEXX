import React, { useEffect, useState } from 'react';
import {
  AreaChart,
  Area,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import {
  ArrowDown,
  ArrowUp,
  ArrowLeftRight,
  PiggyBank,
  Eye,
  EyeOff,
  ChevronRight,
  Wallet,
  Landmark,
  TrendingUp,
  BarChart3,
  ArrowDownLeft,
  ArrowUpRight,
  UserPlus,
  Server,
  Scale,
  Users,
} from 'lucide-react';
import {
  BankState,
  CurrencyCode,
  FinancialKPIs,
  ModuleId,
} from '../types/banking';
import {
  formatCurrency,
  formatPercent,
} from '../utils/financialCalculations';
import {
  buildMonthlyChartSeries,
  CHART_ANIMATION,
  CHART_AXIS_TICK,
  CHART_COLORS,
  CHART_GRID_PROPS,
  CHART_LEGEND_STYLE,
  CHART_TOOLTIP_ITEM_STYLE,
  CHART_TOOLTIP_LABEL_STYLE,
  CHART_TOOLTIP_STYLE,
  ChartDateRange,
  formatChartAxisCurrency,
  formatChartTooltipCurrency,
  sliceByDateRange,
} from './charts/chartTheme';
import { DateRangeFilter } from './charts/ChartPrimitives';
import { CurrencyHoldingsPanel } from './CurrencyHoldingsPanel';
import { formatAssetAmount } from '../services/exchangeService';
import { ExchangeWalletBalances } from '../types/exchange';

interface ExecutiveDashboardProps {
  state: BankState;
  kpis: FinancialKPIs;
  currency: CurrencyCode;
  walletBalances?: ExchangeWalletBalances;
  onNavigate: (module: ModuleId, subView?: string, navId?: string) => void;
  onQuickAction: (
    action: 'add-customer' | 'deposit' | 'withdraw' | 'transfer' | 'create-loan' | 'add-asset'
  ) => void;
}

export function ExecutiveDashboard({
  state,
  kpis,
  currency,
  walletBalances,
  onNavigate,
  onQuickAction,
}: ExecutiveDashboardProps) {
  const [range, setRange] = useState<ChartDateRange>('6M');
  const [hideBalance, setHideBalance] = useState(false);
  const [showSparkline, setShowSparkline] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 640 : true
  );

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 640px)');
    const onChange = (e: MediaQueryListEvent) => setShowSparkline(e.matches);
    setShowSparkline(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const fullChartData = buildMonthlyChartSeries(state, currency);
  const chartData = sliceByDateRange(fullChartData, range);
  // Keep dashboard activity calm and uncluttered: show only the 3 latest transactions
  const recentTransactions = state.transactions.slice(0, 3);

  const assetGrowthPositive = kpis.assetGrowthRatePercent >= 0;
  const growthDeltaUsd = kpis.totalBankAssetsUsd - kpis.previousTotalAssetsUsd;
  const mask = (formatted: string) => (hideBalance ? '•••••••' : formatted);

  const primaryCircleActions = [
    {
      id: 'deposit',
      label: 'Deposit',
      icon: ArrowDown,
      onClick: () => onQuickAction('deposit'),
    },
    {
      id: 'withdraw',
      label: 'Withdraw',
      icon: ArrowUp,
      onClick: () => onQuickAction('withdraw'),
    },
    {
      id: 'transfer',
      label: 'Transfer',
      icon: ArrowLeftRight,
      onClick: () => onQuickAction('transfer'),
    },
    {
      id: 'savings',
      label: 'Savings',
      icon: PiggyBank,
      onClick: () => onNavigate('savings', undefined, 'savings'),
    },
  ];

  const portfolioCards = [
    {
      label: 'Deposits',
      value: mask(formatCurrency(kpis.totalDepositsUsd, currency, { compact: true })),
      fullValue: mask(formatCurrency(kpis.totalDepositsUsd, currency)),
      meta: `${kpis.activeCustomerCount} active`,
      icon: Wallet,
      onClick: () => onNavigate('customers', 'accounts', 'accounts'),
    },
    {
      label: 'Loans',
      value: mask(formatCurrency(kpis.totalLoansUsd, currency, { compact: true })),
      fullValue: mask(formatCurrency(kpis.totalLoansUsd, currency)),
      meta: `LDR ${formatPercent(kpis.loanToDepositRatioPercent)}`,
      icon: Landmark,
      onClick: () => onNavigate('loans', undefined, 'loans'),
    },
    {
      label: 'Liabilities',
      value: mask(formatCurrency(kpis.totalLiabilitiesUsd, currency, { compact: true })),
      fullValue: mask(formatCurrency(kpis.totalLiabilitiesUsd, currency)),
      meta: 'Obligations',
      icon: Scale,
      onClick: () => onNavigate('reports', undefined, 'reports'),
    },
    {
      label: 'Net Profit',
      value: mask(formatCurrency(kpis.netProfitUsd, currency, { compact: true })),
      fullValue: mask(formatCurrency(kpis.netProfitUsd, currency)),
      meta: `${formatPercent(kpis.netProfitMarginPercent)} margin`,
      icon: TrendingUp,
      onClick: () => onNavigate('analytics', 'kpis', 'kpis'),
    },
  ];

  const operatingMetrics = [
    {
      label: 'Revenue',
      value: mask(formatCurrency(kpis.totalRevenueUsd, currency, { compact: true })),
      fullValue: mask(formatCurrency(kpis.totalRevenueUsd, currency)),
      sub: 'FY 2026 total income',
      icon: BarChart3,
      onClick: () => onNavigate('analytics', 'kpis', 'kpis'),
    },
    {
      label: 'Expenses',
      value: mask(formatCurrency(kpis.totalExpensesUsd, currency, { compact: true })),
      fullValue: mask(formatCurrency(kpis.totalExpensesUsd, currency)),
      sub: 'Operating & interest costs',
      icon: ArrowUpRight,
      onClick: () => onNavigate('reports', undefined, 'reports'),
    },
    {
      label: 'Customers',
      value: String(kpis.customerCount),
      fullValue: `${kpis.customerCount} total customers`,
      sub: `${kpis.activeCustomerCount} active digital accounts`,
      icon: Users,
      onClick: () => onNavigate('customers', 'directory', 'customers'),
    },
  ];

  return (
    <div className="space-y-7 pt-2">
      {/* OKX-Style Balance Hero directly on pure black canvas */}
      <section aria-label="Total Bank Assets Overview" className="space-y-6">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-sm text-[#8E9299] font-medium">
                Total bank assets
              </span>
              <button
                type="button"
                onClick={() => setHideBalance((prev) => !prev)}
                aria-label={hideBalance ? 'Show balances' : 'Hide balances'}
                className="text-[#8E9299] hover:text-[#FFFFFF] transition-colors p-0.5 rounded-full"
              >
                {hideBalance ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>

            <div className="mt-2 flex items-baseline gap-2.5 flex-wrap">
              <span className="text-[38px] sm:text-[46px] font-display font-bold tracking-tight text-[#FFFFFF] tabular-nums leading-none">
                {mask(formatCurrency(kpis.totalBankAssetsUsd, currency))}
              </span>
              <span className="text-sm font-semibold text-[#8E9299] tracking-wide">
                {currency}
              </span>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('analytics', 'kpis', 'kpis')}
              className="mt-3 inline-flex items-center gap-1.5 text-sm group"
            >
              <span className="text-[#8E9299]">Growth</span>
              <span
                className={`font-semibold tabular-nums ${
                  assetGrowthPositive ? 'text-[#DFFF35]' : 'text-[#F6465D]'
                }`}
              >
                {hideBalance
                  ? '••••'
                  : `${assetGrowthPositive ? '+' : ''}${formatCurrency(
                      growthDeltaUsd,
                      currency,
                      { compact: true }
                    )} (${assetGrowthPositive ? '+' : ''}${formatPercent(
                      kpis.assetGrowthRatePercent
                    )})`}
              </span>
              <ChevronRight className="w-4 h-4 text-[#636366] group-hover:text-[#FFFFFF] transition-colors" />
            </button>
          </div>

          {/* Right-aligned OKX dotted-grid mini sparkline */}
          {showSparkline && (
            <div
              aria-hidden="true"
              className={`w-[160px] md:w-[210px] h-[78px] rounded-xl overflow-hidden shrink-0 mt-3 ${
                assetGrowthPositive ? 'vexx-dot-grid' : 'vexx-dot-grid-neg'
              }`}
            >
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={fullChartData}
                  margin={{ top: 6, right: 2, left: 2, bottom: 2 }}
                >
                  <defs>
                    <linearGradient id="vexxMiniSparkGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop
                        offset="0%"
                        stopColor={assetGrowthPositive ? '#DFFF35' : '#F6465D'}
                        stopOpacity={0.2}
                      />
                      <stop
                        offset="100%"
                        stopColor={assetGrowthPositive ? '#DFFF35' : '#F6465D'}
                        stopOpacity={0}
                      />
                    </linearGradient>
                  </defs>
                  <YAxis
                    hide
                    domain={[
                      (dataMin: number) => Math.floor(dataMin * 0.975),
                      (dataMax: number) => Math.ceil(dataMax * 1.015),
                    ]}
                  />
                  <Area
                    type="monotone"
                    dataKey="assets"
                    stroke={assetGrowthPositive ? '#DFFF35' : '#F6465D'}
                    strokeWidth={2}
                    fill="url(#vexxMiniSparkGrad)"
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* 4 Iconic Circular Solid Neon Lime Actions (Matching OKX Assets screen) */}
        <div
          aria-label="Quick Banking Actions"
          className="flex items-start justify-between sm:justify-start gap-4 sm:gap-10 pt-1"
        >
          {primaryCircleActions.map((action) => {
            const Icon = action.icon;
            return (
              <button
                key={action.id}
                type="button"
                onClick={action.onClick}
                className="flex flex-col items-center gap-2.5 group focus-visible:outline-none"
              >
                <div className="w-14 h-14 sm:w-15 sm:h-15 rounded-full bg-[#DFFF35] group-hover:bg-[#C5E32B] group-active:scale-95 text-[#000000] flex items-center justify-center transition-all duration-150">
                  <Icon className="w-6 h-6 stroke-[2.2]" />
                </div>
                <span className="text-xs sm:text-[13px] font-medium text-[#FFFFFF]">
                  {action.label}
                </span>
              </button>
            );
          })}

          {/* Extra subtle desktop-only quick entry buttons */}
          <div className="hidden lg:flex items-center gap-2.5 ml-auto self-center">
            <button
              type="button"
              onClick={() => onQuickAction('add-customer')}
              className="inline-flex items-center gap-2 px-4 h-10 rounded-full bg-[#1C1C1E] hover:bg-[#262626] text-xs font-semibold text-[#FFFFFF] transition-colors border border-white/[0.06]"
            >
              <UserPlus className="w-3.5 h-3.5 text-[#8E9299]" />
              <span>Add Customer</span>
            </button>
            <button
              type="button"
              onClick={() => onQuickAction('create-loan')}
              className="inline-flex items-center gap-2 px-4 h-10 rounded-full bg-[#1C1C1E] hover:bg-[#262626] text-xs font-semibold text-[#FFFFFF] transition-colors border border-white/[0.06]"
            >
              <Landmark className="w-3.5 h-3.5 text-[#8E9299]" />
              <span>Create Loan</span>
            </button>
            <button
              type="button"
              onClick={() => onQuickAction('add-asset')}
              className="inline-flex items-center gap-2 px-4 h-10 rounded-full bg-[#1C1C1E] hover:bg-[#262626] text-xs font-semibold text-[#FFFFFF] transition-colors border border-white/[0.06]"
            >
              <Server className="w-3.5 h-3.5 text-[#8E9299]" />
              <span>Add Asset</span>
            </button>
          </div>
        </div>
      </section>

      {/* Single Calm Matte Banner Card (KPI Summary — Dark Forest Green tint) */}
      <button
        type="button"
        onClick={() => onNavigate('analytics', 'kpis', 'kpis')}
        className="w-full rounded-3xl bg-[#0D1610] hover:bg-[#122017] border border-[#1E2F23] px-5 sm:px-6 py-4 flex items-center justify-between gap-4 text-left transition-colors group"
      >
        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-2 text-sm sm:text-base font-display font-semibold text-[#FFFFFF]">
            <span>Bank Performance Ratios</span>
            <ChevronRight className="w-4 h-4 text-[#8E9299] group-hover:translate-x-0.5 transition-transform" />
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs sm:text-[13px] text-[#8E9299] tabular-nums">
            <span>
              ROA <strong className="text-[#FFFFFF] font-semibold ml-1">{formatPercent(kpis.roaPercent)}</strong>
            </span>
            <span>
              ROE <strong className="text-[#FFFFFF] font-semibold ml-1">{formatPercent(kpis.roePercent)}</strong>
            </span>
            <span>
              NPL <strong className="text-[#F6465D] font-semibold ml-1">{formatPercent(kpis.nplRatioPercent)}</strong>
            </span>
            <span>
              LDR <strong className="text-[#FFFFFF] font-semibold ml-1">{formatPercent(kpis.loanToDepositRatioPercent)}</strong>
            </span>
          </div>
        </div>
        <div className="hidden sm:flex items-center justify-center w-11 h-11 rounded-2xl bg-[#14251A] border border-[#1E3325] text-[#DFFF35] shrink-0">
          <BarChart3 className="w-5 h-5" />
        </div>
      </button>

      {/* Portfolio Row */}
      <section aria-label="Portfolio Breakdown" className="space-y-3.5">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-display font-semibold text-[#FFFFFF]">
            Portfolio
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('reports', undefined, 'reports')}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#8E9299] hover:text-[#FFFFFF] transition-colors"
          >
            <span>Reports</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {portfolioCards.map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.label}
                type="button"
                onClick={card.onClick}
                className="rounded-3xl bg-[#141414] hover:bg-[#1C1C1E] border border-[#242424] p-4 sm:p-5 text-left transition-colors flex flex-col justify-between gap-4 min-h-[124px]"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="w-8 h-8 rounded-full bg-[#1F1F21] text-[#8E9299] flex items-center justify-center">
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className="text-[11px] font-medium text-[#636366] truncate">
                    {card.meta}
                  </span>
                </div>
                <div>
                  <div className="text-xs sm:text-[13px] text-[#8E9299] font-medium">
                    {card.label}
                  </div>
                  <div
                    title={card.fullValue}
                    className="mt-1 text-xl sm:text-[22px] font-display font-bold text-[#FFFFFF] tabular-nums tracking-tight truncate"
                  >
                    {card.value}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Clean 3-column summary strip for Revenue, Expenses & Customers */}
        <div className="rounded-3xl bg-[#0D1610] border border-[#1E2F23] grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#1E2F23] overflow-hidden">
          {operatingMetrics.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.label}
                type="button"
                onClick={item.onClick}
                className="flex items-center justify-between gap-3 px-5 py-4 hover:bg-[#122017] text-left transition-colors"
              >
                <div className="min-w-0">
                  <div className="text-xs text-[#8E9299] font-medium">{item.label}</div>
                  <div
                    title={item.fullValue}
                    className="mt-1 text-lg font-display font-bold text-[#FFFFFF] tabular-nums truncate"
                  >
                    {item.value}
                  </div>
                  <div className="text-[11px] text-[#636366] mt-0.5 truncate">{item.sub}</div>
                </div>
                <div className="w-9 h-9 rounded-full bg-[#14251A] text-[#DFFF35] flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4" />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Currencies Held in App Bank Account */}
      {walletBalances && (
        <CurrencyHoldingsPanel
          wallet={walletBalances}
          compact
          title="My Currency Holdings"
          onSelectCurrency={() => onNavigate('spot-wallet', undefined, 'spot-wallet')}
          onOpenExchange={() => onNavigate('exchange', undefined, 'exchange')}
        />
      )}

      {/* Financial Performance Chart + Minimal Recent Activity (Only 3 rows) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <section className="xl:col-span-7 rounded-3xl bg-[#141414] border border-[#242424] p-5 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
            <div>
              <h2 className="text-base font-display font-semibold text-[#FFFFFF]">
                Performance
              </h2>
              <p className="text-xs text-[#8E9299] mt-0.5">
                Revenue, net profit &amp; expenses ({currency})
              </p>
            </div>
            <DateRangeFilter
              value={range}
              onChange={setRange}
              ariaLabel="Financial performance date range"
            />
          </div>

          <div className="h-[270px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 8, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid {...CHART_GRID_PROPS} />
                <XAxis
                  dataKey="month"
                  tick={CHART_AXIS_TICK}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={CHART_AXIS_TICK}
                  axisLine={false}
                  tickLine={false}
                  width={62}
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
                <Line
                  type="monotone"
                  dataKey="revenue"
                  name="Revenue"
                  stroke={CHART_COLORS.primary}
                  strokeWidth={2.4}
                  dot={false}
                  activeDot={{ r: 5, fill: CHART_COLORS.primary, stroke: CHART_COLORS.background, strokeWidth: 2 }}
                  {...CHART_ANIMATION}
                />
                <Line
                  type="monotone"
                  dataKey="netProfit"
                  name="Net Profit"
                  stroke={CHART_COLORS.tertiary}
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 4, fill: CHART_COLORS.tertiary, stroke: CHART_COLORS.background, strokeWidth: 2 }}
                  {...CHART_ANIMATION}
                />
                <Line
                  type="monotone"
                  dataKey="expenses"
                  name="Expenses"
                  stroke={CHART_COLORS.neutral}
                  strokeWidth={1.6}
                  strokeDasharray="4 3"
                  dot={false}
                  activeDot={{ r: 4, fill: CHART_COLORS.neutral, stroke: CHART_COLORS.background, strokeWidth: 2 }}
                  {...CHART_ANIMATION}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Minimal Recent Activity — ONLY 3 clean rows + View All pill button */}
        <section className="xl:col-span-5 rounded-3xl bg-[#141414] border border-[#242424] p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-display font-semibold text-[#FFFFFF]">
                Recent Activity
              </h2>
              <span className="text-xs text-[#636366]">
                Latest {recentTransactions.length}
              </span>
            </div>

            <div className="space-y-1">
              {recentTransactions.map((tx) => {
                const isDeposit = tx.type === 'Deposit';
                const isWithdrawal = tx.type === 'Withdrawal';
                return (
                  <button
                    key={tx.id}
                    type="button"
                    onClick={() => onNavigate('transactions', 'ledger', 'transactions')}
                    className="w-full px-3 py-3.5 rounded-2xl flex items-center justify-between gap-3 hover:bg-[#1C1C1E] text-left transition-colors"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div
                        className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                          isDeposit
                            ? 'bg-[#DFFF35]/12 text-[#DFFF35]'
                            : isWithdrawal
                              ? 'bg-[#F6465D]/12 text-[#F6465D]'
                              : 'bg-[#242424] text-[#FFFFFF]'
                        }`}
                      >
                        {isDeposit ? (
                          <ArrowDownLeft className="w-[18px] h-[18px]" />
                        ) : isWithdrawal ? (
                          <ArrowUpRight className="w-[18px] h-[18px]" />
                        ) : (
                          <ArrowLeftRight className="w-[18px] h-[18px]" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[#FFFFFF] truncate">
                          {tx.customerName}
                        </div>
                        <div className="text-xs text-[#8E9299] truncate mt-0.5">
                          {tx.type} · {tx.date}
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div
                        className={`text-sm font-mono font-semibold tabular-nums ${
                          isDeposit
                            ? 'text-[#DFFF35]'
                            : isWithdrawal
                              ? 'text-[#F6465D]'
                              : 'text-[#FFFFFF]'
                        }`}
                      >
                        {hideBalance
                          ? '••••'
                          : `${isDeposit ? '+' : isWithdrawal ? '−' : ''}${
                              tx.currencyCode &&
                              tx.originalAmount !== undefined &&
                              tx.currencyCode !== 'USD'
                                ? formatAssetAmount(tx.originalAmount, tx.currencyCode, {
                                    includeCode: true,
                                  })
                                : formatCurrency(tx.amountUsd, currency)
                            }`}
                      </div>
                      <div className="text-[11px] text-[#636366] mt-0.5">
                        {tx.status}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('transactions', 'ledger', 'transactions')}
            className="mt-5 w-full h-11 rounded-full bg-[#242424] hover:bg-[#2E2E30] text-xs font-semibold text-[#FFFFFF] transition-colors flex items-center justify-center"
          >
            View all transactions
          </button>
        </section>
      </div>
    </div>
  );
}
