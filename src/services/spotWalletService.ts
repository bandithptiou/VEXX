import {
  ExchangeAssetCode,
  ExchangeQuoteResult,
  ExchangeRateSnapshot,
  ExchangeWalletBalances,
} from '../types/exchange';
import {
  PortfolioHistoryPoint,
  SpotAssetSummaryRow,
  SpotHoldingsMap,
  SpotPortfolioSummary,
  SpotWalletState,
  SpotWalletTransaction,
} from '../types/spotWallet';
import {
  ALL_EXCHANGE_ASSETS,
  EXCHANGE_ASSET_META,
  createSimulatedRateSnapshot,
  formatAssetAmount,
  getCrossRate,
  roundForAsset,
} from './exchangeService';

export const SPOT_WALLET_STORAGE_KEY = 'vexx_spot_wallet_demo_state_v1';

/** Crisp ISO-style flag/emblem labels for each supported asset */
export const SPOT_ASSET_BADGES: Record<ExchangeAssetCode, string> = {
  USD: 'US',
  KHR: 'KH',
  GBP: 'GB',
  EUR: 'EU',
  THB: 'TH',
  JPY: 'JP',
  SGD: 'SG',
  BTC: '₿',
  ETH: 'Ξ',
  USDT: '₮',
};

/** Simulated 24h indicative move percentages (clearly labeled as demonstration data) */
const DEMO_24H_CHANGE_PCT: Record<ExchangeAssetCode, number> = {
  USD: 0,
  KHR: -0.04,
  GBP: 0.28,
  EUR: 0.14,
  THB: -0.18,
  JPY: -0.42,
  SGD: 0.11,
  BTC: 2.65,
  ETH: 1.84,
  USDT: 0.01,
};

function makeTxId(seq: number, date = new Date()): string {
  const datePart = date.toISOString().slice(0, 10).replace(/-/g, '');
  return `SW-${datePart}-${String(seq).padStart(3, '0')}`;
}

export function extractAvailableWalletMap(
  holdings: SpotHoldingsMap
): ExchangeWalletBalances {
  const map = {} as ExchangeWalletBalances;
  for (const code of ALL_EXCHANGE_ASSETS) {
    map[code] = holdings[code]?.available ?? 0;
  }
  return map;
}

