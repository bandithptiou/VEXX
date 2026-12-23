import type { ExchangeAssetCode } from './exchange';

export type CurrencyCode = 'USD' | 'KHR';

export type ModuleId =
  | 'dashboard'
  | 'customers'
  | 'transactions'
  | 'spot-wallet'
  | 'exchange'
  | 'loans'
  | 'savings'
  | 'assets'
  | 'analytics'
  | 'reports'
  | 'assistant'
  | 'efmi'
  | 'settings';

export type UserRole =
  | 'Administrator'
  | 'Bank Manager'
  | 'Financial Analyst'
  | 'Customer Service Officer';

export type AccountType = 'Checking' | 'Savings' | 'Business' | 'Digital Wallet';
export type CustomerStatus = 'Active' | 'Inactive' | 'Frozen';

export interface Customer {
  id: string;
  accountNumber: string;
  fullName: string;
  email: string;
  phone: string;
  province: string;
  accountType: AccountType;
  balanceUsd: number;
  status: CustomerStatus;
  kycVerified: boolean;
  joinedDate: string;
}

export type TransactionType = 'Deposit' | 'Withdrawal' | 'Transfer';
export type TransactionStatus = 'Completed' | 'Pending' | 'Flagged';

export interface Transaction {
  id: string;
  reference: string;
  customerId: string;
  customerName: string;
  accountNumber: string;
  recipientCustomerId?: string;
  recipientName?: string;
  recipientAccountNumber?: string;
  type: TransactionType;
  amountUsd: number;
  currencyCode?: ExchangeAssetCode;
  originalAmount?: number;
  channel: 'Mobile App' | 'KHQR' | 'Digital Branch' | 'Web Portal';
  status: TransactionStatus;
  date: string;
  description: string;
}

export type LoanStatus = 'Active' | 'Pending' | 'Paid Off' | 'Non-Performing';

export interface RepaymentInstallment {
  month: number;
  dueDate: string;
  paymentUsd: number;
  principalUsd: number;
  interestUsd: number;
  remainingBalanceUsd: number;
  paid: boolean;
}

export interface Loan {
  id: string;
  loanNumber: string;
  customerId: string;
  customerName: string;
  purpose: string;
  principalUsd: number;
  annualInterestRate: number; // percentage e.g. 9.5
  durationMonths: number;
  monthlyInstallmentUsd: number;
  outstandingBalanceUsd: number;
  monthsPaid: number;
  status: LoanStatus;
  startDate: string;
}

export type SavingsTerm = 'Flexible' | '6 Months' | '12 Months' | '24 Months';
export type SavingsStatus = 'Active' | 'Matured' | 'Closed';

export interface SavingsAccount {
  id: string;
  accountCode: string;
  customerId: string;
  customerName: string;
  initialDepositUsd: number;
  currentBalanceUsd: number;
  annualInterestRate: number;
  term: SavingsTerm;
  startDate: string;
  maturityDate: string;
  status: SavingsStatus;
}

export type DigitalAssetCategory =
  | 'Cash & Cash Equivalents'
  | 'Loans & Advances'
  | 'Buildings & Properties'
  | 'Equipment'
  | 'IT Infrastructure'
  | 'Investments';

export type AssetCondition = 'Excellent' | 'Good' | 'Fair' | 'Needs Upgrade';
export type AssetStatus = 'Operational' | 'Under Maintenance' | 'Appreciating' | 'Retired';

export interface DigitalAsset {
  id: string;
  assetCode: string;
  name: string;
  category: DigitalAssetCategory;
  purchaseValueUsd: number;
  currentValueUsd: number;
  purchaseDate: string;
  annualDepreciationRate: number; // percentage, 0 for cash/investments if non-depreciating
  condition: AssetCondition;
  status: AssetStatus;
  location: string;
}

export interface MonthlyPerformance {
  month: string; // e.g. 'Jan 2026'
  shortMonth: string; // 'Jan'
  revenueUsd: number;
  interestIncomeUsd: number;
  feeIncomeUsd: number;
  expensesUsd: number;
  netProfitUsd: number;
  totalAssetsUsd: number;
  totalDepositsUsd: number;
  totalLoansUsd: number;
  equityUsd: number;
}

export interface FinancialKPIs {
  totalBankAssetsUsd: number;
  previousTotalAssetsUsd: number;
  totalDepositsUsd: number;
  totalLoansUsd: number;
  nonPerformingLoansUsd: number;
  totalLiabilitiesUsd: number;
  shareholdersEquityUsd: number;
  totalRevenueUsd: number;
  totalExpensesUsd: number;
  netProfitUsd: number;
  customerCount: number;
  activeCustomerCount: number;
  roaPercent: number;
  roePercent: number;
  nplRatioPercent: number;
  loanToDepositRatioPercent: number;
  netProfitMarginPercent: number;
  assetGrowthRatePercent: number;
}

export interface BankNotification {
  id: string;
  title: string;
  message: string;
  severity: 'info' | 'warning' | 'alert';
  timestamp: string;
  read: boolean;
  targetModule?: ModuleId;
}

export interface BankState {
  customers: Customer[];
  transactions: Transaction[];
  loans: Loan[];
  savings: SavingsAccount[];
  assets: DigitalAsset[];
  monthlyPerformance: MonthlyPerformance[];
  notifications: BankNotification[];
  lastUpdated: string;
}
