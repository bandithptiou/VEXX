import React, { useMemo } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { ExchangeTransaction } from '../../types/exchange';
import {
  CHART_ANIMATION,
  CHART_AXIS_TICK,
  CHART_GRID_PROPS,
  CHART_LEGEND_STYLE,
  CHART_TOOLTIP_ITEM_STYLE,
  CHART_TOOLTIP_LABEL_STYLE,
  CHART_TOOLTIP_STYLE,
} from '../charts/chartTheme';

interface ExchangeAnalyticsProps {
  history: ExchangeTransaction[];
}

const fmtUsd = (val: number) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: val >= 1000 ? 0 : 2,
  }).format(val);

const MONTH_NAMES = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

export function ExchangeAnalytics({ history }: ExchangeAnalyticsProps) {
  const analytics = useMemo(() => {
    const totalVolumeUsd = history.reduce((s, tx) => s + tx.usdNotional, 0);
    const totalFeesUsd = history.reduce((s, tx) => s + tx.feeValueUsd, 0);

    const byCurrencyMap = new Map<string, { currency: string; volumeUsd: number; count: number }>();
    const byMonthMap = new Map<
      string,
      { key: string; label: string; volumeUsd: number; feesUsd: number; count: number }
    >();

    let forexVolume = 0;
    let cryptoVolume = 0;
    let forexCount = 0;
    let cryptoCount = 0;

    for (const tx of history) {
      // Distribution
      if (tx.category === 'forex') {
        forexVolume += tx.usdNotional;
        forexCount += 1;
      } else {
        cryptoVolume += tx.usdNotional;
        cryptoCount += 1;
      }

      // Volume attributed to both legs of pair (from & to) for participation metrics
      const fromEntry = byCurrencyMap.get(tx.fromAsset) ?? {
        currency: tx.fromAsset,
        volumeUsd: 0,
        count: 0,
      };
      fromEntry.volumeUsd += tx.usdNotional;
      fromEntry.count += 1;
      byCurrencyMap.set(tx.fromAsset, fromEntry);

      const toEntry = byCurrencyMap.get(tx.toAsset) ?? {
        currency: tx.toAsset,
        volumeUsd: 0,
        count: 0,
      };
      toEntry.volumeUsd += tx.usdNotional;
      toEntry.count += 1;
      byCurrencyMap.set(tx.toAsset, toEntry);

      // Monthly trends
      const d = new Date(tx.timestamp);
      const y = Number.isNaN(d.getTime()) ? 2026 : d.getUTCFullYear();
      const m = Number.isNaN(d.getTime()) ? 11 : d.getUTCMonth();
      const key = `${y}-${String(m + 1).padStart(2, '0')}`;
      const label = `${MONTH_NAMES[m]} ${String(y).slice(-2)}`;
      const existing = byMonthMap.get(key) ?? {
        key,
        label,
        volumeUsd: 0,
        feesUsd: 0,
        count: 0,
      };
      existing.volumeUsd = Number((existing.volumeUsd + tx.usdNotional).toFixed(2));
      existing.feesUsd = Number((existing.feesUsd + tx.feeValueUsd).toFixed(2));
      existing.count += 1;
      byMonthMap.set(key, existing);
    }

    const volumeByCurrency = Array.from(byCurrencyMap.values())
      .map((item) => ({
        ...item,
        volumeUsd: Number(item.volumeUsd.toFixed(0)),
      }))
      .sort((a, b) => b.volumeUsd - a.volumeUsd);

    const distribution = [
      { name: 'Forex', value: Number(forexVolume.toFixed(0)), count: forexCount },
      { name: 'Crypto', value: Number(cryptoVolume.toFixed(0)), count: cryptoCount },
    ].filter((d) => d.value > 0);

    const monthlySeries = Array.from(byMonthMap.values()).sort((a, b) =>
      a.key.localeCompare(b.key)
    );

    const maxCurrencyVol = volumeByCurrency[0]?.volumeUsd || 1;

    return {
      totalVolumeUsd,
      totalFeesUsd,
      txCount: history.length,
      topCurrency: volumeByCurrency[0]?.currency ?? '—',
      volumeByCurrency,
      distribution,
      monthlySeries,
      maxCurrencyVol,
    };
  }, [history]);

  if (history.length === 0) {
    return (
      <div className="rounded-3xl bg-[#080B09] border border-[#193829] p-10 text-center">
        <p className="text-sm font-display font-semibold text-[#F2F5F1]">
          No exchange analytics yet
        </p>
        <p className="text-xs text-[#A7B0A8] mt-1">
          Complete a simulated Forex or Crypto exchange to populate volume and fee charts.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Analytics KPI Strip */}
      <div className="rounded-3xl bg-[#10251B] border border-[#193829] grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#193829] overflow-hidden">
        <div className="p-5">
          <div className="text-xs text-[#A7B0A8]">Exchange Volume (USD eq.)</div>
          <div className="mt-1.5 text-xl font-display font-bold text-[#F2F5F1] tabular-nums">
            {fmtUsd(analytics.totalVolumeUsd)}
          </div>
          <div className="text-[11px] text-[#A7B0A8] mt-0.5">Cumulative demo swaps</div>
        </div>
        <div className="p-5">
          <div className="text-xs text-[#A7B0A8]">Fee Revenue (USD eq.)</div>
          <div className="mt-1.5 text-xl font-display font-bold text-[#DFFF35] tabular-nums">
            {fmtUsd(analytics.totalFeesUsd)}
          </div>
          <div className="text-[11px] text-[#A7B0A8] mt-0.5">Recorded demo fees</div>
        </div>
        <div className="p-5">
          <div className="text-xs text-[#A7B0A8]">Total Exchanges</div>
          <div className="mt-1.5 text-xl font-display font-bold text-[#F2F5F1] tabular-nums">
            {analytics.txCount}
          </div>
          <div className="text-[11px] text-[#A7B0A8] mt-0.5">Completed &amp; simulated</div>
        </div>
        <div className="p-5">
          <div className="text-xs text-[#A7B0A8]">Most Exchanged Asset</div>
          <div className="mt-1.5 text-xl font-display font-bold text-[#DFFF35] tabular-nums">
            {analytics.topCurrency}
          </div>
          <div className="text-[11px] text-[#A7B0A8] mt-0.5">By USD notional volume</div>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Exchange Volume by Currency */}
        <section className="xl:col-span-7 rounded-3xl bg-[#080B09] border border-[#193829] p-5">
          <div className="mb-4">
            <h3 className="text-sm font-display font-semibold text-[#F2F5F1]">
              Exchange Volume by Currency
            </h3>
            <p className="text-xs text-[#A7B0A8] mt-0.5">
              USD-equivalent participation volume across pairs
            </p>
          </div>
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={analytics.volumeByCurrency}
                margin={{ top: 8, right: 12, left: 0, bottom: 0 }}
              >
                <CartesianGrid {...CHART_GRID_PROPS} stroke="#193829" />
                <XAxis dataKey="currency" tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} />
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
                  formatter={(value) => fmtUsd(Number(value ?? 0))}
                />
                <Bar dataKey="volumeUsd" name="Volume (USD)" fill="#DFFF35" radius={[8, 8, 0, 0]} {...CHART_ANIMATION} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Forex vs Crypto Distribution */}
        <section className="xl:col-span-5 rounded-3xl bg-[#080B09] border border-[#193829] p-5 flex flex-col">
          <div className="mb-4">
            <h3 className="text-sm font-display font-semibold text-[#F2F5F1]">
              Forex vs. Crypto Distribution
            </h3>
            <p className="text-xs text-[#A7B0A8] mt-0.5">
              Share of total demo exchange volume
            </p>
          </div>
          <div className="h-[250px] w-full flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={analytics.distribution}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="48%"
                  innerRadius={58}
                  outerRadius={86}
                  paddingAngle={4}
                  stroke="none"
                  {...CHART_ANIMATION}
                >
                  <Cell fill="#DFFF35" />
                  <Cell fill="#B8D629" opacity={0.45} />
                </Pie>
                <Tooltip
                  contentStyle={{ ...CHART_TOOLTIP_STYLE, backgroundColor: '#10251B', borderColor: '#193829' }}
                  itemStyle={CHART_TOOLTIP_ITEM_STYLE}
                  formatter={(value) => fmtUsd(Number(value ?? 0))}
                />
                <Legend
                  wrapperStyle={CHART_LEGEND_STYLE}
                  formatter={(value) => <span className="text-[#F2F5F1]">{value}</span>}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Monthly Exchange Activity & Trends */}
        <section className="xl:col-span-7 rounded-3xl bg-[#080B09] border border-[#193829] p-5">
          <div className="mb-4">
            <h3 className="text-sm font-display font-semibold text-[#F2F5F1]">
              Monthly Exchange Activity
            </h3>
            <p className="text-xs text-[#A7B0A8] mt-0.5">
              Transaction trend volume over time (USD eq.)
            </p>
          </div>
          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={analytics.monthlySeries}
                margin={{ top: 8, right: 12, left: 0, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="vexxExVolGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#DFFF35" stopOpacity={0.28} />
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
                  formatter={(value) => fmtUsd(Number(value ?? 0))}
                />
                <Area
                  type="monotone"
                  dataKey="volumeUsd"
                  name="Volume (USD)"
                  stroke="#DFFF35"
                  strokeWidth={2.2}
                  fill="url(#vexxExVolGrad)"
                  {...CHART_ANIMATION}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Exchange Fee Revenue */}
        <section className="xl:col-span-5 rounded-3xl bg-[#080B09] border border-[#193829] p-5">
          <div className="mb-4">
            <h3 className="text-sm font-display font-semibold text-[#F2F5F1]">
              Exchange Fee Revenue
            </h3>
            <p className="text-xs text-[#A7B0A8] mt-0.5">
              Monthly fees collected in demonstration mode
            </p>
          </div>
          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={analytics.monthlySeries}
                margin={{ top: 8, right: 12, left: 0, bottom: 0 }}
              >
                <CartesianGrid {...CHART_GRID_PROPS} stroke="#193829" />
                <XAxis dataKey="label" tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} />
                <YAxis
                  tick={CHART_AXIS_TICK}
                  axisLine={false}
                  tickLine={false}
                  width={48}
                  tickFormatter={(v) => `$${Number(v)}`}
                />
                <Tooltip
                  contentStyle={{ ...CHART_TOOLTIP_STYLE, backgroundColor: '#10251B', borderColor: '#193829' }}
                  itemStyle={CHART_TOOLTIP_ITEM_STYLE}
                  labelStyle={CHART_TOOLTIP_LABEL_STYLE}
                  formatter={(value) => fmtUsd(Number(value ?? 0))}
                />
                <Bar dataKey="feesUsd" name="Fees (USD)" fill="#B8D629" radius={[8, 8, 0, 0]} {...CHART_ANIMATION} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Most Exchanged Currencies Breakdown */}
      <section className="rounded-3xl bg-[#080B09] border border-[#193829] p-5">
        <div className="mb-4">
          <h3 className="text-sm font-display font-semibold text-[#F2F5F1]">
            Most Exchanged Currencies
          </h3>
          <p className="text-xs text-[#A7B0A8] mt-0.5">
            Ranked by total USD-equivalent exchange participation
          </p>
        </div>
        <div className="space-y-3">
          {analytics.volumeByCurrency.slice(0, 6).map((item) => {
            const pct = Math.max(4, Math.round((item.volumeUsd / analytics.maxCurrencyVol) * 100));
            return (
              <div key={item.currency} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-semibold text-[#F2F5F1] w-12">
                      {item.currency}
                    </span>
                    <span className="text-[#A7B0A8] tabular-nums">
                      {item.count} {item.count === 1 ? 'exchange' : 'exchanges'}
                    </span>
                  </div>
                  <span className="font-mono font-semibold text-[#F2F5F1] tabular-nums">
                    {fmtUsd(item.volumeUsd)}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-[#10251B] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#DFFF35] transition-all duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