export function computeSpotPortfolioSummary(
  state: SpotWalletState,
  snapshot: ExchangeRateSnapshot
): SpotPortfolioSummary {
  const khrPerUsd = snapshot.unitsPerUsd.KHR > 0 ? snapshot.unitsPerUsd.KHR : 4060;

  const rawRows = ALL_EXCHANGE_ASSETS.map((code) => {
    const h = state.holdings[code] ?? { available: 0, locked: 0 };
    const total = roundForAsset(h.available + h.locked, code);
    const rateToUsd = getCrossRate(code, 'USD', snapshot) ?? 0;
    const usdValue = total * rateToUsd;
    const availableUsd = h.available * rateToUsd;
    const lockedUsd = h.locked * rateToUsd;
    const meta = EXCHANGE_ASSET_META[code];

    return {
      code,
      name: meta.name,
      symbol: meta.symbol,
      badge: SPOT_ASSET_BADGES[code],
      category: meta.category,
      available: h.available,
      locked: h.locked,
      total,
      rateToUsd,
      usdValue,
      availableUsd,
      lockedUsd,
      sharePct: 0,
      changePct24h: DEMO_24H_CHANGE_PCT[code],
    };
  });

  const totalUsd = rawRows.reduce((s, r) => s + r.usdValue, 0);
  const availableUsd = rawRows.reduce((s, r) => s + r.availableUsd, 0);
  const lockedUsd = rawRows.reduce((s, r) => s + r.lockedUsd, 0);
  const fiatUsd = rawRows
    .filter((r) => r.category === 'forex')
    .reduce((s, r) => s + r.usdValue, 0);
  const cryptoUsd = rawRows
    .filter((r) => r.category === 'crypto')
    .reduce((s, r) => s + r.usdValue, 0);

  const rows: SpotAssetSummaryRow[] = rawRows
    .map((r) => ({
      code: r.code,
      name: r.name,
      symbol: r.symbol,
      badge: r.badge,
      category: r.category,
      available: r.available,
      locked: r.locked,
      total: r.total,
      rateToUsd: r.rateToUsd,
      usdValue: Number(r.usdValue.toFixed(2)),
      sharePct: totalUsd > 0 ? Number(((r.usdValue / totalUsd) * 100).toFixed(2)) : 0,
      changePct24h: r.changePct24h,
    }))
    .sort((a, b) => b.usdValue - a.usdValue);

  const unrealizedChangeUsd = Number((totalUsd - state.baselineCostUsd).toFixed(2));
  const unrealizedChangePct =
    state.baselineCostUsd > 0
      ? Number(((unrealizedChangeUsd / state.baselineCostUsd) * 100).toFixed(2))
      : 0;

  return {
    totalUsd: Number(totalUsd.toFixed(2)),
    totalKhr: Math.round(totalUsd * khrPerUsd),
    availableUsd: Number(availableUsd.toFixed(2)),
    lockedUsd: Number(lockedUsd.toFixed(2)),
    fiatUsd: Number(fiatUsd.toFixed(2)),
    cryptoUsd: Number(cryptoUsd.toFixed(2)),
    fiatPct: totalUsd > 0 ? Number(((fiatUsd / totalUsd) * 100).toFixed(1)) : 0,
    cryptoPct: totalUsd > 0 ? Number(((cryptoUsd / totalUsd) * 100).toFixed(1)) : 0,
    heldAssetsCount: rows.filter((r) => r.total > 0).length,
    unrealizedChangeUsd,
    unrealizedChangePct,
    realizedPnlUsd: Number(state.realizedPnlUsd.toFixed(2)),
    rows,
  };
}

function appendHistoryPoint(
  state: SpotWalletState,
  holdings: SpotHoldingsMap,
  snapshot: ExchangeRateSnapshot
): PortfolioHistoryPoint[] {
  const summary = computeSpotPortfolioSummary({ ...state, holdings }, snapshot);
  const now = new Date();
  const dateStr = now.toISOString().slice(0, 10);
  const label = now.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const nextPoint: PortfolioHistoryPoint = {
    date: dateStr,
    label,
    totalUsd: Math.round(summary.totalUsd),
    fiatUsd: Math.round(summary.fiatUsd),
    cryptoUsd: Math.round(summary.cryptoUsd),
  };

  const existing = state.portfolioHistory.slice();
  if (existing.length > 0 && existing[existing.length - 1].date === dateStr) {
    existing[existing.length - 1] = nextPoint;
    return existing;
  }
  return [...existing.slice(-11), nextPoint];
}

function hasDuplicateKey(state: SpotWalletState, key?: string): boolean {
  if (!key) return false;
  return state.processedKeys.includes(key);
}

function recordKey(state: SpotWalletState, key?: string): string[] {
  if (!key) return state.processedKeys;
  return [...state.processedKeys.slice(-99), key];
}

export interface SpotOpResult {
  ok: boolean;
  error?: string;
  state?: SpotWalletState;
  transactions?: SpotWalletTransaction[];
}

