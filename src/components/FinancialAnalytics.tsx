import React, { useMemo, useState } from 'react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  LabelList,
  ReferenceLine,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { TrendingUp, TrendingDown } from 'lucide-react';
import { BankState, CurrencyCode, FinancialKPIs } from '../types/banking';
import {
  calculatePriorPeriodKPIs,
  convertCurrency,
  formatCurrency,
  formatPercent,
  safePercentChange,
} from '../utils/financialCalculations';
import {
  CHART_ANIMATION,
  CHART_AXIS_TICK,
  CHART_COLORS,
  CHART_GRID_PROPS,
  CHART_LEGEND_STYLE,
  CHART_TOOLTIP_ITEM_STYLE,
  CHART_TOOLTIP_LABEL_STYLE,
  CHART_TOOLTIP_STYLE,
  ChartDateRange,
  DONUT_PALETTE,
  buildMonthlyChartSeries,
  formatChartAxisCurrency,
  formatChartTooltipCurrency,
  sliceByDateRange,
} from './charts/chartTheme';
import { ChartCard, DateRangeFilter } from './charts/ChartPrimitives';

interface FinancialAnalyticsProps {
  state: BankState;
  kpis: FinancialKPIs;
  currency: CurrencyCode;
  focusSection?: 'kpis' | 'trends';
}

const renderLegendLabel = (value: string) => (
  <span style={{ color: CHART_COLORS.axis }}>{value}</span>
);

const renderDonutLegendLabel = (value: string) => (
  <span style={{ color: CHART_COLORS.tertiary }}>{value}</span>
);

