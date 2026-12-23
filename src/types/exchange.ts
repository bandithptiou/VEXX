export type ForexAssetCode = 'USD' | 'GBP' | 'EUR' | 'KHR' | 'THB' | 'JPY' | 'SGD';
export type CryptoAssetCode = 'BTC' | 'ETH' | 'USDT';
export type ExchangeAssetCode = ForexAssetCode | CryptoAssetCode;

export type ExchangeCategory = 'forex' | 'crypto';
export type ExchangeRateSource = 'provider' | 'simulated';
export type ExchangeTransactionStatus = 'Completed' | 'Simulated';

export interface ExchangeAssetMeta {
  code: ExchangeAssetCode;
  name: string;
  symbol: string;
  category: ExchangeCategory;
  decimals: number;
  maxDisplayDecimals: number;
  shortTag: string;
}

export interface ExchangeRateSnapshot {
  /** Base units per 1 USD (e.g., 4060 KHR per 1 USD, ~0.000010368 BTC per 1 USD) */
  unitsPerUsd: Record<ExchangeAssetCode, number>;
  source: ExchangeRateSource;
  sourceLabel: string;
  timestamp: string;
  error?: string;
}

export interface ExchangeQuoteResult {
  valid: boolean;
  error?: string;
  from: ExchangeAssetCode;
  to: ExchangeAssetCode;
  inputAmount: number;
  exchangeRate: number;
  convertedAmount: number;
  feePercent: number;
  feeAmount: number;
  finalAmountReceived: number;
  usdNotional: number;
  feeValueUsd: number;
  source: ExchangeRateSource;
  sourceLabel: string;
  timestamp: string;
}

export type ExchangeWalletBalances = Record<ExchangeAssetCode, number>;

export interface ExchangeTransaction {
  id: string;
  timestamp: string;
  category: ExchangeCategory;
  fromAsset: ExchangeAssetCode;
  toAsset: ExchangeAssetCode;
  inputAmount: number;
  exchangeRate: number;
  convertedAmount: number;
  feePercent: number;
  feeAmount: number;
  feeValueUsd: number;
  finalAmountReceived: number;
  usdNotional: number;
  status: ExchangeTransactionStatus;
  rateSource: ExchangeRateSource;
  note?: string;
}

export interface ExchangeState {
  wallet: ExchangeWalletBalances;
  history: ExchangeTransaction[];
  feePercent: number;
  lastRateRefresh: string;
}