export function executeSpotDeposit(
  state: SpotWalletState,
  params: {
    asset: ExchangeAssetCode;
    amount: number;
    snapshot: ExchangeRateSnapshot;
    customerName?: string;
    note?: string;
    idempotencyKey?: string;
  }
): SpotOpResult {
  const { asset, amount, snapshot, customerName, note, idempotencyKey } = params;
  if (hasDuplicateKey(state, idempotencyKey)) {
    return { ok: false, error: 'Duplicate transaction prevented.' };
  }
  if (!Number.isFinite(amount) || amount <= 0) {
    return { ok: false, error: 'Deposit amount must be greater than zero.' };
  }

  const roundedAmt = roundForAsset(amount, asset);
  if (roundedAmt <= 0) {
    return { ok: false, error: `Amount is below minimum precision for ${asset}.` };
  }

  const prevBal = state.holdings[asset]?.available ?? 0;
  const nextBal = roundForAsset(prevBal + roundedAmt, asset);
  const toUsd = getCrossRate(asset, 'USD', snapshot) ?? 1;
  const usdNotional = Number((roundedAmt * toUsd).toFixed(2));

  const nextHoldings: SpotHoldingsMap = {
    ...state.holdings,
    [asset]: {
      available: nextBal,
      locked: state.holdings[asset]?.locked ?? 0,
    },
  };

  const now = new Date();
  const tx: SpotWalletTransaction = {
    id: makeTxId(state.ledger.length + 1, now),
    idempotencyKey,
    timestamp: now.toISOString(),
    asset,
    type: 'Deposit',
    amount: roundedAmt,
    direction: 'in',
    previousBalance: prevBal,
    updatedBalance: nextBal,
    usdNotional,
    rateSource: snapshot.source,
    customerName,
    note: note?.trim() || `Demo deposit to ${asset} Spot Wallet`,
    status: 'Simulated',
  };

  return {
    ok: true,
    transactions: [tx],
    state: {
      ...state,
      holdings: nextHoldings,
      ledger: [tx, ...state.ledger],
      portfolioHistory: appendHistoryPoint(state, nextHoldings, snapshot),
      baselineCostUsd: Number((state.baselineCostUsd + usdNotional).toFixed(2)),
      processedKeys: recordKey(state, idempotencyKey),
      lastUpdated: now.toISOString(),
    },
  };
}

export function executeSpotWithdraw(
  state: SpotWalletState,
  params: {
    asset: ExchangeAssetCode;
    amount: number;
    snapshot: ExchangeRateSnapshot;
    customerName?: string;
    note?: string;
    idempotencyKey?: string;
  }
): SpotOpResult {
  const { asset, amount, snapshot, customerName, note, idempotencyKey } = params;
  if (hasDuplicateKey(state, idempotencyKey)) {
    return { ok: false, error: 'Duplicate transaction prevented.' };
  }
  if (!Number.isFinite(amount) || amount <= 0) {
    return { ok: false, error: 'Withdrawal amount must be greater than zero.' };
  }

  const roundedAmt = roundForAsset(amount, asset);
  if (roundedAmt <= 0) {
    return { ok: false, error: `Amount is below minimum precision for ${asset}.` };
  }

  const prevBal = state.holdings[asset]?.available ?? 0;
  if (roundedAmt > prevBal + 1e-10) {
    return {
      ok: false,
      error: `Insufficient available ${asset} balance (${formatAssetAmount(prevBal, asset, { includeCode: true })} available).`,
    };
  }

  const nextBal = Math.max(0, roundForAsset(prevBal - roundedAmt, asset));
  const toUsd = getCrossRate(asset, 'USD', snapshot) ?? 1;
  const usdNotional = Number((roundedAmt * toUsd).toFixed(2));

  const nextHoldings: SpotHoldingsMap = {
    ...state.holdings,
    [asset]: {
      available: nextBal,
      locked: state.holdings[asset]?.locked ?? 0,
    },
  };

  const now = new Date();
  const tx: SpotWalletTransaction = {
    id: makeTxId(state.ledger.length + 1, now),
    idempotencyKey,
    timestamp: now.toISOString(),
    asset,
    type: 'Withdrawal',
    amount: roundedAmt,
    direction: 'out',
    previousBalance: prevBal,
    updatedBalance: nextBal,
    usdNotional,
    rateSource: snapshot.source,
    customerName,
    note: note?.trim() || `Demo withdrawal from ${asset} Spot Wallet`,
    status: 'Simulated',
  };

  return {
    ok: true,
    transactions: [tx],
    state: {
      ...state,
      holdings: nextHoldings,
      ledger: [tx, ...state.ledger],
      portfolioHistory: appendHistoryPoint(state, nextHoldings, snapshot),
      baselineCostUsd: Math.max(0, Number((state.baselineCostUsd - usdNotional).toFixed(2))),
      processedKeys: recordKey(state, idempotencyKey),
      lastUpdated: now.toISOString(),
    },
  };
}

