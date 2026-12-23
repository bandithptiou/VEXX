import {
  CryptoAssetCode,
  ExchangeAssetCode,
  ExchangeAssetMeta,
  ExchangeCategory,
  ExchangeQuoteResult,
  ExchangeRateSnapshot,
  ExchangeState,
  ExchangeTransaction,
  ExchangeWalletBalances,
  ForexAssetCode,
} from '../types/exchange';

export const FOREX_ASSETS: ForexAssetCode[] = [
  'USD',
  'GBP',
  'EUR',
  'KHR',
  'THB',
  'JPY',
  'SGD',
];

export const CRYPTO_ASSETS: CryptoAssetCode[] = ['BTC', 'ETH', 'USDT'];

export const ALL_EXCHANGE_ASSETS: ExchangeAssetCode[] = [
  ...FOREX_ASSETS,
  ...CRYPTO_ASSETS,
];

/** Primary 7 demo wallet balances surfaced first in the UI */
export const PRIMARY_WALLET_ASSETS: ExchangeAssetCode[] = [
  'USD',
  'GBP',
  'EUR',
  'KHR',
  'BTC',
  'ETH',
  'USDT',
];

export const EXCHANGE_ASSET_META: Record<ExchangeAssetCode, ExchangeAssetMeta> = {
  USD: {
    code: 'USD',
    name: 'US Dollar',
    symbol: '$',
    category: 'forex',
    decimals: 2,
    maxDisplayDecimals: 2,
    shortTag: 'Fiat',
  },
  GBP: {
    code: 'GBP',
    name: 'British Pound',
    symbol: '£',
    category: 'forex',
    decimals: 2,
    maxDisplayDecimals: 2,
    shortTag: 'Fiat',
  },
  EUR: {
    code: 'EUR',
    name: 'Euro',
    symbol: '€',
    category: 'forex',
    decimals: 2,
    maxDisplayDecimals: 2,
    shortTag: 'Fiat',
  },
  KHR: {
    code: 'KHR',
    name: 'Cambodian Riel',
    symbol: '៛',
    category: 'forex',
    decimals: 0,
    maxDisplayDecimals: 0,
    shortTag: 'Fiat',
  },
  THB: {
    code: 'THB',
    name: 'Thai Baht',
    symbol: '฿',
    category: 'forex',
    decimals: 2,
    maxDisplayDecimals: 2,
    shortTag: 'Fiat',
  },
  JPY: {
    code: 'JPY',
    name: 'Japanese Yen',
    symbol: '¥',
    category: 'forex',
    decimals: 0,
    maxDisplayDecimals: 0,
    shortTag: 'Fiat',
  },
  SGD: {
    code: 'SGD',
    name: 'Singapore Dollar',
    symbol: 'S$',
    category: 'forex',
    decimals: 2,
    maxDisplayDecimals: 2,
    shortTag: 'Fiat',
  },
  BTC: {
    code: 'BTC',
    name: 'Bitcoin',
    symbol: '₿',
    category: 'crypto',
    decimals: 8,
    maxDisplayDecimals: 6,
    shortTag: 'Crypto',
  },
  ETH: {
    code: 'ETH',
    name: 'Ethereum',
    symbol: 'Ξ',
    category: 'crypto',
    decimals: 6,
    maxDisplayDecimals: 5,
    shortTag: 'Crypto',
  },
  USDT: {
    code: 'USDT',
    name: 'Tether USD',
    symbol: '₮',
    category: 'crypto',
    decimals: 2,
    maxDisplayDecimals: 2,
    shortTag: 'Stable',
  },
};

export const DEFAULT_FEE_PERCENT = 0.2;
export const EXCHANGE_STORAGE_KEY = 'vexx_exchange_demo_state_v1';

/**
 * Simulated reference rates per 1 USD (university demonstration fallback).
 * Never presented as live real-time market prices.
 */
export const SIMULATED_UNITS_PER_USD: Record<ExchangeAssetCode, number> = {
  USD: 1,
  GBP: 0.788,
  EUR: 0.922,
  KHR: 4060,
  THB: 34.65,
  JPY: 154.2,
  SGD: 1.342,
  USDT: 1,
  BTC: 1 / 96450,
  ETH: 1 / 3480,
};

export function createSimulatedRateSnapshot(
  error?: string
): ExchangeRateSnapshot {
  return {
    unitsPerUsd: { ...SIMULATED_UNITS_PER_USD },
    source: 'simulated',
    sourceLabel: 'Simulated Reference Rates (Demo)',
    timestamp: new Date().toISOString(),
    error,
  };
}

/**
 * Configurable market rate fetcher.
 * Uses VITE_EXCHANGE_RATE_API_URL if provided (expecting JSON `{ rates: Record<string, number> }`
 * keyed relative to USD). Falls back cleanly to clearly labeled simulated demo rates.
 * Does NOT extract prices from TradingView widgets.
 */
