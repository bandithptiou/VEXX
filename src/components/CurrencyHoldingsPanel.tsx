import React, { useMemo, useState } from 'react';
import { Wallet, ArrowRight } from 'lucide-react';
import { ExchangeAssetCode, ExchangeWalletBalances } from '../types/exchange';
import {
  ALL_EXCHANGE_ASSETS,
  EXCHANGE_ASSET_META,
  createSimulatedRateSnapshot,
  formatAssetAmount,
  getCrossRate,
} from '../services/exchangeService';

interface CurrencyHoldingsPanelProps {
  wallet: ExchangeWalletBalances;
  selectedCurrency?: ExchangeAssetCode;
  onSelectCurrency?: (code: ExchangeAssetCode) => void;
  onOpenExchange?: () => void;
  compact?: boolean;
  title?: string;
}

export function CurrencyHoldingsPanel({
  wallet,
  selectedCurrency,
  onSelectCurrency,
  onOpenExchange,
  compact = false,
  title = 'Currency Holdings in Bank Account',
}: CurrencyHoldingsPanelProps) {
  const [showZero, setShowZero] = useState(false);

  const summary = useMemo(() => {
    const snapshot = createSimulatedRateSnapshot();
    const rows = ALL_EXCHANGE_ASSETS.map((code) => {
      const balance = wallet[code] ?? 0;
      const toUsd = getCrossRate(code, 'USD', snapshot) ?? 1;
      const usdValue = balance * toUsd;
      return {
        code,
        meta: EXCHANGE_ASSET_META[code],
        balance,
        usdValue,
      };
    });

    const totalUsd = rows.reduce((s, r) => s + r.usdValue, 0);
    const heldRows = rows
      .filter((r) => r.balance > 0)
      .sort((a, b) => b.usdValue - a.usdValue);

    return {
      totalUsd,
      heldCount: heldRows.length,
      visibleRows: (showZero ? rows.sort((a, b) => b.usdValue - a.usdValue) : heldRows),
    };
  }, [wallet, showZero]);

  const rowsToRender = compact ? summary.visibleRows.slice(0, 6) : summary.visibleRows;

  return (
    <section
      aria-label="Account Currency Holdings"
      className="rounded-3xl bg-[#0D1610] border border-[#1E2F23] p-5 space-y-4"
    >
      <div className="flex flex-wrap items-start sm:items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Wallet className="w-4 h-4 text-[#DFFF35] shrink-0" />
            <h2 className="text-sm sm:text-base font-display font-semibold text-[#F2F5F1] truncate">
              {title}
            </h2>
          </div>
          <p className="text-xs text-[#A7B0A8] mt-1 tabular-nums">
            Holding <strong className="text-[#F2F5F1]">{summary.heldCount}</strong>{' '}
            {summary.heldCount === 1 ? 'currency' : 'currencies'} · Approx.{' '}
            <strong className="text-[#DFFF35] font-mono">
              ${summary.totalUsd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </strong>{' '}
            USD eq. (demo rates)
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {!compact && summary.heldCount < ALL_EXCHANGE_ASSETS.length && (
            <button
              type="button"
              onClick={() => setShowZero((v) => !v)}
              className="px-3 h-8 rounded-full bg-[#080B09] border border-[#252C27] text-[11px] font-medium text-[#A7B0A8] hover:text-[#F2F5F1] transition-colors whitespace-nowrap"
            >
              {showZero ? 'Hide empty' : 'Show all'}
            </button>
          )}
          {onOpenExchange && (
            <button
              type="button"
              onClick={onOpenExchange}
              className="inline-flex items-center gap-1.5 px-3.5 h-8 rounded-full bg-[#193829] hover:bg-[#DFFF35] hover:text-[#080B09] text-[11px] font-semibold text-[#DFFF35] transition-colors whitespace-nowrap"
            >
              <span>Exchange</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>

      {rowsToRender.length === 0 ? (
        <div className="py-6 text-center text-xs text-[#A7B0A8]">
          No currencies currently held. Make a deposit to add funds to your bank account.
        </div>
      ) : (
        <div
          className={`grid gap-2.5 ${
            compact
              ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-6'
              : 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5'
          }`}
        >
          {rowsToRender.map((item) => {
            const sharePct =
              summary.totalUsd > 0 ? (item.usdValue / summary.totalUsd) * 100 : 0;
            const isSelected = selectedCurrency === item.code;
            const Interactive = Boolean(onSelectCurrency);

            return (
              <button
                key={item.code}
                type="button"
                disabled={!Interactive}
                onClick={() => onSelectCurrency?.(item.code)}
                className={`rounded-2xl p-3.5 text-left transition-colors border ${
                  isSelected
                    ? 'bg-[#193829] border-[#DFFF35]/60'
                    : 'bg-[#080B09] border-[#1E2F23] hover:bg-[#122017]'
                } ${Interactive ? 'cursor-pointer' : 'cursor-default'}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#F2F5F1]">{item.code}</span>
                  <span className="text-[11px] font-mono text-[#DFFF35]">
                    {item.meta.symbol}
                  </span>
                </div>
                <div className="mt-1.5 text-sm font-mono font-semibold text-[#F2F5F1] tabular-nums truncate">
                  {formatAssetAmount(item.balance, item.code)}
                </div>
                <div className="mt-1 flex items-center justify-between gap-1 text-[11px] text-[#A7B0A8] tabular-nums">
                  <span className="truncate">
                    ≈ ${item.usdValue >= 1000 ? `${(item.usdValue / 1000).toFixed(1)}k` : item.usdValue.toFixed(0)}
                  </span>
                  <span>{sharePct >= 1 ? `${sharePct.toFixed(0)}%` : sharePct > 0 ? '<1%' : '0%'}</span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
