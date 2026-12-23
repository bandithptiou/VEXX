import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  ArrowLeftRight,
  Repeat,
  Eye,
  EyeOff,
  Search,
  LayoutGrid,
  List,
  RefreshCw,
  RotateCcw,
  X,
  Briefcase,
  History,
  BarChart3,
  LineChart,
} from 'lucide-react';
import { Customer } from '../types/banking';
import { ExchangeAssetCode, ExchangeRateSnapshot } from '../types/exchange';
import {
  SpotPortfolioSummary,
  SpotWalletState,
  SpotWalletTransaction,
  SpotWalletTxType,
} from '../types/spotWallet';
import {
  ALL_EXCHANGE_ASSETS,
  EXCHANGE_ASSET_META,
  calculateExchangeQuote,
  createSimulatedRateSnapshot,
  fetchExchangeRateSnapshot,
  formatAssetAmount,
  formatExchangeRate,
} from '../services/exchangeService';
import { computeSpotPortfolioSummary } from '../services/spotWalletService';
import { RolePermissions } from '../config/roles';
import { ConfirmDialog } from './ui/ConfirmDialog';
import { SpotWalletAnalytics } from './wallet/SpotWalletAnalytics';
import {
  TradingViewChart,
  TradingViewSymbolId,
} from './exchange/TradingViewChart';

export type SpotActionMode = 'deposit' | 'withdraw' | 'convert' | 'transfer';

interface VexxSpotWalletProps {
  spotState: SpotWalletState;
  customers: Customer[];
  feePercent: number;
  permissions: RolePermissions;
  onDeposit: (params: {
    asset: ExchangeAssetCode;
    amount: number;
    customerId: string;
    note: string;
    snapshot: ExchangeRateSnapshot;
    idempotencyKey: string;
  }) => { ok: boolean; error?: string };
  onWithdraw: (params: {
    asset: ExchangeAssetCode;
    amount: number;
    customerId: string;
    note: string;
    snapshot: ExchangeRateSnapshot;
    idempotencyKey: string;
  }) => { ok: boolean; error?: string };
  onConvert: (params: {
    from: ExchangeAssetCode;
    to: ExchangeAssetCode;
    amount: number;
    note: string;
    snapshot: ExchangeRateSnapshot;
    idempotencyKey: string;
  }) => { ok: boolean; error?: string };
  onTransfer: (params: {
    asset: ExchangeAssetCode;
    amount: number;
    customerId: string;
    recipientCustomerId: string;
    note: string;
    snapshot: ExchangeRateSnapshot;
    idempotencyKey: string;
  }) => { ok: boolean; error?: string };
  onResetWallet: () => void;
  onOpenExchange: () => void;
}

const fmtUsd = (val: number) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(val);

const fmtKhr = (val: number) =>
  `${new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(Math.round(val))} KHR`;