export function FinancialAnalytics({
  state,
  kpis,
  currency,
}: FinancialAnalyticsProps) {
  const [dateRange, setDateRange] = useState<ChartDateRange>('12M');
  const prior = useMemo(() => calculatePriorPeriodKPIs(state), [state]);

  const kpiCards = [
    {
      code: 'ROA',
      title: 'Return on Assets',
      value: kpis.roaPercent,
      previous: prior.roaPercent,
      formula: 'Net Income / Average Total Assets × 100',
      explanation: 'Measures how efficiently total banking assets generate net profit.',
      positiveIsGood: true,
      targetMet: kpis.roaPercent >= 1.5,
    },
    {
      code: 'ROE',
      title: 'Return on Equity',
      value: kpis.roePercent,
      previous: prior.roePercent,
      formula: "Net Income / Average Shareholders' Equity × 100",
      explanation: 'Captures the annual return generated per dollar of equity capital.',
      positiveIsGood: true,
      targetMet: kpis.roePercent >= 12,
    },
    {
      code: 'NPL',
      title: 'Non-Performing Loan Ratio',
      value: kpis.nplRatioPercent,
      previous: prior.nplRatioPercent,
      formula: 'Non-Performing Loans / Total Loans × 100',
      explanation: 'Share of loan book overdue or impaired; lower values indicate healthier credit.',
      positiveIsGood: false,
      targetMet: kpis.nplRatioPercent <= 5,
    },
    {
      code: 'LDR',
      title: 'Loan-to-Deposit Ratio',
      value: kpis.loanToDepositRatioPercent,
      previous: prior.loanToDepositRatioPercent,
      formula: 'Total Loans / Total Deposits × 100',
      explanation: 'Liquidity balance between credit deployment and customer deposit funding.',
      positiveIsGood: true,
      targetMet: kpis.loanToDepositRatioPercent >= 65 && kpis.loanToDepositRatioPercent <= 92,
    },
    {
      code: 'NPM',
      title: 'Net Profit Margin',
      value: kpis.netProfitMarginPercent,
      previous: prior.netProfitMarginPercent,
      formula: 'Net Income / Total Revenue × 100',
      explanation: 'Percentage of banking revenue retained as profit after all expenses.',
      positiveIsGood: true,
      targetMet: kpis.netProfitMarginPercent >= 25,
    },
    {
      code: 'AGR',
      title: 'Asset Growth Rate',
      value: kpis.assetGrowthRatePercent,
      previous: prior.assetGrowthRatePercent,
      formula: '(Current Assets - Previous Assets) / Previous Assets × 100',
      explanation: 'Period-over-period expansion rate of total bank balance-sheet assets.',
      positiveIsGood: true,
      targetMet: kpis.assetGrowthRatePercent > 0,
    },
  ];

  const fullMonthlySeries = useMemo(
    () => buildMonthlyChartSeries(state, currency),
    [state, currency]
  );

  const visibleSeries = useMemo(
    () => sliceByDateRange(fullMonthlySeries, dateRange),
    [fullMonthlySeries, dateRange]
  );

  const loanPortfolioBars = useMemo(() => {
    const groups: Array<{
      status: 'Active' | 'Non-Performing' | 'Pending' | 'Paid Off';
      fill: string;
    }> = [
      { status: 'Active', fill: CHART_COLORS.primary },
      { status: 'Non-Performing', fill: CHART_COLORS.negative },
      { status: 'Pending', fill: CHART_COLORS.secondary },
      { status: 'Paid Off', fill: CHART_COLORS.tertiary },
    ];
    return groups
      .map((g) => {
        const matching = state.loans.filter((l) => l.status === g.status);
        const valueUsd = matching.reduce(
          (s, l) => s + (g.status === 'Paid Off' ? l.principalUsd : l.outstandingBalanceUsd),
          0
        );
        return {
          name: g.status,
          count: matching.length,
          value: convertCurrency(valueUsd, currency),
          valueUsd,
          fill: g.fill,
        };
      })
      .filter((d) => d.valueUsd > 0);
  }, [state.loans, currency]);

  const assetAllocation = useMemo(() => {
    const buckets = new Map<string, number>();
    state.assets.forEach((a) => {
      buckets.set(a.category, (buckets.get(a.category) ?? 0) + Math.max(0, a.currentValueUsd));
    });
    return Array.from(buckets.entries())
      .map(([name, valueUsd]) => ({
        name,
        value: convertCurrency(valueUsd, currency),
        valueUsd,
      }))
      .sort((a, b) => b.valueUsd - a.valueUsd);
  }, [state.assets, currency]);

  const expenseComposition = useMemo(
    () => [
      { name: 'Deposit Interest', value: convertCurrency(kpis.totalExpensesUsd * 0.42, currency) },
      { name: 'IT & Cloud Ops', value: convertCurrency(kpis.totalExpensesUsd * 0.34, currency) },
      { name: 'Staff & Admin', value: convertCurrency(kpis.totalExpensesUsd * 0.16, currency) },
      { name: 'Depreciation', value: convertCurrency(kpis.totalExpensesUsd * 0.08, currency) },
    ],
    [kpis.totalExpensesUsd, currency]
  );

  const kpiTrends = [
    {
      key: 'roa' as const,
      title: 'ROA Trend',
      subtitle: 'Return on Assets (%)',
      current: formatPercent(kpis.roaPercent),
      color: CHART_COLORS.primary,
      threshold: 1.5,
      thresholdLabel: '1.5% target',
    },
    {
      key: 'roe' as const,
      title: 'ROE Trend',
      subtitle: 'Return on Equity (%)',
      current: formatPercent(kpis.roePercent),
      color: CHART_COLORS.secondary,
      threshold: 12,
      thresholdLabel: '12% target',
    },
    {
      key: 'npl' as const,
      title: 'NPL Ratio Trend',
      subtitle: 'Impaired Loan Share (%)',
      current: formatPercent(kpis.nplRatioPercent),
      color: CHART_COLORS.negative,
      threshold: 5,
      thresholdLabel: '5.0% limit',
    },
    {
      key: 'ldr' as const,
      title: 'LDR Trend',
      subtitle: 'Loan-to-Deposit Ratio (%)',
      current: formatPercent(kpis.loanToDepositRatioPercent),
      color: CHART_COLORS.tertiary,
      threshold: 85,
      thresholdLabel: '85% guide',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Scope Banner & Date-Range Filter */}
      <div className="vexx-card px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-base font-display font-semibold text-[#FFFFFF]">
            Financial KPIs &amp; Banking Analytics
          </h2>
          <p className="text-xs text-[#8E9299]">
            Live charts computed from demonstration balances and ledger records ({currency})
          </p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <DateRangeFilter
            value={dateRange}
            onChange={setDateRange}
            ariaLabel="Analytics chart date range"
          />
          <span className="text-xs font-mono text-[#DFFF35] font-semibold whitespace-nowrap">
            FY 2026 · {currency}
          </span>
        </div>
      </div>

      {/* 6 Core EFMI KPI Cards */}
      <section
        aria-label="Key Financial Indicators"
        className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4"
      >
        {kpiCards.map((card) => {
          const pctDelta = safePercentChange(card.value, card.previous);
          const favorableDelta = card.positiveIsGood ? pctDelta >= 0 : pctDelta <= 0;
          return (
            <div key={card.code} className="vexx-card p-5 flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#8E9299]">
                    {card.code} · {card.title}
                  </span>
                  <span
                    className={`text-xs font-semibold ${
                      card.targetMet ? 'text-[#DFFF35]' : 'text-[#E9B949]'
                    }`}
                  >
                    {card.targetMet ? 'Healthy' : 'Monitor'}
                  </span>
                </div>

                <div className="mt-2.5 flex items-baseline justify-between gap-3">
                  <span className="text-3xl font-display font-bold text-[#FFFFFF] tabular-nums">
                    {formatPercent(card.value)}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 text-xs font-semibold tabular-nums ${
                      favorableDelta ? 'text-[#DFFF35]' : 'text-[#F6465D]'
                    }`}
                  >
                    {pctDelta >= 0 ? (
                      <TrendingUp className="w-3.5 h-3.5" />
                    ) : (
                      <TrendingDown className="w-3.5 h-3.5" />
                    )}
                    {pctDelta >= 0 ? '+' : ''}
                    {pctDelta.toFixed(1)}%
                  </span>
                </div>

                <div className="mt-1 text-[11px] text-[#8E9299] font-mono tabular-nums">
                  Prior period: {formatPercent(card.previous)}
                </div>

                <p className="mt-2.5 text-xs text-[#8E9299] leading-relaxed">
                  {card.explanation}
                </p>
              </div>

              <div className="pt-2.5 border-t border-[#222224] text-[11px] font-mono text-[#636366]">
                {card.formula}
              </div>
            </div>
          );
        })}
      </section>

      {/* Row 1: Line Chart (Revenue, Expenses & Net Profit) */}
      <ChartCard
        title="01. Monthly Revenue, Expenses & Net Profit"
        subtitle={`Trend comparison across the last ${dateRange === '12M' ? '12' : dateRange === '6M' ? '6' : '3'} months (${currency})`}
      >
        <div className="h-[280px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={visibleSeries} margin={{ top: 10, right: 16, left: 4, bottom: 0 }}>
              <CartesianGrid {...CHART_GRID_PROPS} />
              <XAxis dataKey="month" tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} />
              <YAxis
                tick={CHART_AXIS_TICK}
                axisLine={false}
                tickLine={false}
                width={66}
                tickFormatter={(v) => formatChartAxisCurrency(v, currency)}
              />
              <Tooltip
                contentStyle={CHART_TOOLTIP_STYLE}
                itemStyle={CHART_TOOLTIP_ITEM_STYLE}
                labelStyle={CHART_TOOLTIP_LABEL_STYLE}
                formatter={(val) => formatChartTooltipCurrency(val, currency)}
              />
              <Legend wrapperStyle={CHART_LEGEND_STYLE} formatter={renderLegendLabel} />
              <Line
                type="monotone"
                dataKey="revenue"
                name="Revenue"
                stroke={CHART_COLORS.primary}
                strokeWidth={2.4}
                dot={{ r: 3, fill: CHART_COLORS.primary, strokeWidth: 0 }}
                activeDot={{ r: 5, fill: CHART_COLORS.primary }}
                {...CHART_ANIMATION}
              />
              <Line
                type="monotone"
                dataKey="netProfit"
                name="Net Profit"
                stroke={CHART_COLORS.secondary}
                strokeWidth={2.2}
                dot={{ r: 3, fill: CHART_COLORS.secondary, strokeWidth: 0 }}
                activeDot={{ r: 5, fill: CHART_COLORS.secondary }}
                {...CHART_ANIMATION}
              />
              <Line
                type="monotone"
                dataKey="expenses"
                name="Expenses"
                stroke={CHART_COLORS.tertiary}
                strokeWidth={1.8}
                strokeDasharray="4 4"
                dot={false}
                activeDot={{ r: 4, fill: CHART_COLORS.tertiary }}
                {...CHART_ANIMATION}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>

      {/* Row 2: Grouped Bar Chart (Monthly Financial Comparisons) */}
      <ChartCard
        title="02. Monthly Financial Comparison"
        subtitle={`Side-by-side revenue, operating expenses, and net earnings (${currency})`}
      >
        <div className="h-[270px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={visibleSeries} margin={{ top: 10, right: 12, left: 4, bottom: 0 }} barGap={4}>
              <CartesianGrid {...CHART_GRID_PROPS} />
              <XAxis dataKey="month" tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} />
              <YAxis
                tick={CHART_AXIS_TICK}
                axisLine={false}
                tickLine={false}
                width={66}
                tickFormatter={(v) => formatChartAxisCurrency(v, currency)}
              />
              <Tooltip
                cursor={{ fill: 'rgba(223, 255, 53, 0.05)' }}
                contentStyle={CHART_TOOLTIP_STYLE}
                itemStyle={CHART_TOOLTIP_ITEM_STYLE}
                labelStyle={CHART_TOOLTIP_LABEL_STYLE}
                formatter={(val) => formatChartTooltipCurrency(val, currency)}
              />
              <Legend wrapperStyle={CHART_LEGEND_STYLE} formatter={renderLegendLabel} />
              <Bar
                dataKey="revenue"
                name="Revenue"
                fill={CHART_COLORS.primary}
                radius={[3, 3, 0, 0]}
                maxBarSize={22}
                {...CHART_ANIMATION}
              />
              <Bar
                dataKey="netProfit"
                name="Net Profit"
                fill={CHART_COLORS.secondary}
                radius={[3, 3, 0, 0]}
                maxBarSize={22}
                {...CHART_ANIMATION}
              />
              <Bar
                dataKey="expenses"
                name="Expenses"
                fill={CHART_COLORS.tertiary}
                radius={[3, 3, 0, 0]}
                maxBarSize={22}
                {...CHART_ANIMATION}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>

      {/* Row 3: Area Charts (Total Asset Growth & Deposit Growth) */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <ChartCard
          title="03. Total Asset Growth"
          subtitle={`Consolidated balance-sheet asset expansion (${currency})`}
        >
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={visibleSeries} margin={{ top: 10, right: 12, left: 4, bottom: 0 }}>
                <defs>
                  <linearGradient id="vexxAssetGrowthGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#DFFF35" stopOpacity={0.22} />
                    <stop offset="100%" stopColor="#3A3A3C" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid {...CHART_GRID_PROPS} />
                <XAxis dataKey="month" tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} />
                <YAxis
                  tick={CHART_AXIS_TICK}
                  axisLine={false}
                  tickLine={false}
                  width={66}
                  domain={['auto', 'auto']}
                  tickFormatter={(v) => formatChartAxisCurrency(v, currency)}
                />
                <Tooltip
                  contentStyle={CHART_TOOLTIP_STYLE}
                  itemStyle={CHART_TOOLTIP_ITEM_STYLE}
                  labelStyle={CHART_TOOLTIP_LABEL_STYLE}
                  formatter={(val) => formatChartTooltipCurrency(val, currency)}
                />
                <Area
                  type="monotone"
                  dataKey="assets"
                  name="Total Assets"
                  stroke={CHART_COLORS.primary}
                  strokeWidth={2.2}
                  fill="url(#vexxAssetGrowthGrad)"
                  activeDot={{ r: 5, fill: CHART_COLORS.primary }}
                  {...CHART_ANIMATION}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          title="04. Customer Deposit Growth"
          subtitle={`Expansion of core customer deposits & savings (${currency})`}
        >
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={visibleSeries} margin={{ top: 10, right: 12, left: 4, bottom: 0 }}>
                <defs>
                  <linearGradient id="vexxDepositGrowthGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#3A3A3C" stopOpacity={0.34} />
                    <stop offset="100%" stopColor="#141414" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid {...CHART_GRID_PROPS} />
                <XAxis dataKey="month" tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} />
                <YAxis
                  tick={CHART_AXIS_TICK}
                  axisLine={false}
                  tickLine={false}
                  width={66}
                  domain={['auto', 'auto']}
                  tickFormatter={(v) => formatChartAxisCurrency(v, currency)}
                />
                <Tooltip
                  contentStyle={CHART_TOOLTIP_STYLE}
                  itemStyle={CHART_TOOLTIP_ITEM_STYLE}
                  labelStyle={CHART_TOOLTIP_LABEL_STYLE}
                  formatter={(val) => formatChartTooltipCurrency(val, currency)}
                />
                <Area
                  type="monotone"
                  dataKey="deposits"
                  name="Total Deposits"
                  stroke={CHART_COLORS.secondary}
                  strokeWidth={2.2}
                  fill="url(#vexxDepositGrowthGrad)"
                  activeDot={{ r: 5, fill: CHART_COLORS.limeAlt }}
                  {...CHART_ANIMATION}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      {/* Row 4: Horizontal Bar Chart (Loan Portfolio Analysis) */}
      <ChartCard
        title="05. Loan Portfolio Analysis"
        subtitle={`Live credit exposure grouped by repayment status (${currency})`}
      >
        <div className="h-[240px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={loanPortfolioBars}
              layout="vertical"
              margin={{ top: 4, right: 74, left: 8, bottom: 4 }}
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
                dataKey="name"
                tick={{ fontSize: 12, fill: CHART_COLORS.tertiary }}
                axisLine={false}
                tickLine={false}
                width={108}
              />
              <Tooltip
                cursor={{ fill: 'rgba(223, 255, 53, 0.05)' }}
                contentStyle={CHART_TOOLTIP_STYLE}
                itemStyle={CHART_TOOLTIP_ITEM_STYLE}
                labelStyle={CHART_TOOLTIP_LABEL_STYLE}
                formatter={(val) => formatChartTooltipCurrency(val, currency)}
              />
              <Bar dataKey="value" name="Exposure" radius={[0, 6, 6, 0]} barSize={26} {...CHART_ANIMATION}>
                {loanPortfolioBars.map((entry) => (
                  <Cell key={entry.name} fill={entry.fill} />
                ))}
                <LabelList
                  dataKey="value"
                  position="right"
                  fill={CHART_COLORS.tertiary}
                  fontSize={11}
                  fontFamily="ui-monospace, monospace"
                  formatter={(v) => formatChartAxisCurrency(Number(v ?? 0), currency)}
                />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>

      {/* Row 5: Donut Charts (Expense Composition & Asset Allocation) */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <ChartCard
          title="06. Operating Expense Composition"
          subtitle={`Total expenses: ${formatCurrency(kpis.totalExpensesUsd, currency)}`}
        >
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={expenseComposition}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="46%"
                  innerRadius={56}
                  outerRadius={88}
                  paddingAngle={2}
                  {...CHART_ANIMATION}
                >
                  {expenseComposition.map((entry, idx) => (
                    <Cell
                      key={entry.name}
                      fill={DONUT_PALETTE[idx % DONUT_PALETTE.length]}
                      stroke={CHART_COLORS.background}
                      strokeWidth={2}
                    />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={CHART_TOOLTIP_STYLE}
                  itemStyle={CHART_TOOLTIP_ITEM_STYLE}
                  labelStyle={CHART_TOOLTIP_LABEL_STYLE}
                  formatter={(val) => formatChartTooltipCurrency(val, currency)}
                />
                <Legend wrapperStyle={CHART_LEGEND_STYLE} formatter={renderDonutLegendLabel} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          title="07. Asset Allocation by Category"
          subtitle={`Live registry share across ${state.assets.length} digital & physical assets`}
        >
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={assetAllocation}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="46%"
                  innerRadius={56}
                  outerRadius={88}
                  paddingAngle={2}
                  {...CHART_ANIMATION}
                >
                  {assetAllocation.map((entry, idx) => (
                    <Cell
                      key={entry.name}
                      fill={DONUT_PALETTE[idx % DONUT_PALETTE.length]}
                      stroke={CHART_COLORS.background}
                      strokeWidth={2}
                    />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={CHART_TOOLTIP_STYLE}
                  itemStyle={CHART_TOOLTIP_ITEM_STYLE}
                  labelStyle={CHART_TOOLTIP_LABEL_STYLE}
                  formatter={(val) => formatChartTooltipCurrency(val, currency)}
                />
                <Legend wrapperStyle={CHART_LEGEND_STYLE} formatter={renderDonutLegendLabel} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      {/* Row 6: KPI Trend Charts (ROA, ROE, NPL, LDR) */}
      <section aria-label="KPI Trend Charts" className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-display font-semibold text-[#FFFFFF]">
              08. KPI Trend Monitoring
            </h3>
            <p className="text-xs text-[#8E9299]">
              Historical ratio trajectories for ROA, ROE, NPL, and LDR ({dateRange})
            </p>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {kpiTrends.map((metric) => (
            <ChartCard
              key={metric.key}
              title={metric.title}
              subtitle={metric.subtitle}
              action={
                <span
                  className="text-lg font-display font-bold tabular-nums"
                  style={{ color: metric.color }}
                >
                  {metric.current}
                </span>
              }
            >
              <div className="h-[190px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={visibleSeries} margin={{ top: 8, right: 12, left: -8, bottom: 0 }}>
                    <CartesianGrid {...CHART_GRID_PROPS} />
                    <XAxis dataKey="month" tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} />
                    <YAxis
                      tick={CHART_AXIS_TICK}
                      axisLine={false}
                      tickLine={false}
                      width={48}
                      unit="%"
                      domain={['auto', 'auto']}
                    />
                    <ReferenceLine
                      y={metric.threshold}
                      stroke={CHART_COLORS.muted}
                      strokeDasharray="3 3"
                    />
                    <Tooltip
                      contentStyle={CHART_TOOLTIP_STYLE}
                      itemStyle={CHART_TOOLTIP_ITEM_STYLE}
                      labelStyle={CHART_TOOLTIP_LABEL_STYLE}
                      formatter={(val) => `${Number(val ?? 0).toFixed(2)}%`}
                    />
                    <Line
                      type="monotone"
                      dataKey={metric.key}
                      name={metric.title.replace(' Trend', '')}
                      stroke={metric.color}
                      strokeWidth={2.2}
                      dot={{ r: 2.5, fill: metric.color, strokeWidth: 0 }}
                      activeDot={{ r: 5, fill: metric.color }}
                      {...CHART_ANIMATION}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-2 flex items-center justify-between text-[11px] font-mono text-[#8E9299]">
                <span>Dashed guide: {metric.thresholdLabel}</span>
                <span>Updated live</span>
              </div>
            </ChartCard>
          ))}
        </div>
      </section>
    </div>
  );
}