export async function fetchExchangeRateSnapshot(): Promise<ExchangeRateSnapshot> {
  const endpoint =
    typeof import.meta !== 'undefined' &&
    import.meta.env &&
    typeof import.meta.env.VITE_EXCHANGE_RATE_API_URL === 'string'
      ? import.meta.env.VITE_EXCHANGE_RATE_API_URL.trim()
      : '';

  if (!endpoint) {
    return createSimulatedRateSnapshot();
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(endpoint, { signal: controller.signal });
    clearTimeout(timer);

    if (!res.ok) {
      throw new Error(`Provider returned status ${res.status}`);
    }

    const data = (await res.json()) as { rates?: Record<string, number> };
    if (!data?.rates || typeof data.rates !== 'object') {
      throw new Error('Unexpected provider response format');
    }

    const merged: Record<ExchangeAssetCode, number> = { ...SIMULATED_UNITS_PER_USD };
    let usedProvider = false;
    for (const code of ALL_EXCHANGE_ASSETS) {
      const candidate = data.rates[code];
      if (typeof candidate === 'number' && Number.isFinite(candidate) && candidate > 0) {
        merged[code] = candidate;
        usedProvider = true;
      }
    }

    if (!usedProvider) {
      throw new Error('No supported currency rates in provider response');
    }

    return {
      unitsPerUsd: merged,
      source: 'provider',
      sourceLabel: 'Configured Market Data Provider',
      timestamp: new Date().toISOString(),
    };
  } catch (err) {
    const reason =
      err instanceof Error ? err.message : 'Unable to reach market data provider';
    return createSimulatedRateSnapshot(
      `Live provider unavailable (${reason}). Showing simulated demo rates.`
    );
  }
}

export function isSupportedAsset(code: string): code is ExchangeAssetCode {
  return (ALL_EXCHANGE_ASSETS as string[]).includes(code);
}

export function getCrossRate(
  from: ExchangeAssetCode,
  to: ExchangeAssetCode,
  snapshot: ExchangeRateSnapshot
): number | null {
  if (!isSupportedAsset(from) || !isSupportedAsset(to)) return null;
  const fromPerUsd = snapshot.unitsPerUsd[from];
  const toPerUsd = snapshot.unitsPerUsd[to];
  if (
    !Number.isFinite(fromPerUsd) ||
    !Number.isFinite(toPerUsd) ||
    fromPerUsd <= 0 ||
    toPerUsd <= 0
  ) {
    return null;
  }
  return toPerUsd / fromPerUsd;
}

export function roundForAsset(amount: number, asset: ExchangeAssetCode): number {
  const decimals = EXCHANGE_ASSET_META[asset].decimals;
  const factor = 10 ** decimals;
  return Math.round(amount * factor) / factor;
}

export function formatAssetAmount(
  amount: number,
  asset: ExchangeAssetCode,
  options?: { includeCode?: boolean; includeSymbol?: boolean }
): string {
  const meta = EXCHANGE_ASSET_META[asset];
  const maxFrac = meta.maxDisplayDecimals;
  const minFrac = meta.category === 'crypto' && asset !== 'USDT' ? 2 : meta.decimals;
  const safe = Number.isFinite(amount) ? amount : 0;
  const formatted = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: Math.min(minFrac, maxFrac),
    maximumFractionDigits: maxFrac,
  }).format(safe);

  const prefix = options?.includeSymbol ? `${meta.symbol}` : '';
  const suffix = options?.includeCode ? ` ${asset}` : '';
  return `${prefix}${formatted}${suffix}`;
}

export function formatExchangeRate(
  rate: number,
  toAsset: ExchangeAssetCode
): string {
  if (!Number.isFinite(rate) || rate <= 0) return '—';
  const maxFrac =
    rate < 0.001
      ? 8
      : rate < 1
        ? 6
        : toAsset === 'KHR' || toAsset === 'JPY'
          ? 2
          : 4;
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: Math.min(2, maxFrac),
    maximumFractionDigits: maxFrac,
  }).format(rate);
}

export function getPairCategory(
  from: ExchangeAssetCode,
  to: ExchangeAssetCode
): ExchangeCategory {
  if (
    EXCHANGE_ASSET_META[from].category === 'crypto' ||
    EXCHANGE_ASSET_META[to].category === 'crypto'
  ) {
    return 'crypto';
  }
  return 'forex';
}

/**
 * Core Exchange Calculation Engine
 * Converted Amount      = Input Amount × Exchange Rate
 * Exchange Fee          = Input Amount × (Fee % / 100)
 * Final Amount Received = (Input Amount - Exchange Fee) × Exchange Rate
 */
