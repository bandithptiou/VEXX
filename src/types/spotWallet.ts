import { ExchangeAssetCode, ExchangeRateSource } from './exchange';

export type SpotWalletTxType =
  | 'Deposit'
  | 'Withdrawal'
  | 'Convert'
  | 'Internal Transfer'
  | 'Exchange Fee';

export type SpotWalletTxStatus = 'Simulated' | 'Completed';

export interface SpotAssetHolding {
  available: number;
  locked: number;
}

export type SpotHoldingsMap = Record<ExchangeAssetCode, SpotAssetHolding>;

export interface SpotWalletTransaction {
  id: string;
  idempotencyKey?: string;
  timestamp: string;
  asset: ExchangeAssetCode;
  type: SpotWalletTxType;
  amount: number;
  direction: 'in' | 'out';
  exchangeRate?: number;
  fee?: number;
  counterAsset?: ExchangeAssetCode;
  counterAmount?: number;
  previousBalance: number;
  updatedBalance: number;
  usdNotional: number;
  rateSource?: ExchangeRateSource;
  customerName?: string;
  recipientName?: string;
  note?: string;
  status: SpotWalletTxStatus;
}

export interface PortfolioHistoryPoint {
  date: string;
  label: string;
  totalUsd: number;
  fiatUsd: number;
  cryptoUsd: number;
}

export interface SpotWalletState {
  holdings: SpotHoldingsMap;
  ledger: SpotWalletTransaction[];
  portfolioHistory: PortfolioHistoryPoint[];
  /** Baseline cost value in USD to separate unrealized valuation change from realized PnL */
  baselineCostUsd: number;
  /** Realized P&L from completed swaps/fees in USD equivalent */
  realizedPnlUsd: number;
  processedKeys: string[];
  lastUpdated: string;
}

export interface SpotAssetSummaryRow {
  code: ExchangeAssetCode;
  name: string;
  symbol: string;
  badge: string;
  category: 'forex' | 'crypto';
  available: number;
  locked: number;
  total: number;
  rateToUsd: number;
  usdValue: number;
  sharePct: number;
  changePct24h: number;
}

export interface SpotPortfolioSummary {
  totalUsd: number;
  totalKhr: number;
  availableUsd: number;
  lockedUsd: number;
  fiatUsd: number;
  cryptoUsd: number;
  fiatPct: number;
  cryptoPct: number;
  heldAssetsCount: number;
  unrealizedChangeUsd: number;
  unrealizedChangePct: number;
  realizedPnlUsd: number;
  rows: SpotAssetSummaryRow[];
}
