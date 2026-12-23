import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeSpotPortfolioSummary,
  createInitialSpotWalletState,
  executeSpotConvertAtomic,
  executeSpotDeposit,
  executeSpotWithdraw,
} from './spotWalletService.ts';
import {
  calculateExchangeQuote,
  createSimulatedRateSnapshot,
} from './exchangeService.ts';

test('executeSpotDeposit increases available balance and records ledger history', () => {
  const initial = createInitialSpotWalletState();
  const snapshot = createSimulatedRateSnapshot();
  const prevUsd = initial.holdings.USD.available;

  const res = executeSpotDeposit(initial, {
    asset: 'USD',
    amount: 2500,
    snapshot,
    idempotencyKey: 'dep-1',
  });

  assert.equal(res.ok, true);
  assert.ok(res.state && res.transactions);
  assert.equal(res.state.holdings.USD.available, prevUsd + 2500);
  assert.equal(res.transactions[0].previousBalance, prevUsd);
  assert.equal(res.transactions[0].updatedBalance, prevUsd + 2500);

  // Duplicate key rejected atomically
  const dup = executeSpotDeposit(res.state, {
    asset: 'USD',
    amount: 2500,
    snapshot,
    idempotencyKey: 'dep-1',
  });
  assert.equal(dup.ok, false);
});

test('executeSpotWithdraw prevents overdraft and preserves locked balance', () => {
  const initial = createInitialSpotWalletState();
  const snapshot = createSimulatedRateSnapshot();

  const over = executeSpotWithdraw(initial, {
    asset: 'USD',
    amount: initial.holdings.USD.available + 100,
    snapshot,
  });
  assert.equal(over.ok, false);

  const ok = executeSpotWithdraw(initial, {
    asset: 'USD',
    amount: 1000,
    snapshot,
  });
  assert.equal(ok.ok, true);
  assert.equal(ok.state!.holdings.USD.locked, initial.holdings.USD.locked);
});

test('executeSpotConvertAtomic updates both legs and records Exchange Fee entry', () => {
  const initial = createInitialSpotWalletState();
  const snapshot = createSimulatedRateSnapshot();
  const quote = calculateExchangeQuote({
    from: 'USD',
    to: 'EUR',
    inputAmount: 1000,
    feePercent: 0.2,
    snapshot,
    availableBalance: initial.holdings.USD.available,
  });

  const res = executeSpotConvertAtomic(initial, quote, snapshot, 'Atomic test', 'conv-1');
  assert.equal(res.ok, true);
  assert.ok(res.state && res.transactions);
  assert.equal(res.state.holdings.USD.available, initial.holdings.USD.available - 1000);
  assert.equal(
    res.state.holdings.EUR.available,
    Number((initial.holdings.EUR.available + quote.finalAmountReceived).toFixed(2))
  );
  assert.equal(res.transactions.length, 3);
  assert.ok(res.transactions.some((t) => t.type === 'Exchange Fee'));
});

test('computeSpotPortfolioSummary computes USD, KHR, fiat/crypto split accurately', () => {
  const initial = createInitialSpotWalletState();
  const snapshot = createSimulatedRateSnapshot();
  const summary = computeSpotPortfolioSummary(initial, snapshot);

  assert.ok(summary.totalUsd > 0);
  assert.ok(summary.totalKhr > summary.totalUsd);
  assert.ok(Math.abs(summary.fiatUsd + summary.cryptoUsd - summary.totalUsd) < 1);
  assert.ok(Math.abs(summary.availableUsd + summary.lockedUsd - summary.totalUsd) < 1);
  assert.equal(summary.heldAssetsCount, 10);
});