export function calculateExchangeQuote(params: {
  from: ExchangeAssetCode;
  to: ExchangeAssetCode;
  inputAmount: number;
  feePercent: number;
  snapshot: ExchangeRateSnapshot;
  availableBalance?: number;
}): ExchangeQuoteResult {
  const { from, to, inputAmount, feePercent, snapshot, availableBalance } = params;

  const baseInvalid = (error: string): ExchangeQuoteResult => ({
    valid: false,
    error,
    from,
    to,
    inputAmount: Number.isFinite(inputAmount) ? inputAmount : 0,
    exchangeRate: 0,
    convertedAmount: 0,
    feePercent,
    feeAmount: 0,
    finalAmountReceived: 0,
    usdNotional: 0,
    feeValueUsd: 0,
    source: snapshot.source,
    sourceLabel: snapshot.sourceLabel,
    timestamp: snapshot.timestamp,
  });

  if (!isSupportedAsset(from) || !isSupportedAsset(to)) {
    return baseInvalid('Unsupported currency or asset pair.');
  }
  if (from === to) {
    return baseInvalid('Source and destination assets must be different.');
  }
  if (!Number.isFinite(inputAmount) || inputAmount <= 0) {
    return baseInvalid('Enter an amount greater than 0.');
  }
  if (!Number.isFinite(feePercent) || feePercent < 0 || feePercent > 10) {
    return baseInvalid('Fee percentage must be between 0% and 10%.');
  }

  const exchangeRate = getCrossRate(from, to, snapshot);
  if (exchangeRate === null || exchangeRate <= 0) {
    return baseInvalid('Exchange rate is currently invalid or unavailable.');
  }

  if (
    typeof availableBalance === 'number' &&
    inputAmount > availableBalance + 1e-10
  ) {
    return baseInvalid(
      `Insufficient ${from} demo balance (${formatAssetAmount(availableBalance, from, { includeCode: true })} available).`
    );
  }

  const convertedAmount = inputAmount * exchangeRate;
  const feeAmount = inputAmount * (feePercent / 100);
  const finalAmountReceived = (inputAmount - feeAmount) * exchangeRate;

  const fromToUsd = getCrossRate(from, 'USD', snapshot) ?? 1;
  const usdNotional = Number((inputAmount * fromToUsd).toFixed(2));
  const feeValueUsd = Number((feeAmount * fromToUsd).toFixed(2));

  return {
    valid: true,
    from,
    to,
    inputAmount: roundForAsset(inputAmount, from),
    exchangeRate,
    convertedAmount: roundForAsset(convertedAmount, to),
    feePercent,
    feeAmount: roundForAsset(feeAmount, from),
    finalAmountReceived: roundForAsset(finalAmountReceived, to),
    usdNotional,
    feeValueUsd,
    source: snapshot.source,
    sourceLabel: snapshot.sourceLabel,
    timestamp: snapshot.timestamp,
  };
}

/**
 * Pure state transition executing a simulated exchange.
 * Deducts source balance, credits destination balance, records fee & ledger entry.
 */
export function executeSimulatedExchange(
  state: ExchangeState,
  quote: ExchangeQuoteResult,
  note?: string
): { ok: boolean; error?: string; state?: ExchangeState; transaction?: ExchangeTransaction } {
  if (!quote.valid) {
    return { ok: false, error: quote.error ?? 'Invalid exchange quote.' };
  }

  const currentFrom = state.wallet[quote.from] ?? 0;
  if (quote.inputAmount <= 0) {
    return { ok: false, error: 'Amount must be greater than zero.' };
  }
  if (quote.inputAmount > currentFrom + 1e-10) {
    return {
      ok: false,
      error: `Insufficient ${quote.from} balance in demo wallet.`,
    };
  }

  const nextWallet: ExchangeWalletBalances = {
    ...state.wallet,
    [quote.from]: Math.max(0, roundForAsset(currentFrom - quote.inputAmount, quote.from)),
    [quote.to]: roundForAsset((state.wallet[quote.to] ?? 0) + quote.finalAmountReceived, quote.to),
  };

  const now = new Date();
  const datePart = now.toISOString().slice(0, 10).replace(/-/g, '');
  const seq = String(state.history.length + 1).padStart(3, '0');
  const transaction: ExchangeTransaction = {
    id: `EX-${datePart}-${seq}`,
    timestamp: now.toISOString(),
    category: getPairCategory(quote.from, quote.to),
    fromAsset: quote.from,
    toAsset: quote.to,
    inputAmount: quote.inputAmount,
    exchangeRate: quote.exchangeRate,
    convertedAmount: quote.convertedAmount,
    feePercent: quote.feePercent,
    feeAmount: quote.feeAmount,
    feeValueUsd: quote.feeValueUsd,
    finalAmountReceived: quote.finalAmountReceived,
    usdNotional: quote.usdNotional,
    status: quote.source === 'provider' ? 'Completed' : 'Simulated',
    rateSource: quote.source,
    note: note?.trim() || `Demo ${getPairCategory(quote.from, quote.to)} conversion`,
  };

  return {
    ok: true,
    transaction,
    state: {
      ...state,
      wallet: nextWallet,
      history: [transaction, ...state.history],
      lastRateRefresh: quote.timestamp,
    },
  };
}