/**
 * Atomic Convert Operation:
 * Either deducts source asset + records fee + credits destination asset + writes all ledger records,
 * OR aborts cleanly with zero state mutation.
 */
export function executeSpotConvertAtomic(
  state: SpotWalletState,
  quote: ExchangeQuoteResult,
  snapshot: ExchangeRateSnapshot,
  note?: string,
  idempotencyKey?: string
): SpotOpResult {
  if (hasDuplicateKey(state, idempotencyKey)) {
    return { ok: false, error: 'Duplicate exchange execution prevented.' };
  }
  if (!quote.valid) {
    return { ok: false, error: quote.error ?? 'Invalid conversion quote.' };
  }
  if (!Number.isFinite(quote.exchangeRate) || quote.exchangeRate <= 0) {
    return { ok: false, error: 'Invalid exchange rate.' };
  }

  const prevFrom = state.holdings[quote.from]?.available ?? 0;
  const prevTo = state.holdings[quote.to]?.available ?? 0;

  if (quote.inputAmount > prevFrom + 1e-10) {
    return {
      ok: false,
      error: `Insufficient available ${quote.from} balance (${formatAssetAmount(prevFrom, quote.from, { includeCode: true })} available).`,
    };
  }

  const netFromOut = roundForAsset(quote.inputAmount - quote.feeAmount, quote.from);
  const afterPrincipalOut = Math.max(0, roundForAsset(prevFrom - netFromOut, quote.from));
  const finalFrom = Math.max(0, roundForAsset(prevFrom - quote.inputAmount, quote.from));
  const finalTo = roundForAsset(prevTo + quote.finalAmountReceived, quote.to);

  if (finalFrom < 0 || !Number.isFinite(finalTo)) {
    return { ok: false, error: 'Atomic balance verification failed. No changes made.' };
  }

  const nextHoldings: SpotHoldingsMap = {
    ...state.holdings,
    [quote.from]: {
      available: finalFrom,
      locked: state.holdings[quote.from]?.locked ?? 0,
    },
    [quote.to]: {
      available: finalTo,
      locked: state.holdings[quote.to]?.locked ?? 0,
    },
  };

  const now = new Date();
  const baseSeq = state.ledger.length;
  const memo = note?.trim() || `Convert ${quote.from} → ${quote.to}`;

  const outTx: SpotWalletTransaction = {
    id: makeTxId(baseSeq + 1, now),
    idempotencyKey,
    timestamp: now.toISOString(),
    asset: quote.from,
    type: 'Convert',
    amount: netFromOut,
    direction: 'out',
    exchangeRate: quote.exchangeRate,
    fee: quote.feeAmount,
    counterAsset: quote.to,
    counterAmount: quote.finalAmountReceived,
    previousBalance: prevFrom,
    updatedBalance: afterPrincipalOut,
    usdNotional: Number((quote.usdNotional - quote.feeValueUsd).toFixed(2)),
    rateSource: quote.source,
    note: memo,
    status: quote.source === 'provider' ? 'Completed' : 'Simulated',
  };

  const feeTx: SpotWalletTransaction | null =
    quote.feeAmount > 0
      ? {
          id: makeTxId(baseSeq + 2, now),
          timestamp: now.toISOString(),
          asset: quote.from,
          type: 'Exchange Fee',
          amount: quote.feeAmount,
          direction: 'out',
          exchangeRate: quote.exchangeRate,
          fee: quote.feeAmount,
          counterAsset: quote.to,
          previousBalance: afterPrincipalOut,
          updatedBalance: finalFrom,
          usdNotional: quote.feeValueUsd,
          rateSource: quote.source,
          note: `${quote.feePercent.toFixed(2)}% fee on ${quote.from} → ${quote.to}`,
          status: quote.source === 'provider' ? 'Completed' : 'Simulated',
        }
      : null;

  const inTx: SpotWalletTransaction = {
    id: makeTxId(baseSeq + (feeTx ? 3 : 2), now),
    timestamp: now.toISOString(),
    asset: quote.to,
    type: 'Convert',
    amount: quote.finalAmountReceived,
    direction: 'in',
    exchangeRate: quote.exchangeRate,
    fee: quote.feeAmount,
    counterAsset: quote.from,
    counterAmount: quote.inputAmount,
    previousBalance: prevTo,
    updatedBalance: finalTo,
    usdNotional: Number((quote.usdNotional - quote.feeValueUsd).toFixed(2)),
    rateSource: quote.source,
    note: memo,
    status: quote.source === 'provider' ? 'Completed' : 'Simulated',
  };

  const newEntries = feeTx ? [inTx, feeTx, outTx] : [inTx, outTx];

  return {
    ok: true,
    transactions: newEntries,
    state: {
      ...state,
      holdings: nextHoldings,
      ledger: [...newEntries, ...state.ledger],
      portfolioHistory: appendHistoryPoint(state, nextHoldings, snapshot),
      realizedPnlUsd: Number((state.realizedPnlUsd - quote.feeValueUsd).toFixed(2)),
      processedKeys: recordKey(state, idempotencyKey),
      lastUpdated: now.toISOString(),
    },
  };
}

