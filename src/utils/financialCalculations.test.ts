import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateAssetDepreciation,
  calculateFinancialKPIs,
  calculateLoanMaturityDate,
  calculateMonthlyInstallment,
  calculateSavingsProjection,
  filterMonthlyByPeriod,
  formatCurrency,
  generateAssetValuationHistory,
  generateCSV,
  generateRepaymentSchedule,
  generateSimulatedAIInsight,
  safePercentChange,
} from './financialCalculations';
import { BankState } from '../types/banking';

test('calculateMonthlyInstallment matches standard PMT formula', () => {
  const pmt = calculateMonthlyInstallment(12000, 12, 12);
  // 12000 at 1% monthly for 12 months => ~1066.19
  assert.equal(pmt, 1066.19);

  const zeroInterest = calculateMonthlyInstallment(12000, 0, 12);
  assert.equal(zeroInterest, 1000);
});

test('generateRepaymentSchedule amortizes principal cleanly to zero', () => {
  const schedule = generateRepaymentSchedule({
    principalUsd: 10000,
    annualInterestRate: 9.6,
    durationMonths: 12,
    startDate: '2026-01-01',
    monthsPaid: 3,
  });

  assert.equal(schedule.length, 12);
  assert.equal(schedule[0].paid, true);
  assert.equal(schedule[2].paid, true);
  assert.equal(schedule[3].paid, false);
  assert.equal(schedule[11].remainingBalanceUsd, 0);

  const totalPrincipal = schedule.reduce((sum, row) => sum + row.principalUsd, 0);
  assert.ok(Math.abs(totalPrincipal - 10000) < 0.05);
});

test('calculateSavingsProjection computes monthly compounded interest', () => {
  const result = calculateSavingsProjection(10000, 6, 12);
  assert.ok(result.projectedBalanceUsd > 10600);
  assert.ok(result.earnedInterestUsd > 600);
});

test('calculateAssetDepreciation computes accumulated depreciation accurately', () => {
  const dep = calculateAssetDepreciation({
    purchaseValueUsd: 50000,
    currentValueUsd: 40000,
    annualDepreciationRate: 10,
  });
  assert.equal(dep.accumulatedDepreciationUsd, 10000);
  assert.equal(dep.depreciationPercent, 20);
  assert.equal(dep.annualDepreciationChargeUsd, 5000);
});

test('calculateFinancialKPIs computes EFMI ratios accurately from state', () => {
  const mockState: BankState = {
    customers: [
      {
        id: 'c1',
        accountNumber: 'BX-1',
        fullName: 'Test One',
        email: 'one@example.com',
        phone: '012000001',
        province: 'Phnom Penh',
        accountType: 'Checking',
        balanceUsd: 500000,
        status: 'Active',
        kycVerified: true,
        joinedDate: '2026-01-01',
      },
      {
        id: 'c2',
        accountNumber: 'BX-2',
        fullName: 'Test Two',
        email: 'two@example.com',
        phone: '012000002',
        province: 'Siem Reap',
        accountType: 'Savings',
        balanceUsd: 500000,
        status: 'Active',
        kycVerified: true,
        joinedDate: '2026-01-02',
      },
    ],
    transactions: [],
    loans: [
      {
        id: 'l1',
        loanNumber: 'LN-1',
        customerId: 'c1',
        customerName: 'Test One',
        purpose: 'SME Working Capital',
        principalUsd: 700000,
        annualInterestRate: 9,
        durationMonths: 24,
        monthlyInstallmentUsd: 31979.32,
        outstandingBalanceUsd: 700000,
        monthsPaid: 0,
        status: 'Active',
        startDate: '2026-01-01',
      },
      {
        id: 'l2',
        loanNumber: 'LN-2',
        customerId: 'c2',
        customerName: 'Test Two',
        purpose: 'Equipment',
        principalUsd: 100000,
        annualInterestRate: 10,
        durationMonths: 12,
        monthlyInstallmentUsd: 8791.59,
        outstandingBalanceUsd: 100000,
        monthsPaid: 0,
        status: 'Non-Performing',
        startDate: '2026-01-01',
      },
    ],
    savings: [],
    assets: [
      {
        id: 'a1',
        assetCode: 'AST-1',
        name: 'Cash Reserve',
        category: 'Cash & Cash Equivalents',
        purchaseValueUsd: 600000,
        currentValueUsd: 600000,
        purchaseDate: '2026-01-01',
        annualDepreciationRate: 0,
        condition: 'Excellent',
        status: 'Operational',
        location: 'Phnom Penh HQ',
      },
    ],
    monthlyPerformance: [
      {
        month: 'Nov 2026',
        shortMonth: 'Nov',
        revenueUsd: 100000,
        interestIncomeUsd: 80000,
        feeIncomeUsd: 20000,
        expensesUsd: 60000,
        netProfitUsd: 40000,
        totalAssetsUsd: 1250000,
        totalDepositsUsd: 950000,
        totalLoansUsd: 750000,
        equityUsd: 200000,
      },
      {
        month: 'Dec 2026',
        shortMonth: 'Dec',
        revenueUsd: 120000,
        interestIncomeUsd: 95000,
        feeIncomeUsd: 25000,
        expensesUsd: 70000,
        netProfitUsd: 50000,
        totalAssetsUsd: 1400000,
        totalDepositsUsd: 1000000,
        totalLoansUsd: 800000,
        equityUsd: 250000,
      },
    ],
    notifications: [],
    lastUpdated: '2026-12-15T00:00:00Z',
  };

  const kpis = calculateFinancialKPIs(mockState);
  assert.equal(kpis.totalDepositsUsd, 1000000);
  assert.equal(kpis.totalLoansUsd, 800000);
  assert.equal(kpis.nonPerformingLoansUsd, 100000);
  assert.equal(kpis.totalBankAssetsUsd, 1400000); // 600k cash + 800k loans
  assert.equal(kpis.nplRatioPercent, 12.5); // 100k / 800k * 100
  assert.equal(kpis.loanToDepositRatioPercent, 80); // 800k / 1000k * 100
  assert.equal(kpis.netProfitUsd, 90000); // 220k rev - 130k exp
  assert.equal(kpis.assetGrowthRatePercent, 12); // (1.4M - 1.25M)/1.25M * 100
});