const fmtDateTime = (iso: string) => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export function VexxSpotWallet({
  spotState,
  customers,
  feePercent,
  permissions,
  onDeposit,
  onWithdraw,
  onConvert,
  onTransfer,
  onResetWallet,
  onOpenExchange,
}: VexxSpotWalletProps) {
  const [rateSnapshot, setRateSnapshot] = useState<ExchangeRateSnapshot>(() =>
    createSimulatedRateSnapshot()
  );
  const [refreshing, setRefreshing] = useState(false);
  const [hideBalances, setHideBalances] = useState(false);
  const [innerTab, setInnerTab] = useState<'wallets' | 'ledger' | 'analytics' | 'chart'>(
    'wallets'
  );
  const [walletLayout, setWalletLayout] = useState<'cards' | 'table'>('cards');
  const [classFilter, setClassFilter] = useState<'all' | 'forex' | 'crypto'>('all');
  const [tvSymbol, setTvSymbol] = useState<TradingViewSymbolId>('BTCUSDT');

  // Ledger filters
  const [ledgerSearch, setLedgerSearch] = useState('');
  const [ledgerType, setLedgerType] = useState<'All' | SpotWalletTxType>('All');
  const [ledgerAsset, setLedgerAsset] = useState<'All' | ExchangeAssetCode>('All');
  const [selectedTx, setSelectedTx] = useState<SpotWalletTransaction | null>(null);
  const [resetOpen, setResetOpen] = useState(false);

  // Action modal
  const activeCustomers = useMemo(
    () => customers.filter((c) => c.status === 'Active'),
    [customers]
  );
  const [actionModal, setActionModal] = useState<SpotActionMode | null>(null);
  const [opAsset, setOpAsset] = useState<ExchangeAssetCode>('USD');
  const [opToAsset, setOpToAsset] = useState<ExchangeAssetCode>('BTC');
  const [opAmount, setOpAmount] = useState('');
  const [opCustomerId, setOpCustomerId] = useState(activeCustomers[0]?.id ?? '');
  const [opRecipientId, setOpRecipientId] = useState(activeCustomers[1]?.id ?? '');
  const [opNote, setOpNote] = useState('');
  const [opError, setOpError] = useState('');
  const [opKey, setOpKey] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const refreshRates = async () => {
    setRefreshing(true);
    try {
      const next = await fetchExchangeRateSnapshot();
      setRateSnapshot(next);
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    void refreshRates();
  }, []);

  const summary: SpotPortfolioSummary = useMemo(
    () => computeSpotPortfolioSummary(spotState, rateSnapshot),
    [spotState, rateSnapshot]
  );

  const mask = (text: string) => (hideBalances ? '•••••••' : text);
  const isSimulatedPrices = rateSnapshot.source === 'simulated';

  const visibleRows = useMemo(
    () =>
      summary.rows.filter(
        (r) => classFilter === 'all' || r.category === classFilter
      ),
    [summary.rows, classFilter]
  );

  const filteredLedger = useMemo(() => {
    const q = ledgerSearch.trim().toLowerCase();
    return spotState.ledger.filter((tx) => {
      const matchQ =
        !q ||
        tx.id.toLowerCase().includes(q) ||
        tx.asset.toLowerCase().includes(q) ||
        (tx.note?.toLowerCase().includes(q) ?? false) ||
        (tx.customerName?.toLowerCase().includes(q) ?? false);
      const matchType = ledgerType === 'All' || tx.type === ledgerType;
      const matchAsset = ledgerAsset === 'All' || tx.asset === ledgerAsset;
      return matchQ && matchType && matchAsset;
    });
  }, [spotState.ledger, ledgerSearch, ledgerType, ledgerAsset]);

  const openAction = (mode: SpotActionMode, asset: ExchangeAssetCode = 'USD') => {
    setOpAsset(asset);
    setOpToAsset(asset === 'BTC' ? 'USD' : asset === 'USD' ? 'EUR' : 'USD');
    setOpAmount('');
    setOpNote('');
    setOpError('');
    setOpCustomerId(activeCustomers[0]?.id ?? '');
    setOpRecipientId(activeCustomers[1]?.id ?? activeCustomers[0]?.id ?? '');
    setOpKey(`op-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);
    setSubmitting(false);
    setActionModal(mode);
  };

  const convertQuote = useMemo(() => {
    if (actionModal !== 'convert') return null;
    return calculateExchangeQuote({
      from: opAsset,
      to: opToAsset,
      inputAmount: Number(opAmount),
      feePercent,
      snapshot: rateSnapshot,
      availableBalance: spotState.holdings[opAsset]?.available ?? 0,
    });
  }, [actionModal, opAsset, opToAsset, opAmount, feePercent, rateSnapshot, spotState.holdings]);

  const handleSubmitAction = (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || !actionModal) return;
    setOpError('');

    const amt = Number(opAmount);
    if (!Number.isFinite(amt) || amt <= 0) {
      setOpError('Enter an amount greater than zero.');
      return;
    }

    setSubmitting(true);
    let res: { ok: boolean; error?: string } = { ok: false, error: 'Unsupported action.' };

    if (actionModal === 'deposit') {
      res = onDeposit({
        asset: opAsset,
        amount: amt,
        customerId: opCustomerId,
        note: opNote,
        snapshot: rateSnapshot,
        idempotencyKey: opKey,
      });
    } else if (actionModal === 'withdraw') {
      res = onWithdraw({
        asset: opAsset,
        amount: amt,
        customerId: opCustomerId,
        note: opNote,
        snapshot: rateSnapshot,
        idempotencyKey: opKey,
      });
    } else if (actionModal === 'convert') {
      res = onConvert({
        from: opAsset,
        to: opToAsset,
        amount: amt,
        note: opNote,
        snapshot: rateSnapshot,
        idempotencyKey: opKey,
      });
    } else if (actionModal === 'transfer') {
      if (!opCustomerId || !opRecipientId || opCustomerId === opRecipientId) {
        setOpError('Select two different internal customer accounts.');
        setSubmitting(false);
        return;
      }
      res = onTransfer({
        asset: opAsset,
        amount: amt,
        customerId: opCustomerId,
        recipientCustomerId: opRecipientId,
        note: opNote,
        snapshot: rateSnapshot,
        idempotencyKey: opKey,
      });
    }

    setSubmitting(false);
    if (!res.ok) {
      setOpError(res.error ?? 'Operation could not be completed.');
      return;
    }
    setActionModal(null);
  };

  const unrealizedPos = summary.unrealizedChangeUsd >= 0;

  return (
    <div className="space-y-6">
      {/* Portfolio Overview Hero (OKX Spot Wallet style) */}
      <section className="rounded-3xl bg-[#080B09] border border-[#193829] p-5 sm:p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-semibold text-[#DFFF35]">
              {isSimulatedPrices ? 'DEMONSTRATION PRICES' : 'INDICATIVE MARKET RATES'}
            </span>
            <span className="text-[#A7B0A8]" aria-hidden="true">·</span>
            <span className="text-[#A7B0A8]">
              Simulated Spot Wallet · Stored locally
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void refreshRates()}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 px-3 h-8 rounded-full bg-[#10251B] hover:bg-[#193829] border border-[#193829] text-[11px] font-medium text-[#F2F5F1] transition-colors"
            >
              <RefreshCw className={`w-3 h-3 text-[#DFFF35] ${refreshing ? 'animate-spin' : ''}`} />
              <span>Refresh Rates</span>
            </button>
            {permissions.canResetDemoData && (
              <button
                type="button"
                onClick={() => setResetOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 h-8 rounded-full bg-[#252C27] hover:bg-[#193829] text-[11px] font-medium text-[#A7B0A8] hover:text-[#F2F5F1] transition-colors"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
          <div className="lg:col-span-7 space-y-2">
            <div className="flex items-center gap-2 text-xs text-[#A7B0A8]">
              <span>Total Portfolio Value</span>
              <button
                type="button"
                onClick={() => setHideBalances((v) => !v)}
                aria-label={hideBalances ? 'Show balances' : 'Hide balances'}
                className="text-[#A7B0A8] hover:text-[#F2F5F1]"
              >
                {hideBalances ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              </button>
            </div>
            <div className="flex items-baseline gap-3 flex-wrap">
              <span className="text-[36px] sm:text-[44px] font-display font-bold tracking-tight text-[#F2F5F1] tabular-nums leading-none">
                {mask(fmtUsd(summary.totalUsd))}
              </span>
              <span className="text-sm font-mono text-[#A7B0A8] tabular-nums">
                {mask(fmtKhr(summary.totalKhr))}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs pt-1 tabular-nums">
              <span>
                <span className="text-[#A7B0A8]">Unrealized: </span>
                <strong className={unrealizedPos ? 'text-[#DFFF35]' : 'text-[#F6465D]'}>
                  {hideBalances
                    ? '••••'
                    : `${unrealizedPos ? '+' : ''}${fmtUsd(summary.unrealizedChangeUsd)} (${unrealizedPos ? '+' : ''}${summary.unrealizedChangePct.toFixed(2)}%)`}
                </strong>
              </span>
              <span className="text-[#A7B0A8]" aria-hidden="true">·</span>
              <span>
                <span className="text-[#A7B0A8]">Realized P&amp;L: </span>
                <strong className="text-[#F2F5F1]">
                  {hideBalances ? '••••' : fmtUsd(summary.realizedPnlUsd)}
                </strong>
              </span>
            </div>
          </div>

          {/* 4 Primary Wallet Actions */}
          <div className="lg:col-span-5 flex items-start justify-between sm:justify-start lg:justify-end gap-4 sm:gap-6">
            {[
              { id: 'deposit' as SpotActionMode, label: 'Deposit', icon: ArrowDownLeft },
              { id: 'withdraw' as SpotActionMode, label: 'Withdraw', icon: ArrowUpRight },
              { id: 'convert' as SpotActionMode, label: 'Convert', icon: Repeat },
              { id: 'transfer' as SpotActionMode, label: 'Transfer', icon: ArrowLeftRight },
            ].map((act) => {
              const Icon = act.icon;
              return (
                <button
                  key={act.id}
                  type="button"
                  disabled={!permissions.canExecuteTransaction}
                  onClick={() => openAction(act.id, 'USD')}
                  className="flex flex-col items-center gap-2 group disabled:opacity-35 disabled:cursor-not-allowed"
                >
                  <div className="w-13 h-13 rounded-full bg-[#DFFF35] group-hover:bg-[#B8D629] text-[#080B09] flex items-center justify-center transition-colors">
                    <Icon className="w-5 h-5 stroke-[2.2]" />
                  </div>
                  <span className="text-xs font-medium text-[#F2F5F1] whitespace-nowrap">
                    {act.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Summary Strip: Available / Locked / Assets Held / Allocation */}
        <div className="rounded-2xl bg-[#10251B] border border-[#193829] grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#193829] overflow-hidden">
          <div className="p-4">
            <div className="text-[11px] text-[#A7B0A8]">Available Balance</div>
            <div className="mt-1 text-base font-mono font-bold text-[#F2F5F1] tabular-nums">
              {mask(fmtUsd(summary.availableUsd))}
            </div>
          </div>
          <div className="p-4">
            <div className="text-[11px] text-[#A7B0A8]">Locked Balance</div>
            <div className="mt-1 text-base font-mono font-bold text-[#A7B0A8] tabular-nums">
              {mask(fmtUsd(summary.lockedUsd))}
            </div>
          </div>
          <div className="p-4">
            <div className="text-[11px] text-[#A7B0A8]">Total Assets Held</div>
            <div className="mt-1 text-base font-mono font-bold text-[#DFFF35] tabular-nums">
              {summary.heldAssetsCount} / {ALL_EXCHANGE_ASSETS.length}
            </div>
          </div>
          <div className="p-4">
            <div className="text-[11px] text-[#A7B0A8]">Allocation (Fiat / Crypto)</div>
            <div className="mt-1 text-base font-mono font-bold text-[#F2F5F1] tabular-nums">
              {summary.fiatPct}% / {summary.cryptoPct}%
            </div>
          </div>
        </div>
      </section>

      {/* Workspace Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Spot Wallet views"
          className="flex items-center gap-1 p-1 rounded-full bg-[#10251B] border border-[#193829] overflow-x-auto no-scrollbar max-w-full"
        >
          {[
            { id: 'wallets' as const, label: 'Wallets', icon: Briefcase },
            { id: 'ledger' as const, label: `Ledger (${spotState.ledger.length})`, icon: History },
            { id: 'analytics' as const, label: 'Analytics', icon: BarChart3 },
            { id: 'chart' as const, label: 'Market Chart', icon: LineChart },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = innerTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setInnerTab(tab.id)}
                className={`inline-flex items-center gap-2 px-4 h-9 rounded-full text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#DFFF35] text-[#080B09]'
                    : 'text-[#A7B0A8] hover:text-[#F2F5F1]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onOpenExchange}
          className="inline-flex items-center gap-1.5 px-4 h-9 rounded-full bg-[#193829] hover:bg-[#DFFF35] text-xs font-semibold text-[#DFFF35] hover:text-[#080B09] transition-colors whitespace-nowrap"
        >
          <Repeat className="w-3.5 h-3.5" />
          <span>Open VEXX Exchange</span>
        </button>
      </div>

      {/* Tab Content */}
      {innerTab === 'wallets' && (
        <div className="space-y-6">
          {/* Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 rounded-full bg-[#080B09] border border-[#193829]">
              {[
                { id: 'all' as const, label: 'All (10)' },
                { id: 'forex' as const, label: 'Fiat (7)' },
                { id: 'crypto' as const, label: 'Crypto (3)' },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setClassFilter(f.id)}
                  className={`px-3.5 h-8 rounded-full text-xs font-medium transition-colors whitespace-nowrap ${
                    classFilter === f.id
                      ? 'bg-[#193829] text-[#DFFF35] font-semibold'
                      : 'text-[#A7B0A8] hover:text-[#F2F5F1]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1 p-1 rounded-full bg-[#080B09] border border-[#193829]">
              <button
                type="button"
                onClick={() => setWalletLayout('cards')}
                aria-label="Card layout"
                className={`p-1.5 rounded-full ${walletLayout === 'cards' ? 'bg-[#DFFF35] text-[#080B09]' : 'text-[#A7B0A8]'}`}
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setWalletLayout('table')}
                aria-label="Table layout"
                className={`p-1.5 rounded-full ${walletLayout === 'table' ? 'bg-[#DFFF35] text-[#080B09]' : 'text-[#A7B0A8]'}`}
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Individual Asset Wallets */}
          {walletLayout === 'cards' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {visibleRows.map((row) => (
                <div
                  key={row.code}
                  className="rounded-3xl bg-[#080B09] border border-[#193829] hover:border-[#DFFF35]/40 p-5 space-y-4 transition-colors"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-2xl bg-[#10251B] border border-[#193829] text-[#DFFF35] text-xs font-bold font-mono flex items-center justify-center shrink-0">
                        {row.badge}
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-display font-semibold text-[#F2F5F1] truncate">
                          {row.code} Wallet
                        </div>
                        <div className="text-xs text-[#A7B0A8] truncate">
                          {row.name} · {row.symbol}
                        </div>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-xs font-mono font-semibold text-[#DFFF35] tabular-nums">
                        {row.sharePct.toFixed(1)}%
                      </div>
                      <div className="text-[11px] text-[#A7B0A8]">share</div>
                    </div>
                  </div>

                  <div className="space-y-1.5 pt-2 border-t border-[#193829] text-xs">
                    <div className="flex justify-between gap-2">
                      <span className="text-[#A7B0A8]">Available</span>
                      <span className="font-mono font-semibold text-[#F2F5F1] tabular-nums">
                        {mask(formatAssetAmount(row.available, row.code, { includeCode: true }))}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-[#A7B0A8]">Locked</span>
                      <span className="font-mono text-[#A7B0A8] tabular-nums">
                        {mask(formatAssetAmount(row.locked, row.code, { includeCode: true }))}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2 pt-1.5 border-t border-[#193829]/60">
                      <span className="text-[#F2F5F1] font-medium">Total Balance</span>
                      <span className="font-mono font-bold text-[#F2F5F1] tabular-nums">
                        {mask(formatAssetAmount(row.total, row.code, { includeCode: true }))}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2 text-[11px]">
                      <span className="text-[#A7B0A8]">
                        Rate: ${row.rateToUsd >= 1 ? row.rateToUsd.toFixed(2) : row.rateToUsd.toFixed(6)}
                      </span>
                      <span className="font-mono text-[#DFFF35] font-semibold tabular-nums">
                        {mask(fmtUsd(row.usdValue))}
                      </span>
                    </div>
                  </div>

                  {permissions.canExecuteTransaction && (
                    <div className="grid grid-cols-4 gap-1.5 pt-1">
                      {(['deposit', 'withdraw', 'convert', 'transfer'] as SpotActionMode[]).map(
                        (mode) => (
                          <button
                            key={mode}
                            type="button"
                            onClick={() => openAction(mode, row.code)}
                            className="h-8 rounded-full bg-[#10251B] hover:bg-[#193829] border border-[#193829] text-[11px] font-medium text-[#F2F5F1] capitalize transition-colors"
                          >
                            {mode}
                          </button>
                        )
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-3xl bg-[#080B09] border border-[#193829] overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[#193829] bg-[#10251B]/50 text-[#A7B0A8] font-semibold">
                      <th className="py-3 px-4">Asset</th>
                      <th className="py-3 px-4 text-right">Available</th>
                      <th className="py-3 px-4 text-right">Locked</th>
                      <th className="py-3 px-4 text-right">Total</th>
                      <th className="py-3 px-4 text-right">Rate (USD)</th>
                      <th className="py-3 px-4 text-right">Est. Value</th>
                      <th className="py-3 px-4 text-right">%</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#193829]/70">
                    {visibleRows.map((row) => (
                      <tr key={row.code} className="hover:bg-[#10251B]/50">
                        <td className="py-3 px-4 whitespace-nowrap">
                          <div className="flex items-center gap-2.5">
                            <span className="w-8 h-8 rounded-xl bg-[#10251B] border border-[#193829] text-[#DFFF35] font-mono text-[11px] font-bold flex items-center justify-center shrink-0">
                              {row.badge}
                            </span>
                            <div>
                              <div className="font-semibold text-[#F2F5F1]">{row.code}</div>
                              <div className="text-[11px] text-[#A7B0A8]">{row.name}</div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-[#F2F5F1] tabular-nums whitespace-nowrap">
                          {mask(formatAssetAmount(row.available, row.code))}
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-[#A7B0A8] tabular-nums whitespace-nowrap">
                          {mask(formatAssetAmount(row.locked, row.code))}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-semibold text-[#F2F5F1] tabular-nums whitespace-nowrap">
                          {mask(formatAssetAmount(row.total, row.code))}
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-[#A7B0A8] tabular-nums whitespace-nowrap">
                          ${row.rateToUsd >= 1 ? row.rateToUsd.toFixed(2) : row.rateToUsd.toFixed(6)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-semibold text-[#DFFF35] tabular-nums whitespace-nowrap">
                          {mask(fmtUsd(row.usdValue))}
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-[#A7B0A8] tabular-nums whitespace-nowrap">
                          {row.sharePct.toFixed(1)}%
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          {permissions.canExecuteTransaction && (
                            <div className="inline-flex gap-1">
                              <button
                                type="button"
                                onClick={() => openAction('deposit', row.code)}
                                className="px-2.5 h-7 rounded-full bg-[#10251B] hover:bg-[#193829] text-[11px] text-[#DFFF35]"
                              >
                                Deposit
                              </button>
                              <button
                                type="button"
                                onClick={() => openAction('convert', row.code)}
                                className="px-2.5 h-7 rounded-full bg-[#252C27] hover:bg-[#193829] text-[11px] text-[#F2F5F1]"
                              >
                                Convert
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Recent Wallet Transactions */}
          <section className="rounded-3xl bg-[#080B09] border border-[#193829] p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-display font-semibold text-[#F2F5F1]">
                Recent Wallet Transactions
              </h3>
              <button
                type="button"
                onClick={() => setInnerTab('ledger')}
                className="text-xs font-medium text-[#DFFF35] hover:opacity-80"
              >
                View full ledger
              </button>
            </div>
            <div className="divide-y divide-[#193829]/70">
              {spotState.ledger.slice(0, 5).map((tx) => (
                <button
                  key={tx.id}
                  type="button"
                  onClick={() => setSelectedTx(tx)}
                  className="w-full py-3 flex items-center justify-between gap-3 text-left hover:bg-[#10251B]/50 px-2 rounded-xl transition-colors"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#F2F5F1] truncate">
                      {tx.type} · {tx.asset}
                      {tx.counterAsset ? ` ↔ ${tx.counterAsset}` : ''}
                    </div>
                    <div className="text-[11px] text-[#A7B0A8] font-mono truncate mt-0.5">
                      {tx.id} · {fmtDateTime(tx.timestamp)}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div
                      className={`text-xs font-mono font-semibold tabular-nums ${
                        tx.direction === 'in' ? 'text-[#DFFF35]' : 'text-[#F2F5F1]'
                      }`}
                    >
                      {tx.direction === 'in' ? '+' : '−'}
                      {formatAssetAmount(tx.amount, tx.asset, { includeCode: true })}
                    </div>
                    <div className="text-[10px] text-[#A7B0A8]">{tx.status}</div>
                  </div>
                </button>
              ))}
            </div>
          </section>
        </div>
      )}

      {innerTab === 'ledger' && (
        <section className="rounded-3xl bg-[#080B09] border border-[#193829] overflow-hidden">
          <div className="p-4 border-b border-[#193829] bg-[#10251B]/40 flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#A7B0A8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <label htmlFor="spot-ledger-search" className="sr-only">
                Search wallet transactions
              </label>
              <input
                id="spot-ledger-search"
                type="text"
                value={ledgerSearch}
                onChange={(e) => setLedgerSearch(e.target.value)}
                placeholder="Search ID, asset, customer, or note..."
                className="w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-[#080B09] border border-[#252C27] text-[#F2F5F1]"
              />
            </div>
            <div className="flex gap-2">
              <select
                aria-label="Filter by transaction category"
                value={ledgerType}
                onChange={(e) => setLedgerType(e.target.value as 'All' | SpotWalletTxType)}
                className="px-3 py-2 text-xs rounded-xl bg-[#080B09] border border-[#252C27] text-[#F2F5F1]"
              >
                <option value="All">All Types</option>
                <option value="Deposit">Deposit</option>
                <option value="Withdrawal">Withdrawal</option>
                <option value="Convert">Convert</option>
                <option value="Internal Transfer">Internal Transfer</option>
                <option value="Exchange Fee">Exchange Fee</option>
              </select>
              <select
                aria-label="Filter by asset"
                value={ledgerAsset}
                onChange={(e) => setLedgerAsset(e.target.value as 'All' | ExchangeAssetCode)}
                className="px-3 py-2 text-xs rounded-xl bg-[#080B09] border border-[#252C27] text-[#F2F5F1]"
              >
                <option value="All">All Assets</option>
                {ALL_EXCHANGE_ASSETS.map((code) => (
                  <option key={code} value={code}>
                    {code}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#193829] bg-[#10251B]/50 text-[#A7B0A8] font-semibold">
                  <th className="py-3 px-4 whitespace-nowrap">Transaction ID</th>
                  <th className="py-3 px-4 whitespace-nowrap">Date &amp; Time</th>
                  <th className="py-3 px-4 whitespace-nowrap">Asset</th>
                  <th className="py-3 px-4 whitespace-nowrap">Type</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Amount</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Rate</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Fee</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Prev Balance</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Updated Balance</th>
                  <th className="py-3 px-4 whitespace-nowrap">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#193829]/70">
                {filteredLedger.map((tx) => (
                  <tr
                    key={tx.id}
                    onClick={() => setSelectedTx(tx)}
                    className="hover:bg-[#10251B]/60 cursor-pointer"
                  >
                    <td className="py-3 px-4 font-mono font-semibold text-[#F2F5F1] whitespace-nowrap">
                      {tx.id}
                    </td>
                    <td className="py-3 px-4 font-mono text-[#A7B0A8] whitespace-nowrap">
                      {fmtDateTime(tx.timestamp)}
                    </td>
                    <td className="py-3 px-4 font-semibold text-[#F2F5F1] whitespace-nowrap">
                      {tx.asset}
                    </td>
                    <td className="py-3 px-4 text-[#F2F5F1] whitespace-nowrap">{tx.type}</td>
                    <td
                      className={`py-3 px-4 text-right font-mono font-semibold tabular-nums whitespace-nowrap ${
                        tx.direction === 'in' ? 'text-[#DFFF35]' : 'text-[#F2F5F1]'
                      }`}
                    >
                      {tx.direction === 'in' ? '+' : '−'}
                      {formatAssetAmount(tx.amount, tx.asset)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-[#A7B0A8] tabular-nums whitespace-nowrap">
                      {tx.exchangeRate ? formatExchangeRate(tx.exchangeRate, tx.counterAsset ?? tx.asset) : '—'}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-[#A7B0A8] tabular-nums whitespace-nowrap">
                      {tx.fee ? formatAssetAmount(tx.fee, tx.type === 'Exchange Fee' ? tx.asset : tx.counterAsset ?? tx.asset) : '—'}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-[#A7B0A8] tabular-nums whitespace-nowrap">
                      {formatAssetAmount(tx.previousBalance, tx.asset)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-[#F2F5F1] tabular-nums whitespace-nowrap">
                      {formatAssetAmount(tx.updatedBalance, tx.asset)}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap text-[#DFFF35] font-semibold">
                      {tx.status}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {innerTab === 'analytics' && (
        <SpotWalletAnalytics
          summary={summary}
          portfolioHistory={spotState.portfolioHistory}
          ledger={spotState.ledger}
          isSimulatedPrices={isSimulatedPrices}
        />
      )}

      {innerTab === 'chart' && (
        <TradingViewChart activeSymbol={tvSymbol} onChangeSymbol={setTvSymbol} />
      )}

      {/* Atomic Operation Modal (Deposit / Withdraw / Convert / Internal Transfer) */}
      {actionModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Spot Wallet ${actionModal}`}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setActionModal(null)}
        >
          <form
            onSubmit={handleSubmitAction}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl bg-[#10251B] border border-[#193829] p-6 space-y-4 shadow-2xl animate-modal-in"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-[11px] font-semibold text-[#DFFF35]">
                  SIMULATED SPOT OPERATION
                </div>
                <h3 className="text-lg font-display font-semibold text-[#F2F5F1] capitalize mt-0.5">
                  {actionModal} Asset
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActionModal(null)}
                aria-label="Close wallet dialog"
                className="w-8 h-8 rounded-full bg-[#080B09] text-[#A7B0A8] hover:text-[#F2F5F1] flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {opError && (
              <div className="p-3 rounded-xl bg-[#F6465D]/15 border border-[#F6465D]/35 text-xs text-[#F6465D]">
                {opError}
              </div>
            )}

            <div className="space-y-3 text-xs">
              <div>
                <div className="flex justify-between mb-1">
                  <label htmlFor="spot-op-asset" className="text-[#F2F5F1] font-medium">
                    {actionModal === 'convert' ? 'From Asset' : 'Asset Wallet'}
                  </label>
                  <span className="font-mono text-[#DFFF35] tabular-nums">
                    Avail: {formatAssetAmount(spotState.holdings[opAsset]?.available ?? 0, opAsset, { includeCode: true })}
                  </span>
                </div>
                <select
                  id="spot-op-asset"
                  value={opAsset}
                  onChange={(e) => {
                    const next = e.target.value as ExchangeAssetCode;
                    setOpAsset(next);
                    if (next === opToAsset) {
                      setOpToAsset(next === 'USD' ? 'EUR' : 'USD');
                    }
                  }}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#080B09] border border-[#252C27] text-sm text-[#F2F5F1]"
                >
                  {ALL_EXCHANGE_ASSETS.map((code) => (
                    <option key={code} value={code}>
                      {code} · {EXCHANGE_ASSET_META[code].name}
                    </option>
                  ))}
                </select>
              </div>

              {actionModal === 'convert' && (
                <div>
                  <label htmlFor="spot-op-to" className="block text-[#F2F5F1] font-medium mb-1">
                    To Asset
                  </label>
                  <select
                    id="spot-op-to"
                    value={opToAsset}
                    onChange={(e) => setOpToAsset(e.target.value as ExchangeAssetCode)}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#080B09] border border-[#252C27] text-sm text-[#F2F5F1]"
                  >
                    {ALL_EXCHANGE_ASSETS.filter((c) => c !== opAsset).map((code) => (
                      <option key={code} value={code}>
                        {code} · {EXCHANGE_ASSET_META[code].name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <div className="flex justify-between mb-1">
                  <label htmlFor="spot-op-amt" className="text-[#F2F5F1] font-medium">
                    Amount ({opAsset})
                  </label>
                  {actionModal !== 'deposit' && (
                    <button
                      type="button"
                      onClick={() =>
                        setOpAmount(String(spotState.holdings[opAsset]?.available ?? 0))
                      }
                      className="text-[#DFFF35] font-semibold"
                    >
                      Max
                    </button>
                  )}
                </div>
                <input
                  id="spot-op-amt"
                  type="number"
                  min="0"
                  step="any"
                  required
                  value={opAmount}
                  onChange={(e) => setOpAmount(e.target.value)}
                  placeholder="0.00"
                  className="w-full px-3 py-2.5 rounded-xl bg-[#080B09] border border-[#252C27] font-mono text-base text-[#F2F5F1]"
                />
              </div>

              {(actionModal === 'deposit' ||
                actionModal === 'withdraw' ||
                actionModal === 'transfer') &&
                activeCustomers.length > 0 && (
                  <div>
                    <label htmlFor="spot-op-cust" className="block text-[#F2F5F1] font-medium mb-1">
                      {actionModal === 'transfer' ? 'From Customer Account' : 'Linked Customer Account'}
                    </label>
                    <select
                      id="spot-op-cust"
                      value={opCustomerId}
                      onChange={(e) => setOpCustomerId(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-[#080B09] border border-[#252C27] text-[#F2F5F1]"
                    >
                      {activeCustomers.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.fullName} ({c.accountNumber})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

              {actionModal === 'transfer' && activeCustomers.length > 1 && (
                <div>
                  <label htmlFor="spot-op-recip" className="block text-[#F2F5F1] font-medium mb-1">
                    Recipient Customer Account
                  </label>
                  <select
                    id="spot-op-recip"
                    value={opRecipientId}
                    onChange={(e) => setOpRecipientId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#080B09] border border-[#252C27] text-[#F2F5F1]"
                  >
                    {activeCustomers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.fullName} ({c.accountNumber})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {actionModal === 'convert' && convertQuote?.valid && (
                <div className="p-3.5 rounded-2xl bg-[#080B09] border border-[#193829] space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-[#A7B0A8]">Rate</span>
                    <span className="font-mono text-[#F2F5F1] tabular-nums">
                      1 {opAsset} = {formatExchangeRate(convertQuote.exchangeRate, opToAsset)} {opToAsset}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#A7B0A8]">Fee ({convertQuote.feePercent.toFixed(2)}%)</span>
                    <span className="font-mono text-[#B8D629] tabular-nums">
                      −{formatAssetAmount(convertQuote.feeAmount, opAsset, { includeCode: true })}
                    </span>
                  </div>
                  <div className="flex justify-between pt-1.5 border-t border-[#193829] font-semibold">
                    <span className="text-[#F2F5F1]">You Receive</span>
                    <span className="font-mono text-[#DFFF35] tabular-nums">
                      {formatAssetAmount(convertQuote.finalAmountReceived, opToAsset, { includeCode: true })}
                    </span>
                  </div>
                </div>
              )}

              <div>
                <label htmlFor="spot-op-note" className="block text-[#A7B0A8] mb-1">
                  Memo (optional)
                </label>
                <input
                  id="spot-op-note"
                  type="text"
                  value={opNote}
                  onChange={(e) => setOpNote(e.target.value)}
                  placeholder="Optional reference note"
                  className="w-full px-3 py-2 rounded-xl bg-[#080B09] border border-[#252C27] text-[#F2F5F1]"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setActionModal(null)}
                className="px-4 h-10 rounded-full bg-[#252C27] text-xs font-semibold text-[#F2F5F1]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 h-10 rounded-full bg-[#DFFF35] hover:bg-[#B8D629] text-xs font-bold text-[#080B09] capitalize disabled:opacity-50"
              >
                Confirm {actionModal}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Ledger Receipt Drawer */}
      {selectedTx && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Wallet receipt ${selectedTx.id}`}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex justify-end"
          onClick={() => setSelectedTx(null)}
        >
          <div
            className="w-full max-w-md bg-[#080B09] border-l border-[#193829] h-full overflow-y-auto p-6 flex flex-col justify-between"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-5">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-xs font-mono text-[#DFFF35]">{selectedTx.id}</span>
                  <h3 className="text-lg font-display font-bold text-[#F2F5F1] mt-1">
                    {selectedTx.type} · {selectedTx.asset}
                  </h3>
                  <div className="text-xs text-[#A7B0A8]">{fmtDateTime(selectedTx.timestamp)}</div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedTx(null)}
                  aria-label="Close receipt"
                  className="w-8 h-8 rounded-full bg-[#10251B] text-[#A7B0A8] flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="rounded-2xl bg-[#10251B] border border-[#193829] p-4">
                <div className="text-xs text-[#A7B0A8]">Amount</div>
                <div className="text-2xl font-mono font-bold text-[#DFFF35] tabular-nums mt-1">
                  {selectedTx.direction === 'in' ? '+' : '−'}
                  {formatAssetAmount(selectedTx.amount, selectedTx.asset, { includeCode: true })}
                </div>
              </div>

              <div className="divide-y divide-[#193829] text-xs">
                <div className="py-2.5 flex justify-between">
                  <span className="text-[#A7B0A8]">Previous Balance</span>
                  <span className="font-mono text-[#F2F5F1] tabular-nums">
                    {formatAssetAmount(selectedTx.previousBalance, selectedTx.asset, { includeCode: true })}
                  </span>
                </div>
                <div className="py-2.5 flex justify-between">
                  <span className="text-[#A7B0A8]">Updated Balance</span>
                  <span className="font-mono text-[#F2F5F1] tabular-nums">
                    {formatAssetAmount(selectedTx.updatedBalance, selectedTx.asset, { includeCode: true })}
                  </span>
                </div>
                <div className="py-2.5 flex justify-between">
                  <span className="text-[#A7B0A8]">Status</span>
                  <span className="font-semibold text-[#DFFF35]">{selectedTx.status}</span>
                </div>
                {selectedTx.note && (
                  <div className="py-2.5 flex justify-between gap-4">
                    <span className="text-[#A7B0A8]">Note</span>
                    <span className="text-[#F2F5F1] text-right">{selectedTx.note}</span>
                  </div>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSelectedTx(null)}
              className="mt-6 w-full h-11 rounded-full bg-[#DFFF35] text-[#080B09] text-xs font-bold"
            >
              Close Receipt
            </button>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={resetOpen}
        title="Reset Spot Wallet?"
        description="Restores all 10 fiat and crypto demonstration wallet balances, locked reserves, and transaction ledger entries back to default seed values."
        confirmLabel="Reset Wallet"
        onCancel={() => setResetOpen(false)}
        onConfirm={() => {
          onResetWallet();
          setResetOpen(false);
        }}
      />
    </div>
  );
}