export function executeSpotInternalTransfer(
  state: SpotWalletState,
  params: {
    asset: ExchangeAssetCode;
    amount: number;
    snapshot: ExchangeRateSnapshot;
    customerName: string;
    recipientName: string;
    note?: string;
    idempotencyKey?: string;
  }
): SpotOpResult {
  const { asset, amount, snapshot, customerName, recipientName, note, idempotencyKey } =
    params;
  if (hasDuplicateKey(state, idempotencyKey)) {
    return { ok: false, error: 'Duplicate transfer prevented.' };
  }
  if (!Number.isFinite(amount) || amount <= 0) {
    return { ok: false, error: 'Transfer amount must be greater than zero.' };
  }
  const roundedAmt = roundForAsset(amount, asset);
  const prevBal = state.holdings[asset]?.available ?? 0;
  if (roundedAmt > prevBal + 1e-10) {
    return {
      ok: false,
      error: `Insufficient available ${asset} balance (${formatAssetAmount(prevBal, asset, { includeCode: true })} available).`,
    };
  }

  // Internal customer-to-customer transfer keeps net bank vault liquidity intact while logging account movement
  const toUsd = getCrossRate(asset, 'USD', snapshot) ?? 1;
  const usdNotional = Number((roundedAmt * toUsd).toFixed(2));
  const now = new Date();
  const tx: SpotWalletTransaction = {
    id: makeTxId(state.ledger.length + 1, now),
    idempotencyKey,
    timestamp: now.toISOString(),
    asset,
    type: 'Internal Transfer',
    amount: roundedAmt,
    direction: 'out',
    previousBalance: prevBal,
    updatedBalance: prevBal,
    usdNotional,
    rateSource: snapshot.source,
    customerName,
    recipientName,
    note: note?.trim() || `Internal transfer: ${customerName} → ${recipientName}`,
    status: 'Simulated',
  };

  return {
    ok: true,
    transactions: [tx],
    state: {
      ...state,
      ledger: [tx, ...state.ledger],
      processedKeys: recordKey(state, idempotencyKey),
      lastUpdated: now.toISOString(),
    },
  };
}

