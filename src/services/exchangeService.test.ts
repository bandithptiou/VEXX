import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateExchangeQuote,
  createInitialExchangeState,
  createSimulatedRateSnapshot,
  executeSimulatedExchange,
} from './exchangeService.ts';

test('calculateExchangeQuote matches exact formula for Forex conversion', () => {
  const snapshot = createSimulatedRateSnapshot();
  const quote = calculateExchangeQuote({
    from: 'USD',
    to: 'KHR',
    inputAmount: 1000,
    feePercent: 0.2,
    snapshot,
    availableBalance: 5000,
  });

  assert.equal(quote.valid, true);
  assert.equal(quote.convertedAmount, 1000 * 4060);
  assert.equal(quote.feeAmount, 2);
  assert.equal(quote.finalAmountReceived, 998 * 4060);
});

test('calculateExchangeQuote supports crypto decimal precision', () => {
  const snapshot = createSimulatedRateSnapshot();
  const quote = calculateExchangeQuote({
    from: 'USD',
    to: 'BTC',
    inputAmount: 10000,
    feePercent: 0.2,
    snapshot,
    availableBalance: 20000,
  });

  assert.equal(quote.valid, true);
  assert.ok(quote.finalAmountReceived > 0);
  assert.equal(quote.feeAmount, 20);
  assert.ok(Math.abs(quote.finalAmountReceived - (9980 / 96450)) < 1e-6);
});

test('calculateExchangeQuote rejects invalid inputs and insufficient balance', () => {
  const snapshot = createSimulatedRateSnapshot();

  assert.equal(
    calculateExchangeQuote({
      from: 'USD',
      to: 'EUR',
      inputAmount: 0,
      feePercent: 0.2,
      snapshot,
    }).valid,
    false
  );

  assert.equal(
    calculateExchangeQuote({
      from: 'USD',
      to: 'EUR',
      inputAmount: -500,
      feePercent: 0.2,
      snapshot,
    }).valid,
    false
  );

  assert.equal(
    calculateExchangeQuote({
      from: 'USD',
      to: 'USD',
      inputAmount: 100,
      feePercent: 0.2,
      snapshot,
    }).valid,
    false
  );

  assert.equal(
    calculateExchangeQuote({
      from: 'USD',
      to: 'GBP',
      inputAmount: 5000,
      feePercent: 0.2,
      snapshot,
      availableBalance: 1000,
    }).valid,
    false
  );
});

test('executeSimulatedExchange deducts source, credits target, and appends history', () => {
  const initial = createInitialExchangeState();
  const snapshot = createSimulatedRateSnapshot();
  const quote = calculateExchangeQuote({
    from: 'USD',
    to: 'EUR',
    inputAmount: 1000,
    feePercent: 0.2,
    snapshot,
    availableBalance: initial.wallet.USD,
  });

  const result = executeSimulatedExchange(initial, quote, 'Unit test swap');
  assert.equal(result.ok, true);
  assert.ok(result.state && result.transaction);
  assert.equal(result.state.wallet.USD, initial.wallet.USD - 1000);
  assert.equal(
    result.state.wallet.EUR,
    Number((initial.wallet.EUR + quote.finalAmountReceived).toFixed(2))
  );
  assert.equal(result.state.history.length, initial.history.length + 1);
  assert.equal(result.state.history[0].id, result.transaction.id);
});
