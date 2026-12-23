import React, { useMemo } from 'react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import {
  PortfolioHistoryPoint,
  SpotPortfolioSummary,
  SpotWalletTransaction,
} from '../../types/spotWallet';
import {
  CHART_ANIMATION,
  CHART_AXIS_TICK,
  CHART_GRID_PROPS,
  CHART_LEGEND_STYLE,
  CHART_TOOLTIP_ITEM_STYLE,
  CHART_TOOLTIP_LABEL_STYLE,
  CHART_TOOLTIP_STYLE,
} from '../charts/chartTheme';

interface SpotWalletAnalyticsProps {
  summary: SpotPortfolioSummary;
  portfolioHistory: PortfolioHistoryPoint[];
  ledger: SpotWalletTransaction[];
  isSimulatedPrices: boolean;
}

const ALLOCATION_COLORS = [
  '#DFFF35',
  '#B8D629',
  '#F2F5F1',
  '#7D9A7E',
  '#4A7C59',
  '#3A5F46',
  '#252C27',
];

const fmtUsd = (val: number) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: Math.abs(val) >= 1000 ? 0 : 2,
  }).format(val);

export function SpotWalletAnalytics({
  summary,
  portfolioHistory,
  ledger,
  isSimulatedPrices,
}: SpotWalletAnalyticsProps) {
  const analytics = useMemo(() => {
    const topAssets: Array<{ name: string; value: number }> = summary.rows
      .filter((r) => r.usdValue > 0)
      .slice(0, 6)
      .map((r) => ({ name: r.code, value: Math.round(r.usdValue) }));
    const remainder = summary.rows
      .slice(6)
      .reduce((s, r) => s + r.usdValue, 0);
    if (remainder > 0) {
      topAssets.push({ name: 'Other', value: Math.round(remainder) });
    }

    const txByTypeMap = new Map<string, number>();
    for (const tx of ledger) {
      txByTypeMap.set(tx.type, (txByTypeMap.get(tx.type) ?? 0) + tx.usdNotional);
    }
    const txVolumeByType = Array.from(txByTypeMap.entries()).map(([type, vol]) => ({
      type: type === 'Internal Transfer' ? 'Transfer' : type,
      volumeUsd: Math.round(vol),
    }));

    const fiatVsCrypto = [
      { name: 'Fiat Currencies', value: Math.round(summary.fiatUsd) },
      { name: 'Cryptocurrencies', value: Math.round(summary.cryptoUsd) },
    ];

    const currencyDistribution = summary.rows
      .filter((r) => r.total > 0)
      .map((r) => ({
        asset: r.code,
        usdValue: Math.round(r.usdValue),
        sharePct: r.sharePct,
      }));

    return {
      topAssets,
      txVolumeByType,
      fiatVsCrypto,
      currencyDistribution,
    };
  }, [summary, ledger]);

  const unrealizedPos = summary.unrealizedChangeUsd >= 0;
  const realizedPos = summary.realizedPnlUsd >= 0;

  return (
    <div className="space-y-5">
      {/* Valuation Clarity Banner: Unrealized vs Realized */}
      <div className="rounded-3xl bg-[#10251B] border border-[#193829] grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#193829] overflow-hidden">
        <div className="p-5">
          <div className="text-xs text-[#A7B0A8]">
            Unrealized Valuation Change
          </div>
          <div
            className={`mt-1.5 text-xl font-mono font-bold tabular-nums ${
              unrealizedPos ? 'text-[#DFFF35]' : 'text-[#F6465D]'
            }`}
          >
            {unrealizedPos ? '+' : ''}
            {fmtUsd(summary.unrealizedChangeUsd)} ({unrealizedPos ? '+' : ''}
            {summary.unrealizedChangePct.toFixed(2)}%)
          </div>
          <div className="text-[11px] text-[#A7B0A8] mt-1">
            Indicative mark-to-market vs. cost baseline ({isSimulatedPrices ? 'DEMONSTRATION PRICES' : 'provider rates'})
          </div>
        </div>

        <div className="p-5">
          <div className="text-xs text-[#A7B0A8]">
            Realized Transaction P&amp;L
          </div>
          <div
            className={`mt-1.5 text-xl font-mono font-bold tabular-nums ${
              realizedPos ? 'text-[#DFFF35]' : 'text-[#F2F5F1]'
            }`}
          >
            {realizedPos ? '+' : ''}
            {fmtUsd(summary.realizedPnlUsd)}
          </div>
          <div className="text-[11px] text-[#A7B0A8] mt-1">
            Settled demo exchange fees &amp; completed conversions
          </div>
        </div>

        <div className="p-5">
          <div className="text-xs text-[#A7B0A8]">Fiat vs. Crypto Allocation</div>
          <div className="mt-2 flex items-center gap-3 text-sm font-mono font-semibold text-[#F2F5F1] tabular-nums">
            <span className="text-[#DFFF35]">Fiat {summary.fiatPct}%</span>
            <span className="text-[#A7B0A8]">·</span>
            <span>Crypto {summary.cryptoPct}%</span>
          </div>
          <div className="mt-2 h-2 rounded-full bg-[#080B09] overflow-hidden flex">
            <div
              className="h-full bg-[#DFFF35]"
              style={{ width: `${summary.fiatPct}%` }}
            />
            <div
              className="h-full bg-[#4A7C59]"
              style={{ width: `${summary.cryptoPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Portfolio Value Over Time */}
        <section className="xl:col-span-7 rounded-3xl bg-[#080B09] border border-[#193829] p-5">
          <div className="mb-4">
            <h3 className="text-sm font-display font-semibold text-[#F2F5F1]">
              Portfolio Value Over Time
            </h3>
            <p className="text-xs text-[#A7B0A8] mt-0.5">
              Total, Fiat, and Crypto valuation trajectory (USD eq.)
            </p>
          </div>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={portfolioHistory}
                margin={{ top: 8, right: 12, left: 0, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="spotTotalGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#DFFF35" stopOpacity={0.26} />
                    <stop offset="100%" stopColor="#DFFF35" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid {...CHART_GRID_PROPS} stroke="#193829" />
                <XAxis dataKey="label" tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} />
                <YAxis
                  tick={CHART_AXIS_TICK}
                  axisLine={false}
                  tickLine={false}
                  width={56}
                  tickFormatter={(v) => `$${Math.round(Number(v) / 1000)}k`}
                />
                <Tooltip
                  contentStyle={{ ...CHART_TOOLTIP_STYLE, backgroundColor: '#10251B', borderColor: '#193829' }}
                  itemStyle={CHART_TOOLTIP_ITEM_STYLE}
                  labelStyle={CHART_TOOLTIP_LABEL_STYLE}
                  formatter={(v) => fmtUsd(Number(v ?? 0))}
                />
                <Legend
                  wrapperStyle={CHART_LEGEND_STYLE}
                  formatter={(v) => <span className="text-[#F2F5F1]">{v}</span>}
                />
                <Area
                  type="monotone"
                  dataKey="totalUsd"
                  name="Total Portfolio"
                  stroke="#DFFF35"
                  strokeWidth={2.2}
                  fill="url(#spotTotalGrad)"
                  {...CHART_ANIMATION}
                />
                <Area
                  type="monotone"
                  dataKey="fiatUsd"
                  name="Fiat"
                  stroke="#F2F5F1"
                  strokeWidth={1.6}
                  fill="transparent"
                  {...CHART_ANIMATION}
                />
                <Area
                  type="monotone"
                  dataKey="cryptoUsd"
                  name="Crypto"
                  stroke="#B8D629"
                  strokeWidth={1.6}
                  strokeDasharray="4 3"
                  fill="transparent"
                  {...CHART_ANIMATION}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Asset Allocation Donut */}
        <section className="xl:col-span-5 rounded-3xl bg-[#080B09] border border-[#193829] p-5 flex flex-col">
          <div className="mb-4">
            <h3 className="text-sm font-display font-semibold text-[#F2F5F1]">
              Asset Allocation
            </h3>
            <p className="text-xs text-[#A7B0A8] mt-0.5">
              Share of total portfolio value (USD eq.)
            </p>
          </div>
          <div className="h-[260px] w-full flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={analytics.topAssets}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="48%"
                  innerRadius={56}
                  outerRadius={86}
                  paddingAngle={3}
                  stroke="none"
                  {...CHART_ANIMATION}
                >
                  {analytics.topAssets.map((entry, idx) => (
                    <Cell
                      key={entry.name}
                      fill={ALLOCATION_COLORS[idx % ALLOCATION_COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ ...CHART_TOOLTIP_STYLE, backgroundColor: '#10251B', borderColor: '#193829' }}
                  itemStyle={CHART_TOOLTIP_ITEM_STYLE}
                  formatter={(v) => fmtUsd(Number(v ?? 0))}
                />
                <Legend
                  wrapperStyle={CHART_LEGEND_STYLE}
                  formatter={(v) => <span className="text-[#F2F5F1]">{v}</span>}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Currency Distribution Bar Chart */}
        <section className="xl:col-span-7 rounded-3xl bg-[#080B09] border border-[#193829] p-5">
          <div className="mb-4">
            <h3 className="text-sm font-display font-semibold text-[#F2F5F1]">
              Currency &amp; Asset Distribution
            </h3>
            <p className="text-xs text-[#A7B0A8] mt-0.5">
              Estimated USD value per held wallet asset
            </p>
          </div>
          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={analytics.currencyDistribution}
                margin={{ top: 8, right: 12, left: 0, bottom: 0 }}
              >
                <CartesianGrid {...CHART_GRID_PROPS} stroke="#193829" />
                <XAxis dataKey="asset" tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} />
                <YAxis
                  tick={CHART_AXIS_TICK}
                  axisLine={false}
                  tickLine={false}
                  width={56}
                  tickFormatter={(v) => `$${Math.round(Number(v) / 1000)}k`}
                />
                <Tooltip
                  contentStyle={{ ...CHART_TOOLTIP_STYLE, backgroundColor: '#10251B', borderColor: '#193829' }}
                  itemStyle={CHART_TOOLTIP_ITEM_STYLE}
                  labelStyle={CHART_TOOLTIP_LABEL_STYLE}
                  formatter={(v) => fmtUsd(Number(v ?? 0))}
                />
                <Bar dataKey="usdValue" name="Value (USD)" fill="#DFFF35" radius={[8, 8, 0, 0]} {...CHART_ANIMATION} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Transaction Volume by Category */}
        <section className="xl:col-span-5 rounded-3xl bg-[#080B09] border border-[#193829] p-5">
          <div className="mb-4">
            <h3 className="text-sm font-display font-semibold text-[#F2F5F1]">
              Transaction Volume by Type
            </h3>
            <p className="text-xs text-[#A7B0A8] mt-0.5">
              Cumulative wallet ledger activity (USD eq.)
            </p>
          </div>
          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={analytics.txVolumeByType}
                margin={{ top: 8, right: 12, left: 0, bottom: 0 }}
              >
                <CartesianGrid {...CHART_GRID_PROPS} stroke="#193829" />
                <XAxis dataKey="type" tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} />
                <YAxis
                  tick={CHART_AXIS_TICK}
                  axisLine={false}
                  tickLine={false}
                  width={56}
                  tickFormatter={(v) => `$${Math.round(Number(v) / 1000)}k`}
                />
                <Tooltip
                  contentStyle={{ ...CHART_TOOLTIP_STYLE, backgroundColor: '#10251B', borderColor: '#193829' }}
                  itemStyle={CHART_TOOLTIP_ITEM_STYLE}
                  labelStyle={CHART_TOOLTIP_LABEL_STYLE}
                  formatter={(v) => fmtUsd(Number(v ?? 0))}
                />
                <Bar dataKey="volumeUsd" name="Volume (USD)" fill="#B8D629" radius={[8, 8, 0, 0]} {...CHART_ANIMATION} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Asset Performance Table (Indicative Demo 24h Change) */}
      <section className="rounded-3xl bg-[#080B09] border border-[#193829] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#193829] bg-[#10251B]/50 flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-display font-semibold text-[#F2F5F1]">
              Asset Performance Snapshot
            </h3>
            <p className="text-xs text-[#A7B0A8] mt-0.5">
              {isSimulatedPrices
                ? 'Indicative demonstration 24h valuation moves — not live market prices'
                : 'Provider indicative valuation snapshot'}
            </p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#193829] text-[#A7B0A8] font-semibold">
                <th className="py-3 px-4">Asset</th>
                <th className="py-3 px-4">Class</th>
                <th className="py-3 px-4 text-right">Indicative Rate (USD)</th>
                <th className="py-3 px-4 text-right">Portfolio Value</th>
                <th className="py-3 px-4 text-right">Weight</th>
                <th className="py-3 px-4 text-right">24h Move (Demo)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#193829]/70">
              {summary.rows.map((r) => (
                <tr key={r.code} className="hover:bg-[#10251B]/60">
                  <td className="py-3 px-4 font-semibold text-[#F2F5F1]">
                    {r.code} <span className="text-[#A7B0A8] font-normal">· {r.name}</span>
                  </td>
                  <td className="py-3 px-4 text-[#A7B0A8]">
                    {r.category === 'crypto' ? 'Crypto' : 'Fiat'}
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-[#F2F5F1] tabular-nums">
                    ${r.rateToUsd >= 1 ? r.rateToUsd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : r.rateToUsd.toFixed(6)}
                  </td>
                  <td className="py-3 px-4 text-right font-mono font-semibold text-[#F2F5F1] tabular-nums">
                    {fmtUsd(r.usdValue)}
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-[#A7B0A8] tabular-nums">
                    {r.sharePct.toFixed(1)}%
                  </td>
                  <td
                    className={`py-3 px-4 text-right font-mono font-semibold tabular-nums ${
                      r.changePct24h > 0
                        ? 'text-[#DFFF35]'
                        : r.changePct24h < 0
                          ? 'text-[#F6465D]'
                          : 'text-[#A7B0A8]'
                    }`}
                  >
                    {r.changePct24h > 0 ? '+' : ''}
                    {r.changePct24h.toFixed(2)}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