export function createInitialSpotWalletState(): SpotWalletState {
  const snapshot = createSimulatedRateSnapshot();
  const holdings: SpotHoldingsMap = {
    USD: { available: 125000, locked: 5000 },
    KHR: { available: 85000000, locked: 4000000 },
    GBP: { available: 18500, locked: 0 },
    EUR: { available: 24000, locked: 0 },
    THB: { available: 120000, locked: 0 },
    JPY: { available: 950000, locked: 0 },
    SGD: { available: 15000, locked: 0 },
    BTC: { available: 0.85, locked: 0.05 },
    ETH: { available: 8.4, locked: 0 },
    USDT: { available: 35000, locked: 2500 },
  };

  // Compute current valuation & seed realistic 6-month trajectory
  let currentTotalUsd = 0;
  let currentFiatUsd = 0;
  let currentCryptoUsd = 0;
  for (const code of ALL_EXCHANGE_ASSETS) {
    const t = holdings[code].available + holdings[code].locked;
    const usd = t * (getCrossRate(code, 'USD', snapshot) ?? 0);
    currentTotalUsd += usd;
    if (EXCHANGE_ASSET_META[code].category === 'forex') currentFiatUsd += usd;
    else currentCryptoUsd += usd;
  }

  const baselineCostUsd = Number((currentTotalUsd * 0.942).toFixed(2));
  const factors = [0.86, 0.89, 0.92, 0.95, 0.98, 1];
  const months = ['Jul 26', 'Aug 26', 'Sep 26', 'Oct 26', 'Nov 26', 'Dec 26'];
  const dates = [
    '2026-07-22',
    '2026-08-22',
    '2026-09-22',
    '2026-10-22',
    '2026-11-22',
    '2026-12-22',
  ];

  const portfolioHistory: PortfolioHistoryPoint[] = months.map((label, idx) => {
    const f = factors[idx];
    const cf = idx === factors.length - 1 ? 1 : f * 0.96;
    const fiat = Math.round(currentFiatUsd * f);
    const crypto = Math.round(currentCryptoUsd * cf);
    return {
      date: dates[idx],
      label,
      totalUsd: fiat + crypto,
      fiatUsd: fiat,
      cryptoUsd: crypto,
    };
  });

  const ledger: SpotWalletTransaction[] = [
    {
      id: 'SW-20261221-006',
      timestamp: '2026-12-21T09:15:00.000Z',
      asset: 'BTC',
      type: 'Convert',
      amount: 0.15521,
      direction: 'in',
      exchangeRate: 1 / 96450,
      fee: 30,
      counterAsset: 'USD',
      counterAmount: 15000,
      previousBalance: 0.69479,
      updatedBalance: 0.85,
      usdNotional: 14970,
      rateSource: 'simulated',
      note: 'Treasury digital asset allocation',
      status: 'Simulated',
    },
    {
      id: 'SW-20261221-005',
      timestamp: '2026-12-21T09:15:00.000Z',
      asset: 'USD',
      type: 'Exchange Fee',
      amount: 30,
      direction: 'out',
      exchangeRate: 1 / 96450,
      fee: 30,
      counterAsset: 'BTC',
      previousBalance: 125030,
      updatedBalance: 125000,
      usdNotional: 30,
      rateSource: 'simulated',
      note: '0.20% fee on USD → BTC',
      status: 'Simulated',
    },
    {
      id: 'SW-20261218-004',
      timestamp: '2026-12-18T14:32:00.000Z',
      asset: 'KHR',
      type: 'Deposit',
      amount: 20000000,
      direction: 'in',
      previousBalance: 65000000,
      updatedBalance: 85000000,
      usdNotional: 4926.11,
      rateSource: 'simulated',
      customerName: 'Sokha Vannak',
      note: 'Domestic KHR liquidity deposit',
      status: 'Simulated',
    },
    {
      id: 'SW-20261212-003',
      timestamp: '2026-12-12T11:04:00.000Z',
      asset: 'EUR',
      type: 'Internal Transfer',
      amount: 1200,
      direction: 'out',
      previousBalance: 24000,
      updatedBalance: 24000,
      usdNotional: 1301.52,
      rateSource: 'simulated',
      customerName: 'Chanda Pich',
      recipientName: 'Sovann Meas',
      note: 'Internal FX settlement',
      status: 'Simulated',
    },
    {
      id: 'SW-20261128-002',
      timestamp: '2026-11-28T16:45:00.000Z',
      asset: 'USDT',
      type: 'Deposit',
      amount: 10000,
      direction: 'in',
      previousBalance: 25000,
      updatedBalance: 35000,
      usdNotional: 10000,
      rateSource: 'simulated',
      note: 'Stablecoin reserve funding',
      status: 'Simulated',
    },
    {
      id: 'SW-20261115-001',
      timestamp: '2026-11-15T08:20:00.000Z',
      asset: 'GBP',
      type: 'Withdrawal',
      amount: 1500,
      direction: 'out',
      previousBalance: 20000,
      updatedBalance: 18500,
      usdNotional: 1903.55,
      rateSource: 'simulated',
      customerName: 'Sokha Vannak',
      note: 'Correspondent bank payout demo',
      status: 'Simulated',
    },
  ];

  return {
    holdings,
    ledger,
    portfolioHistory,
    baselineCostUsd,
    realizedPnlUsd: -148.5,
    processedKeys: [],
    lastUpdated: snapshot.timestamp,
  };
}

