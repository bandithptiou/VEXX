import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpDown,
  RefreshCw,
  Search,
  Wallet,
  X,
  RotateCcw,
  AlertTriangle,
  CheckCircle2,
  Eye,
  History,
  BarChart3,
  Settings2,
} from 'lucide-react';
import {
  ExchangeAssetCode,
  ExchangeCategory,
  ExchangeQuoteResult,
  ExchangeRateSnapshot,
  ExchangeState,
  ExchangeTransaction,
  ExchangeTransactionStatus,
  ExchangeWalletBalances,
} from '../types/exchange';
import {
  CRYPTO_ASSETS,
  EXCHANGE_ASSET_META,
  FOREX_ASSETS,
  PRIMARY_WALLET_ASSETS,
  calculateExchangeQuote,
  createSimulatedRateSnapshot,
  executeSimulatedExchange,
  fetchExchangeRateSnapshot,
  formatAssetAmount,
  formatExchangeRate,
} from '../services/exchangeService';
import { RolePermissions } from '../config/roles';
import { ConfirmDialog } from './ui/ConfirmDialog';
import {
  TradingViewChart,
  TradingViewSymbolId,
} from './exchange/TradingViewChart';
import { ExchangeAnalytics } from './exchange/ExchangeAnalytics';

interface VexxExchangeProps {
  permissions: RolePermissions;
  exchangeState: ExchangeState;
  walletBalancesOverride?: ExchangeWalletBalances;
  onAtomicExchange?: (
    quote: ExchangeQuoteResult,
    note: string,
    snapshot: ExchangeRateSnapshot
  ) => { ok: boolean; error?: string; transaction?: ExchangeTransaction };
  onChangeExchangeState: React.Dispatch<React.SetStateAction<ExchangeState>>;
  onResetExchangeState: () => void;
  onNotify: (message: string, tone?: 'success' | 'info' | 'error') => void;
}

const CRYPTO_TAB_ASSETS: ExchangeAssetCode[] = [
  'BTC',
  'ETH',
  'USDT',
  'USD',
  'EUR',
  'GBP',
  'KHR',
];

const EXTRA_WALLET_ASSETS: ExchangeAssetCode[] = ['THB', 'JPY', 'SGD'];

function resolveTvSymbol(
  from: ExchangeAssetCode,
  to: ExchangeAssetCode,
  mode: ExchangeCategory
): TradingViewSymbolId {
  const pair = `${from}${to}`;
  if (pair === 'USDGBP' || pair === 'GBPUSD') return 'USDGBP';
  if (pair === 'EURUSD' || pair === 'USDEUR') return 'EURUSD';
  if (pair === 'USDJPY' || pair === 'JPYUSD') return 'USDJPY';
  if (from === 'BTC' || to === 'BTC') return 'BTCUSDT';
  if (from === 'ETH' || to === 'ETH') return 'ETHUSDT';
  return mode === 'crypto' ? 'BTCUSDT' : 'EURUSD';
}

