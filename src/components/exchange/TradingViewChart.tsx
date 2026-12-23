import React, { useEffect, useRef, useState } from 'react';
import { LineChart, AlertCircle } from 'lucide-react';

export type TradingViewSymbolId =
  | 'USDGBP'
  | 'EURUSD'
  | 'USDJPY'
  | 'BTCUSDT'
  | 'ETHUSDT';

export type ChartIntervalId = '1D' | '1W' | '1M' | '1Y';

interface SymbolConfig {
  id: TradingViewSymbolId;
  label: string;
  tvSymbol: string;
  group: 'forex' | 'crypto';
}

export const TRADINGVIEW_SYMBOLS: SymbolConfig[] = [
  { id: 'USDGBP', label: 'USD/GBP', tvSymbol: 'FX_IDC:USDGBP', group: 'forex' },
  { id: 'EURUSD', label: 'EUR/USD', tvSymbol: 'FX:EURUSD', group: 'forex' },
  { id: 'USDJPY', label: 'USD/JPY', tvSymbol: 'FX:USDJPY', group: 'forex' },
  { id: 'BTCUSDT', label: 'BTC/USDT', tvSymbol: 'BINANCE:BTCUSDT', group: 'crypto' },
  { id: 'ETHUSDT', label: 'ETH/USDT', tvSymbol: 'BINANCE:ETHUSDT', group: 'crypto' },
];

const INTERVAL_MAP: Record<ChartIntervalId, { interval: string; range: string }> = {
  '1D': { interval: '15', range: '1D' },
  '1W': { interval: '60', range: '5D' },
  '1M': { interval: 'D', range: '1M' },
  '1Y': { interval: 'W', range: '12M' },
};

const INTERVALS: ChartIntervalId[] = ['1D', '1W', '1M', '1Y'];

interface TradingViewChartProps {
  activeSymbol: TradingViewSymbolId;
  onChangeSymbol: (symbol: TradingViewSymbolId) => void;
}

export function TradingViewChart({
  activeSymbol,
  onChangeSymbol,
}: TradingViewChartProps) {
  const [interval, setInterval] = useState<ChartIntervalId>('1M');
  const [loadFailed, setLoadFailed] = useState(false);
  const widgetContainerRef = useRef<HTMLDivElement>(null);

  const symbolConfig =
    TRADINGVIEW_SYMBOLS.find((s) => s.id === activeSymbol) ?? TRADINGVIEW_SYMBOLS[0];

  useEffect(() => {
    const container = widgetContainerRef.current;
    if (!container) return;

    setLoadFailed(false);
    container.innerHTML = '';

    const widgetDiv = document.createElement('div');
    widgetDiv.className = 'tradingview-widget-container__widget';
    widgetDiv.style.height = '100%';
    widgetDiv.style.width = '100%';
    container.appendChild(widgetDiv);

    const script = document.createElement('script');
    script.src =
      'https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js';
    script.type = 'text/javascript';
    script.async = true;

    const { interval: tvInterval, range: tvRange } = INTERVAL_MAP[interval];
    script.innerHTML = JSON.stringify({
      autosize: true,
      symbol: symbolConfig.tvSymbol,
      interval: tvInterval,
      range: tvRange,
      timezone: 'Asia/Phnom_Penh',
      theme: 'dark',
      style: '1',
      locale: 'en',
      backgroundColor: '#080B09',
      gridColor: '#193829',
      hide_top_toolbar: false,
      hide_legend: false,
      allow_symbol_change: false,
      save_image: false,
      calendar: false,
      support_host: 'https://www.tradingview.com',
    });

    script.onerror = () => {
      setLoadFailed(true);
    };

    container.appendChild(script);

    return () => {
      if (container) container.innerHTML = '';
    };
  }, [symbolConfig.tvSymbol, interval]);

  return (
    <section
      aria-label="TradingView Market Visualization"
      className="rounded-3xl bg-[#080B09] border border-[#193829] overflow-hidden flex flex-col"
    >
      {/* Top toolbar */}
      <div className="px-4 sm:px-5 py-4 border-b border-[#193829] bg-[#10251B]/50 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-[#193829] text-[#DFFF35] flex items-center justify-center shrink-0">
              <LineChart className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-display font-semibold text-[#F2F5F1] truncate">
                {symbolConfig.label} Market Chart
              </h3>
              <p className="text-[11px] text-[#A7B0A8] truncate">
                TradingView visualization · Separate from conversion rates
              </p>
            </div>
          </div>

          {/* Interval switcher */}
          <div
            role="group"
            aria-label="Chart time interval"
            className="flex items-center gap-0.5 p-0.5 rounded-full bg-[#080B09] border border-[#252C27]"
          >
            {INTERVALS.map((iv) => (
              <button
                key={iv}
                type="button"
                onClick={() => setInterval(iv)}
                className={`px-3 h-7 rounded-full text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  interval === iv
                    ? 'bg-[#DFFF35] text-[#080B09]'
                    : 'text-[#A7B0A8] hover:text-[#F2F5F1]'
                }`}
              >
                {iv}
              </button>
            ))}
          </div>
        </div>

        {/* Symbol selector row */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {TRADINGVIEW_SYMBOLS.map((sym) => {
            const active = sym.id === activeSymbol;
            return (
              <button
                key={sym.id}
                type="button"
                onClick={() => onChangeSymbol(sym.id)}
                className={`px-3 h-8 rounded-full text-xs font-medium transition-colors whitespace-nowrap shrink-0 border ${
                  active
                    ? 'bg-[#193829] border-[#DFFF35]/50 text-[#DFFF35] font-semibold'
                    : 'bg-[#080B09] border-[#252C27] text-[#A7B0A8] hover:text-[#F2F5F1] hover:border-[#193829]'
                }`}
              >
                {sym.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Embedded Chart Viewport */}
      <div className="relative w-full h-[380px] sm:h-[430px] bg-[#080B09]">
        {loadFailed ? (
          <div className="h-full w-full flex flex-col items-center justify-center gap-2 p-6 text-center">
            <AlertCircle className="w-7 h-7 text-[#A7B0A8]" />
            <p className="text-sm font-display font-semibold text-[#F2F5F1]">
              TradingView chart unavailable
            </p>
            <p className="text-xs text-[#A7B0A8] max-w-sm leading-relaxed">
              The embedded market chart could not be loaded in this network environment. You can still preview and simulate exchanges using the converter.
            </p>
          </div>
        ) : (
          <div
            ref={widgetContainerRef}
            className="tradingview-widget-container h-full w-full"
          />
        )}
      </div>

      <div className="px-4 sm:px-5 py-2.5 border-t border-[#193829] bg-[#080B09] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#A7B0A8]">
        <span>Symbol: {symbolConfig.tvSymbol} · Interval: {interval}</span>
        <span>Visualization only — conversion uses the separate rate service</span>
      </div>
    </section>
  );
}