export function loadSpotWalletState(): SpotWalletState {
  try {
    const raw = window.localStorage.getItem(SPOT_WALLET_STORAGE_KEY);
    if (!raw) {
      const seed = createInitialSpotWalletState();
      saveSpotWalletState(seed);
      return seed;
    }
    const parsed = JSON.parse(raw) as Partial<SpotWalletState>;
    if (!parsed || !parsed.holdings || !Array.isArray(parsed.ledger)) {
      const seed = createInitialSpotWalletState();
      saveSpotWalletState(seed);
      return seed;
    }
    const seed = createInitialSpotWalletState();
    const holdings: SpotHoldingsMap = { ...seed.holdings };
    for (const code of ALL_EXCHANGE_ASSETS) {
      const h = parsed.holdings[code];
      if (
        h &&
        typeof h.available === 'number' &&
        Number.isFinite(h.available) &&
        h.available >= 0 &&
        typeof h.locked === 'number' &&
        Number.isFinite(h.locked) &&
        h.locked >= 0
      ) {
        holdings[code] = { available: h.available, locked: h.locked };
      }
    }
    return {
      holdings,
      ledger: parsed.ledger,
      portfolioHistory:
        Array.isArray(parsed.portfolioHistory) && parsed.portfolioHistory.length > 0
          ? parsed.portfolioHistory
          : seed.portfolioHistory,
      baselineCostUsd:
        typeof parsed.baselineCostUsd === 'number' && Number.isFinite(parsed.baselineCostUsd)
          ? parsed.baselineCostUsd
          : seed.baselineCostUsd,
      realizedPnlUsd:
        typeof parsed.realizedPnlUsd === 'number' && Number.isFinite(parsed.realizedPnlUsd)
          ? parsed.realizedPnlUsd
          : seed.realizedPnlUsd,
      processedKeys: Array.isArray(parsed.processedKeys) ? parsed.processedKeys : [],
      lastUpdated: parsed.lastUpdated ?? seed.lastUpdated,
    };
  } catch {
    return createInitialSpotWalletState();
  }
}

export function saveSpotWalletState(state: SpotWalletState): void {
  try {
    window.localStorage.setItem(SPOT_WALLET_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in sandboxed iframes
  }
}