export function createInitialExchangeState(): ExchangeState {
  const snapshot = createSimulatedRateSnapshot();
  const makeSeedTx = (
    id: string,
    timestamp: string,
    fromAsset: ExchangeAssetCode,
    toAsset: ExchangeAssetCode,
    inputAmount: number,
    note: string
  ): ExchangeTransaction => {
    const quote = calculateExchangeQuote({
      from: fromAsset,
      to: toAsset,
      inputAmount,
      feePercent: DEFAULT_FEE_PERCENT,
      snapshot,
    });
    return {
      id,
      timestamp,
      category: getPairCategory(fromAsset, toAsset),
      fromAsset,
      toAsset,
      inputAmount: quote.inputAmount,
      exchangeRate: quote.exchangeRate,
      convertedAmount: quote.convertedAmount,
      feePercent: quote.feePercent,
      feeAmount: quote.feeAmount,
      feeValueUsd: quote.feeValueUsd,
      finalAmountReceived: quote.finalAmountReceived,
      usdNotional: quote.usdNotional,
      status: 'Simulated',
      rateSource: 'simulated',
      note,
    };
  };

  return {
    wallet: {
      USD: 125000,
      GBP: 18500,
      EUR: 24000,
      KHR: 85000000,
      THB: 120000,
      JPY: 950000,
      SGD: 15000,
      BTC: 0.85,
      ETH: 8.4,
      USDT: 35000,
    },
    feePercent: DEFAULT_FEE_PERCENT,
    lastRateRefresh: snapshot.timestamp,
    history: [
      makeSeedTx('EX-20261221-008', '2026-12-21T09:15:00.000Z', 'USD', 'BTC', 15000, 'Treasury digital asset allocation'),
      makeSeedTx('EX-20261218-007', '2026-12-18T14:32:00.000Z', 'USD', 'KHR', 12000, 'Domestic liquidity replenishment'),
      makeSeedTx('EX-20261212-006', '2026-12-12T11:04:00.000Z', 'EUR', 'USD', 8500, 'Cross-border trade settlement'),
      makeSeedTx('EX-20261128-005', '2026-11-28T16:45:00.000Z', 'USDT', 'ETH', 9500, 'Smart contract reserve rebalance'),
      makeSeedTx('EX-20261115-004', '2026-11-15T08:20:00.000Z', 'USD', 'GBP', 6200, 'UK correspondent banking buffer'),
      makeSeedTx('EX-20261026-003', '2026-10-26T13:18:00.000Z', 'USD', 'JPY', 11000, 'APAC FX desk hedge'),
      makeSeedTx('EX-20261011-002', '2026-10-11T10:05:00.000Z', 'BTC', 'USDT', 0.12, 'Stablecoin liquidity conversion'),
      makeSeedTx('EX-20260922-001', '2026-09-22T15:50:00.000Z', 'SGD', 'THB', 5000, 'Regional settlement demo'),
    ],
  };
}

export function loadExchangeState(): ExchangeState {
  try {
    const raw = window.localStorage.getItem(EXCHANGE_STORAGE_KEY);
    if (!raw) {
      const seed = createInitialExchangeState();
      saveExchangeState(seed);
      return seed;
    }
    const parsed = JSON.parse(raw) as Partial<ExchangeState>;
    if (!parsed || !parsed.wallet || !Array.isArray(parsed.history)) {
      const seed = createInitialExchangeState();
      saveExchangeState(seed);
      return seed;
    }
    const defaultSeed = createInitialExchangeState();
    const wallet: ExchangeWalletBalances = { ...defaultSeed.wallet };
    for (const code of ALL_EXCHANGE_ASSETS) {
      const val = parsed.wallet[code];
      if (typeof val === 'number' && Number.isFinite(val) && val >= 0) {
        wallet[code] = val;
      }
    }
    return {
      wallet,
      history: parsed.history,
      feePercent:
        typeof parsed.feePercent === 'number' &&
        parsed.feePercent >= 0 &&
        parsed.feePercent <= 10
          ? parsed.feePercent
          : DEFAULT_FEE_PERCENT,
      lastRateRefresh: parsed.lastRateRefresh ?? defaultSeed.lastRateRefresh,
    };
  } catch {
    return createInitialExchangeState();
  }
}

export function saveExchangeState(state: ExchangeState): void {
  try {
    window.localStorage.setItem(EXCHANGE_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in sandboxed iframes
  }
}