function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function VexxExchange({
  permissions,
  exchangeState,
  walletBalancesOverride,
  onAtomicExchange,
  onChangeExchangeState,
  onResetExchangeState,
  onNotify,
}: VexxExchangeProps) {
  const setExchangeState = onChangeExchangeState;
  const walletBalances = walletBalancesOverride ?? exchangeState.wallet;
  const [rateSnapshot, setRateSnapshot] = useState<ExchangeRateSnapshot>(() =>
    createSimulatedRateSnapshot()
  );
  const [refreshingRates, setRefreshingRates] = useState(false);

  const [exchangeMode, setExchangeMode] = useState<ExchangeCategory>('forex');
  const [fromAsset, setFromAsset] = useState<ExchangeAssetCode>('USD');
  const [toAsset, setToAsset] = useState<ExchangeAssetCode>('KHR');
  const [amountInput, setAmountInput] = useState('1000');
  const [noteInput, setNoteInput] = useState('');
  const [showFeeEditor, setShowFeeEditor] = useState(false);
  const [showAllWalletAssets, setShowAllWalletAssets] = useState(false);

  const [tvSymbol, setTvSymbol] = useState<TradingViewSymbolId>('EURUSD');
  const [lowerTab, setLowerTab] = useState<'history' | 'analytics'>('history');

  const [previewOpen, setPreviewOpen] = useState(false);
  const [selectedTx, setSelectedTx] = useState<ExchangeTransaction | null>(null);
  const [resetOpen, setResetOpen] = useState(false);

  // History filters
  const [historySearch, setHistorySearch] = useState('');
  const [historyCategory, setHistoryCategory] = useState<'All' | ExchangeCategory>('All');
  const [historyStatus, setHistoryStatus] = useState<'All' | ExchangeTransactionStatus>('All');

  const handleRefreshRates = async () => {
    setRefreshingRates(true);
    try {
      const next = await fetchExchangeRateSnapshot();
      setRateSnapshot(next);
      setExchangeState((prev) => ({ ...prev, lastRateRefresh: next.timestamp }));
      if (next.error) {
        onNotify('Using simulated demo rates (provider unavailable).', 'info');
      } else if (next.source === 'provider') {
        onNotify('Market reference rates updated from configured provider.');
      } else {
        onNotify('Refreshed simulated demonstration rates.', 'info');
      }
    } finally {
      setRefreshingRates(false);
    }
  };

  useEffect(() => {
    void handleRefreshRates();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSwitchMode = (mode: ExchangeCategory) => {
    setExchangeMode(mode);
    if (mode === 'forex') {
      setFromAsset('USD');
      setToAsset('EUR');
      setAmountInput('1000');
      setTvSymbol('EURUSD');
    } else {
      setFromAsset('USD');
      setToAsset('BTC');
      setAmountInput('5000');
      setTvSymbol('BTCUSDT');
    }
  };

  const handleSwapAssets = () => {
    const nextFrom = toAsset;
    const nextTo = fromAsset;
    setFromAsset(nextFrom);
    setToAsset(nextTo);
    setTvSymbol(resolveTvSymbol(nextFrom, nextTo, exchangeMode));
  };

  const handleChangeFrom = (code: ExchangeAssetCode) => {
    setFromAsset(code);
    if (code === toAsset) {
      const fallbackPool = exchangeMode === 'forex' ? FOREX_ASSETS : CRYPTO_ASSETS;
      const alt = fallbackPool.find((c) => c !== code) ?? 'USD';
      setToAsset(alt);
      setTvSymbol(resolveTvSymbol(code, alt, exchangeMode));
    } else {
      setTvSymbol(resolveTvSymbol(code, toAsset, exchangeMode));
    }
  };

  const handleChangeTo = (code: ExchangeAssetCode) => {
    setToAsset(code);
    if (code === fromAsset) {
      const fallbackPool = exchangeMode === 'forex' ? FOREX_ASSETS : CRYPTO_TAB_ASSETS;
      const alt = fallbackPool.find((c) => c !== code) ?? 'USD';
      setFromAsset(alt);
      setTvSymbol(resolveTvSymbol(alt, code, exchangeMode));
    } else {
      setTvSymbol(resolveTvSymbol(fromAsset, code, exchangeMode));
    }
  };

  const availableFromBalance = walletBalances[fromAsset] ?? 0;
  const parsedAmount = Number(amountInput);

  const quote = useMemo(
    () =>
      calculateExchangeQuote({
        from: fromAsset,
        to: toAsset,
        inputAmount: parsedAmount,
        feePercent: exchangeState.feePercent,
        snapshot: rateSnapshot,
        availableBalance: availableFromBalance,
      }),
    [fromAsset, toAsset, parsedAmount, exchangeState.feePercent, rateSnapshot, availableFromBalance]
  );

  const handleExecute = () => {
    if (!permissions.canExecuteTransaction) {
      onNotify(`Role "${permissions.role}" has read-only access to VEXX Exchange.`, 'error');
      return;
    }
    if (onAtomicExchange) {
      const atomicRes = onAtomicExchange(quote, noteInput, rateSnapshot);
      if (!atomicRes.ok || !atomicRes.transaction) {
        onNotify(atomicRes.error ?? 'Exchange validation failed.', 'error');
        return;
      }
      setPreviewOpen(false);
      setNoteInput('');
      onNotify(
        `Simulated swap ${atomicRes.transaction.id}: ${formatAssetAmount(atomicRes.transaction.inputAmount, atomicRes.transaction.fromAsset, { includeCode: true })} → ${formatAssetAmount(atomicRes.transaction.finalAmountReceived, atomicRes.transaction.toAsset, { includeCode: true })}.`
      );
      return;
    }
    const result = executeSimulatedExchange(exchangeState, quote, noteInput);
    if (!result.ok || !result.state || !result.transaction) {
      onNotify(result.error ?? 'Exchange validation failed.', 'error');
      return;
    }
    setExchangeState(result.state);
    setPreviewOpen(false);
    setNoteInput('');
    onNotify(
      `Simulated swap ${result.transaction.id}: ${formatAssetAmount(result.transaction.inputAmount, result.transaction.fromAsset, { includeCode: true })} → ${formatAssetAmount(result.transaction.finalAmountReceived, result.transaction.toAsset, { includeCode: true })}.`
    );
  };

  const handleResetWallet = () => {
    onResetExchangeState();
    setResetOpen(false);
  };

  const filteredHistory = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    return exchangeState.history.filter((tx) => {
      const matchQ =
        !q ||
        tx.id.toLowerCase().includes(q) ||
        tx.fromAsset.toLowerCase().includes(q) ||
        tx.toAsset.toLowerCase().includes(q) ||
        (tx.note?.toLowerCase().includes(q) ?? false);
      const matchCat = historyCategory === 'All' || tx.category === historyCategory;
      const matchStatus = historyStatus === 'All' || tx.status === historyStatus;
      return matchQ && matchCat && matchStatus;
    });
  }, [exchangeState.history, historySearch, historyCategory, historyStatus]);

  const selectableAssets = exchangeMode === 'forex' ? FOREX_ASSETS : CRYPTO_TAB_ASSETS;
  const displayedWalletAssets = showAllWalletAssets
    ? [...PRIMARY_WALLET_ASSETS, ...EXTRA_WALLET_ASSETS]
    : PRIMARY_WALLET_ASSETS;

  return (
    <div className="space-y-6">
      {/* Header & Demonstration Mode Banner */}
      <section className="rounded-3xl bg-[#10251B] border border-[#193829] px-5 sm:px-6 py-4 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-semibold text-[#DFFF35] tracking-wide">
              DEMONSTRATION MODE
            </span>
            <span className="text-[#A7B0A8]" aria-hidden="true">·</span>
            <span className="text-[#A7B0A8]">
              No real funds, wallets, or leverage trading
            </span>
          </div>
          <h2 className="text-lg sm:text-xl font-display font-semibold text-[#F2F5F1]">
            VEXX Exchange — Currency &amp; Digital Asset Exchange
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div
            role="tablist"
            aria-label="Exchange type"
            className="flex items-center p-1 rounded-full bg-[#080B09] border border-[#252C27]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={exchangeMode === 'forex'}
              onClick={() => handleSwitchMode('forex')}
              className={`px-4 h-8 rounded-full text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                exchangeMode === 'forex'
                  ? 'bg-[#DFFF35] text-[#080B09]'
                  : 'text-[#A7B0A8] hover:text-[#F2F5F1]'
              }`}
            >
              Forex Exchange
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={exchangeMode === 'crypto'}
              onClick={() => handleSwitchMode('crypto')}
              className={`px-4 h-8 rounded-full text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                exchangeMode === 'crypto'
                  ? 'bg-[#DFFF35] text-[#080B09]'
                  : 'text-[#A7B0A8] hover:text-[#F2F5F1]'
              }`}
            >
              Crypto Exchange
            </button>
          </div>
        </div>
      </section>

      {/* Main Trading Workspace: Converter + TradingView Chart */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Currency Converter Panel */}
        <section
          aria-label="Currency Converter"
          className="xl:col-span-5 rounded-3xl bg-[#080B09] border border-[#193829] p-5 space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-display font-semibold text-[#F2F5F1]">
                {exchangeMode === 'forex' ? 'Forex Converter' : 'Crypto Converter'}
              </h3>
              <p className="text-[11px] text-[#A7B0A8] mt-0.5">
                {rateSnapshot.sourceLabel}
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowFeeEditor((v) => !v)}
                aria-label="Configure demonstration fee"
                className="w-8 h-8 rounded-full bg-[#10251B] hover:bg-[#193829] border border-[#193829] text-[#A7B0A8] hover:text-[#F2F5F1] flex items-center justify-center transition-colors"
              >
                <Settings2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => void handleRefreshRates()}
                disabled={refreshingRates}
                aria-label="Refresh exchange rates"
                className="inline-flex items-center gap-1.5 px-3 h-8 rounded-full bg-[#10251B] hover:bg-[#193829] border border-[#193829] text-[11px] font-medium text-[#F2F5F1] transition-colors disabled:opacity-60"
              >
                <RefreshCw className={`w-3 h-3 text-[#DFFF35] ${refreshingRates ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </button>
            </div>
          </div>

          {rateSnapshot.error && (
            <div className="p-3 rounded-2xl bg-[#10251B] border border-[#B8D629]/35 text-[11px] text-[#F2F5F1] flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-[#DFFF35] shrink-0 mt-0.5" />
              <span>{rateSnapshot.error}</span>
            </div>
          )}

          {showFeeEditor && (
            <div className="p-3 rounded-2xl bg-[#10251B] border border-[#193829] flex items-center justify-between gap-3">
              <label htmlFor="demo-fee-input" className="text-xs text-[#F2F5F1]">
                Demo Fee (%)
              </label>
              <input
                id="demo-fee-input"
                type="number"
                min="0"
                max="5"
                step="0.05"
                value={exchangeState.feePercent}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  if (!Number.isNaN(v) && v >= 0 && v <= 5) {
                    setExchangeState((prev) => ({ ...prev, feePercent: v }));
                  }
                }}
                className="w-24 px-3 py-1.5 text-xs font-mono text-right rounded-xl bg-[#080B09] border border-[#252C27] text-[#F2F5F1]"
              />
            </div>
          )}

          {/* From Box */}
          <div className="rounded-2xl bg-[#10251B] border border-[#193829] p-4 space-y-2.5">
            <div className="flex items-center justify-between text-xs text-[#A7B0A8]">
              <label htmlFor="ex-from-amount">From</label>
              <div className="flex items-center gap-2">
                <span className="tabular-nums">
                  Balance: {formatAssetAmount(availableFromBalance, fromAsset, { includeCode: true })}
                </span>
                <button
                  type="button"
                  onClick={() => setAmountInput(String(availableFromBalance))}
                  className="text-[#DFFF35] hover:text-[#B8D629] font-semibold"
                >
                  Max
                </button>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <select
                aria-label="From currency"
                value={fromAsset}
                onChange={(e) => handleChangeFrom(e.target.value as ExchangeAssetCode)}
                className="w-32 px-3 py-2.5 rounded-xl bg-[#080B09] border border-[#252C27] text-sm font-semibold text-[#F2F5F1] focus:border-[#DFFF35]"
              >
                {selectableAssets.map((code) => (
                  <option key={code} value={code}>
                    {code} · {EXCHANGE_ASSET_META[code].symbol}
                  </option>
                ))}
              </select>
              <input
                id="ex-from-amount"
                type="number"
                min="0"
                step="any"
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                placeholder="0.00"
                className="flex-1 min-w-0 px-3 py-2.5 rounded-xl bg-[#080B09] border border-[#252C27] text-right font-mono text-lg font-semibold text-[#F2F5F1] tabular-nums focus:border-[#DFFF35]"
              />
            </div>
            <div className="text-[11px] text-[#A7B0A8]">
              {EXCHANGE_ASSET_META[fromAsset].name}
            </div>
          </div>

          {/* Swap Button */}
          <div className="flex justify-center -my-2 relative z-10">
            <button
              type="button"
              onClick={handleSwapAssets}
              aria-label="Swap currencies"
              className="w-10 h-10 rounded-full bg-[#193829] hover:bg-[#DFFF35] text-[#DFFF35] hover:text-[#080B09] border border-[#252C27] flex items-center justify-center transition-colors shadow-lg"
            >
              <ArrowUpDown className="w-4 h-4" />
            </button>
          </div>

          {/* To Box */}
          <div className="rounded-2xl bg-[#10251B] border border-[#193829] p-4 space-y-2.5">
            <div className="flex items-center justify-between text-xs text-[#A7B0A8]">
              <span>To (Estimated Received)</span>
              <span className="tabular-nums">
                Balance: {formatAssetAmount(walletBalances[toAsset] ?? 0, toAsset, { includeCode: true })}
              </span>
            </div>
            <div className="flex items-center gap-3">
              <select
                aria-label="To currency"
                value={toAsset}
                onChange={(e) => handleChangeTo(e.target.value as ExchangeAssetCode)}
                className="w-32 px-3 py-2.5 rounded-xl bg-[#080B09] border border-[#252C27] text-sm font-semibold text-[#F2F5F1] focus:border-[#DFFF35]"
              >
                {selectableAssets.map((code) => (
                  <option key={code} value={code}>
                    {code} · {EXCHANGE_ASSET_META[code].symbol}
                  </option>
                ))}
              </select>
              <div className="flex-1 min-w-0 px-3 py-2.5 rounded-xl bg-[#080B09]/80 border border-[#252C27] text-right font-mono text-lg font-bold text-[#DFFF35] tabular-nums truncate">
                {quote.valid
                  ? formatAssetAmount(quote.finalAmountReceived, toAsset)
                  : '—'}
              </div>
            </div>
            <div className="text-[11px] text-[#A7B0A8]">
              {EXCHANGE_ASSET_META[toAsset].name}
            </div>
          </div>

          {/* Optional Note */}
          <div>
            <label htmlFor="ex-note" className="block text-[11px] text-[#A7B0A8] mb-1">
              Optional Reference Memo
            </label>
            <input
              id="ex-note"
              type="text"
              value={noteInput}
              onChange={(e) => setNoteInput(e.target.value)}
              placeholder="e.g. Demo treasury FX hedge"
              className="w-full px-3 py-2 text-xs rounded-xl bg-[#10251B] border border-[#252C27] text-[#F2F5F1]"
            />
          </div>

          {/* Calculation Breakdown */}
          <div className="rounded-2xl bg-[#10251B]/60 border border-[#193829] p-4 space-y-2 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#A7B0A8]">Exchange Rate</span>
              <span className="font-mono font-semibold text-[#F2F5F1] tabular-nums">
                {quote.exchangeRate > 0
                  ? `1 ${fromAsset} = ${formatExchangeRate(quote.exchangeRate, toAsset)} ${toAsset}`
                  : '—'}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#A7B0A8]">Converted Amount</span>
              <span className="font-mono text-[#F2F5F1] tabular-nums">
                {quote.valid
                  ? formatAssetAmount(quote.convertedAmount, toAsset, { includeCode: true })
                  : '—'}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#A7B0A8]">
                Exchange Fee ({exchangeState.feePercent.toFixed(2)}%)
              </span>
              <span className="font-mono text-[#B8D629] tabular-nums">
                {quote.valid
                  ? `−${formatAssetAmount(quote.feeAmount, fromAsset, { includeCode: true })}`
                  : '—'}
              </span>
            </div>
            <div className="pt-2 border-t border-[#193829] flex items-center justify-between gap-2">
              <span className="font-semibold text-[#F2F5F1]">Final Amount Received</span>
              <span className="font-mono font-bold text-[#DFFF35] tabular-nums">
                {quote.valid
                  ? formatAssetAmount(quote.finalAmountReceived, toAsset, { includeCode: true })
                  : '—'}
              </span>
            </div>
            <div className="pt-1 flex items-center justify-between gap-2 text-[11px] text-[#A7B0A8]">
              <span>{rateSnapshot.source === 'provider' ? 'Market provider' : 'Simulated rate'}</span>
              <span className="font-mono tabular-nums">
                {formatDateTime(rateSnapshot.timestamp)}
              </span>
            </div>
          </div>

          {/* Validation Error or Read-Only Notice */}
          {!quote.valid && amountInput !== '' && (
            <div className="p-3 rounded-xl bg-[#F6465D]/12 border border-[#F6465D]/35 text-xs text-[#F6465D]">
              {quote.error}
            </div>
          )}

          {!permissions.canExecuteTransaction && (
            <div className="p-3 rounded-xl bg-[#10251B] border border-[#193829] text-xs text-[#A7B0A8]">
              Role ({permissions.role}) has view-only access. Switch to Administrator, Bank Manager, or Customer Service Officer to execute demo swaps.
            </div>
          )}

          {/* Action Buttons */}
          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              disabled={!quote.valid}
              onClick={() => setPreviewOpen(true)}
              className="h-11 px-4 rounded-full bg-[#252C27] hover:bg-[#193829] border border-[#193829] text-xs font-semibold text-[#F2F5F1] transition-colors inline-flex items-center justify-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Preview Exchange</span>
            </button>
            <button
              type="button"
              disabled={!quote.valid || !permissions.canExecuteTransaction}
              onClick={handleExecute}
              className="h-11 px-4 rounded-full bg-[#DFFF35] hover:bg-[#B8D629] text-xs font-bold text-[#080B09] transition-colors inline-flex items-center justify-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Confirm Exchange</span>
            </button>
          </div>
        </section>

        {/* TradingView Embedded Chart */}
        <div className="xl:col-span-7">
          <TradingViewChart
            activeSymbol={tvSymbol}
            onChangeSymbol={setTvSymbol}
          />
        </div>
      </div>

      {/* Demonstration Wallet Balances */}
      <section aria-label="Demonstration Wallet Balances" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Wallet className="w-4 h-4 text-[#DFFF35]" />
            <h3 className="text-base font-display font-semibold text-[#F2F5F1]">
              Demonstration Wallet
            </h3>
            <span className="text-xs text-[#A7B0A8]">
              · Simulated local balances
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowAllWalletAssets((v) => !v)}
              className="px-3.5 h-8 rounded-full bg-[#10251B] hover:bg-[#193829] border border-[#193829] text-xs font-medium text-[#F2F5F1] transition-colors whitespace-nowrap"
            >
              {showAllWalletAssets ? 'Show primary 7' : 'Show all 10 assets'}
            </button>
            {permissions.canResetDemoData && (
              <button
                type="button"
                onClick={() => setResetOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 h-8 rounded-full bg-[#252C27] hover:bg-[#193829] text-xs font-medium text-[#A7B0A8] hover:text-[#F2F5F1] transition-colors whitespace-nowrap"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset Wallet</span>
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-3">
          {displayedWalletAssets.map((code) => {
            const meta = EXCHANGE_ASSET_META[code];
            const bal = walletBalances[code] ?? 0;
            const isSelected = code === fromAsset || code === toAsset;
            return (
              <button
                key={code}
                type="button"
                onClick={() => {
                  if (meta.category === 'crypto' && exchangeMode !== 'crypto') {
                    setExchangeMode('crypto');
                  }
                  handleChangeFrom(code);
                }}
                className={`rounded-2xl p-4 text-left transition-colors border ${
                  isSelected
                    ? 'bg-[#10251B] border-[#DFFF35]/50'
                    : 'bg-[#080B09] border-[#193829] hover:bg-[#10251B]/60'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-bold text-[#F2F5F1]">{code}</span>
                  <span className="text-[11px] font-mono text-[#DFFF35]">{meta.symbol}</span>
                </div>
                <div className="mt-2 text-sm font-mono font-semibold text-[#F2F5F1] tabular-nums truncate">
                  {formatAssetAmount(bal, code)}
                </div>
                <div className="mt-0.5 text-[11px] text-[#A7B0A8] truncate">
                  {meta.name}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Lower Workspace Tabs: Exchange History | Market Analytics */}
      <div className="space-y-4">
        <div
          role="tablist"
          aria-label="Exchange records and analytics"
          className="flex items-center gap-1 p-1 rounded-full bg-[#10251B] border border-[#193829] w-fit"
        >
          <button
            type="button"
            role="tab"
            aria-selected={lowerTab === 'history'}
            onClick={() => setLowerTab('history')}
            className={`inline-flex items-center gap-2 px-4 h-9 rounded-full text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              lowerTab === 'history'
                ? 'bg-[#DFFF35] text-[#080B09]'
                : 'text-[#A7B0A8] hover:text-[#F2F5F1]'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            <span>Exchange History ({exchangeState.history.length})</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={lowerTab === 'analytics'}
            onClick={() => setLowerTab('analytics')}
            className={`inline-flex items-center gap-2 px-4 h-9 rounded-full text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              lowerTab === 'analytics'
                ? 'bg-[#DFFF35] text-[#080B09]'
                : 'text-[#A7B0A8] hover:text-[#F2F5F1]'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span>Market Analytics</span>
          </button>
        </div>

        {lowerTab === 'history' ? (
          <section className="rounded-3xl bg-[#080B09] border border-[#193829] overflow-hidden">
            {/* Search & Filters */}
            <div className="p-4 border-b border-[#193829] bg-[#10251B]/40 flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#A7B0A8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <label htmlFor="ex-history-search" className="sr-only">
                  Search exchange history
                </label>
                <input
                  id="ex-history-search"
                  type="text"
                  value={historySearch}
                  onChange={(e) => setHistorySearch(e.target.value)}
                  placeholder="Search ID, currency pair, or memo..."
                  className="w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-[#080B09] border border-[#252C27] text-[#F2F5F1]"
                />
              </div>
              <div className="flex gap-2">
                <select
                  aria-label="Filter by exchange category"
                  value={historyCategory}
                  onChange={(e) =>
                    setHistoryCategory(e.target.value as 'All' | ExchangeCategory)
                  }
                  className="px-3 py-2 text-xs rounded-xl bg-[#080B09] border border-[#252C27] text-[#F2F5F1]"
                >
                  <option value="All">All Markets</option>
                  <option value="forex">Forex</option>
                  <option value="crypto">Crypto</option>
                </select>
                <select
                  aria-label="Filter by exchange status"
                  value={historyStatus}
                  onChange={(e) =>
                    setHistoryStatus(
                      e.target.value as 'All' | ExchangeTransactionStatus
                    )
                  }
                  className="px-3 py-2 text-xs rounded-xl bg-[#080B09] border border-[#252C27] text-[#F2F5F1]"
                >
                  <option value="All">All Statuses</option>
                  <option value="Simulated">Simulated</option>
                  <option value="Completed">Completed</option>
                </select>
              </div>
            </div>

            {filteredHistory.length === 0 ? (
              <div className="p-10 text-center text-xs text-[#A7B0A8]">
                No exchange records match your filters.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[#193829] bg-[#10251B]/50 text-[#A7B0A8] font-semibold">
                      <th className="py-3 px-4 whitespace-nowrap">Transaction ID</th>
                      <th className="py-3 px-4 whitespace-nowrap">Date &amp; Time</th>
                      <th className="py-3 px-4 whitespace-nowrap">Pair</th>
                      <th className="py-3 px-4 text-right whitespace-nowrap">Original Amount</th>
                      <th className="py-3 px-4 text-right whitespace-nowrap">Rate</th>
                      <th className="py-3 px-4 text-right whitespace-nowrap">Fee</th>
                      <th className="py-3 px-4 text-right whitespace-nowrap">Final Received</th>
                      <th className="py-3 px-4 whitespace-nowrap">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#193829]/70">
                    {filteredHistory.map((tx) => (
                      <tr
                        key={tx.id}
                        onClick={() => setSelectedTx(tx)}
                        className="hover:bg-[#10251B]/70 transition-colors cursor-pointer"
                      >
                        <td className="py-3 px-4 font-mono font-semibold text-[#F2F5F1] whitespace-nowrap">
                          {tx.id}
                        </td>
                        <td className="py-3 px-4 text-[#A7B0A8] font-mono whitespace-nowrap">
                          {formatDateTime(tx.timestamp)}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span className="font-semibold text-[#F2F5F1]">
                            {tx.fromAsset} → {tx.toAsset}
                          </span>
                          <span className="text-[#A7B0A8] ml-1.5">
                            · {tx.category === 'crypto' ? 'Crypto' : 'Forex'}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-[#F2F5F1] tabular-nums whitespace-nowrap">
                          {formatAssetAmount(tx.inputAmount, tx.fromAsset, { includeCode: true })}
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-[#A7B0A8] tabular-nums whitespace-nowrap">
                          {formatExchangeRate(tx.exchangeRate, tx.toAsset)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-[#B8D629] tabular-nums whitespace-nowrap">
                          {formatAssetAmount(tx.feeAmount, tx.fromAsset, { includeCode: true })}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-semibold text-[#DFFF35] tabular-nums whitespace-nowrap">
                          {formatAssetAmount(tx.finalAmountReceived, tx.toAsset, { includeCode: true })}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span
                            className={`font-semibold ${
                              tx.status === 'Completed'
                                ? 'text-[#DFFF35]'
                                : 'text-[#B8D629]'
                            }`}
                          >
                            {tx.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        ) : (
          <ExchangeAnalytics history={exchangeState.history} />
        )}
      </div>

      {/* Exchange Preview / Confirmation Modal */}
      {previewOpen && quote.valid && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Preview Simulated Exchange"
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setPreviewOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-3xl bg-[#10251B] border border-[#193829] p-6 space-y-4 shadow-2xl animate-modal-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-[11px] font-semibold text-[#DFFF35]">
                  DEMONSTRATION MODE PREVIEW
                </div>
                <h3 className="text-lg font-display font-semibold text-[#F2F5F1] mt-0.5">
                  Confirm {quote.from} → {quote.to}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewOpen(false)}
                aria-label="Close exchange preview"
                className="w-8 h-8 rounded-full bg-[#080B09] text-[#A7B0A8] hover:text-[#F2F5F1] flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-2xl bg-[#080B09] border border-[#193829] p-4 space-y-2.5 text-xs">
              <div className="flex justify-between gap-3">
                <span className="text-[#A7B0A8]">Source Deducted</span>
                <span className="font-mono font-semibold text-[#F2F5F1] tabular-nums">
                  {formatAssetAmount(quote.inputAmount, quote.from, { includeCode: true })}
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-[#A7B0A8]">Exchange Rate</span>
                <span className="font-mono text-[#F2F5F1] tabular-nums">
                  1 {quote.from} = {formatExchangeRate(quote.exchangeRate, quote.to)} {quote.to}
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-[#A7B0A8]">Converted (Before Fee)</span>
                <span className="font-mono text-[#A7B0A8] tabular-nums">
                  {formatAssetAmount(quote.convertedAmount, quote.to, { includeCode: true })}
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-[#A7B0A8]">
                  Exchange Fee ({quote.feePercent.toFixed(2)}%)
                </span>
                <span className="font-mono text-[#B8D629] tabular-nums">
                  {formatAssetAmount(quote.feeAmount, quote.from, { includeCode: true })}
                </span>
              </div>
              <div className="pt-2.5 border-t border-[#193829] flex justify-between gap-3">
                <span className="font-semibold text-[#F2F5F1]">Final Amount Received</span>
                <span className="font-mono font-bold text-[#DFFF35] tabular-nums text-sm">
                  {formatAssetAmount(quote.finalAmountReceived, quote.to, { includeCode: true })}
                </span>
              </div>
            </div>

            <p className="text-[11px] text-[#A7B0A8] leading-relaxed">
              Source rate: {quote.sourceLabel} ({formatDateTime(quote.timestamp)}). This updates only your local demonstration wallet — no real transaction is sent.
            </p>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setPreviewOpen(false)}
                className="px-4 h-10 rounded-full bg-[#252C27] text-xs font-semibold text-[#F2F5F1] hover:bg-[#193829]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!permissions.canExecuteTransaction}
                onClick={handleExecute}
                className="px-5 h-10 rounded-full bg-[#DFFF35] hover:bg-[#B8D629] text-xs font-bold text-[#080B09] disabled:opacity-40"
              >
                Confirm Simulated Swap
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Transaction Detail Drawer */}
      {selectedTx && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Exchange receipt ${selectedTx.id}`}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex justify-end"
          onClick={() => setSelectedTx(null)}
        >
          <div
            className="w-full max-w-md bg-[#080B09] border-l border-[#193829] h-full overflow-y-auto flex flex-col justify-between p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-xs font-mono text-[#DFFF35]">
                    {selectedTx.id}
                  </span>
                  <h3 className="text-xl font-display font-bold text-[#F2F5F1] mt-1">
                    {selectedTx.fromAsset} → {selectedTx.toAsset}
                  </h3>
                  <div className="text-xs text-[#A7B0A8] mt-0.5">
                    {selectedTx.category === 'crypto' ? 'Crypto' : 'Forex'} · {selectedTx.status} · {formatDateTime(selectedTx.timestamp)}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedTx(null)}
                  aria-label="Close exchange receipt"
                  className="w-9 h-9 rounded-full bg-[#10251B] text-[#A7B0A8] hover:text-[#F2F5F1] flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="rounded-2xl bg-[#10251B] border border-[#193829] p-4">
                <div className="text-xs text-[#A7B0A8]">Final Amount Received</div>
                <div className="text-2xl font-mono font-bold text-[#DFFF35] tabular-nums mt-1">
                  {formatAssetAmount(selectedTx.finalAmountReceived, selectedTx.toAsset, {
                    includeCode: true,
                  })}
                </div>
              </div>

              <div className="divide-y divide-[#193829] text-xs">
                <div className="py-3 flex justify-between gap-4">
                  <span className="text-[#A7B0A8]">Original Amount</span>
                  <span className="font-mono text-[#F2F5F1] tabular-nums">
                    {formatAssetAmount(selectedTx.inputAmount, selectedTx.fromAsset, { includeCode: true })}
                  </span>
                </div>
                <div className="py-3 flex justify-between gap-4">
                  <span className="text-[#A7B0A8]">Exchange Rate</span>
                  <span className="font-mono text-[#F2F5F1] tabular-nums">
                    1 {selectedTx.fromAsset} = {formatExchangeRate(selectedTx.exchangeRate, selectedTx.toAsset)} {selectedTx.toAsset}
                  </span>
                </div>
                <div className="py-3 flex justify-between gap-4">
                  <span className="text-[#A7B0A8]">Converted (Gross)</span>
                  <span className="font-mono text-[#F2F5F1] tabular-nums">
                    {formatAssetAmount(selectedTx.convertedAmount, selectedTx.toAsset, { includeCode: true })}
                  </span>
                </div>
                <div className="py-3 flex justify-between gap-4">
                  <span className="text-[#A7B0A8]">Exchange Fee ({selectedTx.feePercent.toFixed(2)}%)</span>
                  <span className="font-mono text-[#B8D629] tabular-nums">
                    {formatAssetAmount(selectedTx.feeAmount, selectedTx.fromAsset, { includeCode: true })}
                  </span>
                </div>
                <div className="py-3 flex justify-between gap-4">
                  <span className="text-[#A7B0A8]">USD Equivalent Notional</span>
                  <span className="font-mono text-[#F2F5F1] tabular-nums">
                    ${selectedTx.usdNotional.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
                <div className="py-3 flex justify-between gap-4">
                  <span className="text-[#A7B0A8]">Rate Source</span>
                  <span className="text-[#F2F5F1]">
                    {selectedTx.rateSource === 'provider'
                      ? 'Configured Market Provider'
                      : 'Simulated Demo Rate'}
                  </span>
                </div>
                {selectedTx.note && (
                  <div className="py-3 flex justify-between gap-4">
                    <span className="text-[#A7B0A8]">Memo</span>
                    <span className="text-[#F2F5F1] text-right max-w-[220px]">
                      {selectedTx.note}
                    </span>
                  </div>
                )}
              </div>

              <div className="p-3.5 rounded-2xl bg-[#10251B]/60 border border-[#193829] text-[11px] text-[#A7B0A8] leading-relaxed">
                Demonstration receipt only. Balances and history are stored locally in your browser with zero real-world financial settlement.
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSelectedTx(null)}
              className="mt-6 w-full h-11 rounded-full bg-[#DFFF35] hover:bg-[#B8D629] text-[#080B09] text-xs font-bold"
            >
              Close Receipt
            </button>
          </div>
        </div>
      )}

      {/* Confirm Reset Wallet */}
      <ConfirmDialog
        open={resetOpen}
        title="Reset Exchange Demo Wallet?"
        description="This restores all Forex and Crypto demonstration wallet balances and exchange history back to their initial university presentation values."
        confirmLabel="Reset Wallet"
        onCancel={() => setResetOpen(false)}
        onConfirm={handleResetWallet}
      />
    </div>
  );
}