test('formatCurrency converts USD and KHR properly', () => {
  assert.equal(formatCurrency(1000, 'USD'), '$1,000.00');
  assert.equal(formatCurrency(10, 'KHR'), 'KHR 40,800');
});

test('generateCSV escapes commas and quotes properly', () => {
  const csv = generateCSV(['Name', 'Note'], [['Sokha, M.', 'Said "Approved"']]);
  assert.equal(csv, 'Name,Note\n"Sokha, M.","Said ""Approved"""');
});

test('generateSimulatedAIInsight references live KPIs', () => {
  const mockKpis = {
    totalBankAssetsUsd: 5000000,
    previousTotalAssetsUsd: 4600000,
    totalDepositsUsd: 3500000,
    totalLoansUsd: 2800000,
    nonPerformingLoansUsd: 70000,
    totalLiabilitiesUsd: 3925000,
    shareholdersEquityUsd: 1075000,
    totalRevenueUsd: 420000,
    totalExpensesUsd: 260000,
    netProfitUsd: 160000,
    customerCount: 22,
    activeCustomerCount: 21,
    roaPercent: 3.33,
    roePercent: 15.2,
    nplRatioPercent: 2.5,
    loanToDepositRatioPercent: 80,
    netProfitMarginPercent: 38.1,
    assetGrowthRatePercent: 8.7,
  };
  const reply = generateSimulatedAIInsight(
    'Explain ROA and ROE',
    {
      customers: [],
      transactions: [],
      loans: [],
      savings: [],
      assets: [],
      monthlyPerformance: [],
      notifications: [],
      lastUpdated: '',
    },
    mockKpis,
    'USD'
  );
  assert.ok(reply.includes('3.33%'));
  assert.ok(reply.includes('15.20%'));
  assert.ok(reply.includes('Simulated AI'));
});

test('filterMonthlyByPeriod slices reporting periods accurately', () => {
  const months = Array.from({ length: 12 }, (_, i) => ({ shortMonth: `M${i + 1}` }));
  assert.equal(filterMonthlyByPeriod(months, 'FY2026').length, 12);
  assert.equal(filterMonthlyByPeriod(months, 'H1').length, 6);
  assert.equal(filterMonthlyByPeriod(months, 'H2').length, 6);
  assert.equal(filterMonthlyByPeriod(months, 'Q4').length, 3);
  assert.equal(filterMonthlyByPeriod(months, 'Q4')[0].shortMonth, 'M10');
});

test('safePercentChange handles zero denominators safely', () => {
  assert.equal(safePercentChange(110, 100), 10);
  assert.equal(safePercentChange(90, 100), -10);
  assert.equal(safePercentChange(50, 0), 0);
});

test('calculateLoanMaturityDate computes expected end date', () => {
  assert.equal(calculateLoanMaturityDate('2026-01-15', 12), '2027-01-15');
  assert.equal(calculateLoanMaturityDate('2026-03-01', 6), '2026-09-01');
});

test('generateAssetValuationHistory interpolates acquisition to current value', () => {
  const history = generateAssetValuationHistory({
    purchaseValueUsd: 100000,
    currentValueUsd: 80000,
    purchaseDate: '2024-01-01',
    annualDepreciationRate: 10,
  });
  assert.equal(history.length, 3);
  assert.equal(history[0].bookValueUsd, 100000);
  assert.equal(history[1].bookValueUsd, 90000);
  assert.equal(history[2].bookValueUsd, 80000);
});

