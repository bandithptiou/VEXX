import {
  BankNotification,
  BankState,
  Customer,
  DigitalAsset,
  Loan,
  MonthlyPerformance,
  SavingsAccount,
  Transaction,
} from '../types/banking';
import { calculateMonthlyInstallment } from '../utils/financialCalculations';

const DEMO_CUSTOMERS: Customer[] = [
  { id: 'cust-01', accountNumber: 'BX-KH-1001', fullName: 'Sokha Meas', email: 'sokha.meas@example.kh', phone: '+855 12 418 201', province: 'Phnom Penh', accountType: 'Business', balanceUsd: 428500, status: 'Active', kycVerified: true, joinedDate: '2024-02-14' },
  { id: 'cust-02', accountNumber: 'BX-KH-1002', fullName: 'Dara Pich', email: 'dara.pich@example.kh', phone: '+855 17 509 832', province: 'Phnom Penh', accountType: 'Savings', balanceUsd: 164200, status: 'Active', kycVerified: true, joinedDate: '2024-03-19' },
  { id: 'cust-03', accountNumber: 'BX-KH-1003', fullName: 'Bopha Chan', email: 'bopha.chan@example.kh', phone: '+855 89 312 440', province: 'Siem Reap', accountType: 'Business', balanceUsd: 312800, status: 'Active', kycVerified: true, joinedDate: '2024-04-08' },
  { id: 'cust-04', accountNumber: 'BX-KH-1004', fullName: 'Vuthy Keo', email: 'vuthy.keo@example.kh', phone: '+855 12 772 910', province: 'Battambang', accountType: 'Checking', balanceUsd: 95400, status: 'Active', kycVerified: true, joinedDate: '2024-05-22' },
  { id: 'cust-05', accountNumber: 'BX-KH-1005', fullName: 'Chenda Ros', email: 'chenda.ros@example.kh', phone: '+855 77 624 118', province: 'Phnom Penh', accountType: 'Savings', balanceUsd: 215000, status: 'Active', kycVerified: true, joinedDate: '2024-06-11' },
  { id: 'cust-06', accountNumber: 'BX-KH-1006', fullName: 'Ratanak Seng', email: 'ratanak.seng@example.kh', phone: '+855 92 841 305', province: 'Preah Sihanouk', accountType: 'Business', balanceUsd: 486000, status: 'Active', kycVerified: true, joinedDate: '2024-07-03' },
  { id: 'cust-07', accountNumber: 'BX-KH-1007', fullName: 'Kanya Lim', email: 'kanya.lim@example.kh', phone: '+855 15 294 610', province: 'Phnom Penh', accountType: 'Digital Wallet', balanceUsd: 42350, status: 'Active', kycVerified: true, joinedDate: '2024-08-15' },
  { id: 'cust-08', accountNumber: 'BX-KH-1008', fullName: 'Piseth Chhim', email: 'piseth.chhim@example.kh', phone: '+855 16 903 117', province: 'Kandal', accountType: 'Checking', balanceUsd: 118900, status: 'Active', kycVerified: true, joinedDate: '2024-09-09' },
  { id: 'cust-09', accountNumber: 'BX-KH-1009', fullName: 'Nary Tep', email: 'nary.tep@example.kh', phone: '+855 95 430 882', province: 'Kampot', accountType: 'Savings', balanceUsd: 147600, status: 'Active', kycVerified: true, joinedDate: '2024-10-18' },
  { id: 'cust-10', accountNumber: 'BX-KH-1010', fullName: 'Sovann Prak', email: 'sovann.prak@example.kh', phone: '+855 11 651 204', province: 'Kampong Cham', accountType: 'Business', balanceUsd: 274000, status: 'Active', kycVerified: true, joinedDate: '2024-11-26' },
  { id: 'cust-11', accountNumber: 'BX-KH-1011', fullName: 'Mony Sok', email: 'mony.sok@example.kh', phone: '+855 88 214 559', province: 'Phnom Penh', accountType: 'Digital Wallet', balanceUsd: 28400, status: 'Active', kycVerified: true, joinedDate: '2025-01-10' },
  { id: 'cust-12', accountNumber: 'BX-KH-1012', fullName: 'Chanthy Ouk', email: 'chanthy.ouk@example.kh', phone: '+855 12 912 643', province: 'Siem Reap', accountType: 'Savings', balanceUsd: 189500, status: 'Active', kycVerified: true, joinedDate: '2025-02-04' },
  { id: 'cust-13', accountNumber: 'BX-KH-1013', fullName: 'Visal Kong', email: 'visal.kong@example.kh', phone: '+855 70 385 112', province: 'Takeo', accountType: 'Checking', balanceUsd: 68750, status: 'Active', kycVerified: true, joinedDate: '2025-03-17' },
  { id: 'cust-14', accountNumber: 'BX-KH-1014', fullName: 'Phalla Nou', email: 'phalla.nou@example.kh', phone: '+855 17 823 490', province: 'Phnom Penh', accountType: 'Business', balanceUsd: 356000, status: 'Active', kycVerified: true, joinedDate: '2025-04-21' },
  { id: 'cust-15', accountNumber: 'BX-KH-1015', fullName: 'Borey Heng', email: 'borey.heng@example.kh', phone: '+855 85 512 908', province: 'Battambang', accountType: 'Checking', balanceUsd: 82100, status: 'Inactive', kycVerified: true, joinedDate: '2025-05-12' },
  { id: 'cust-16', accountNumber: 'BX-KH-1016', fullName: 'Sreymom Ly', email: 'sreymom.ly@example.kh', phone: '+855 96 447 231', province: 'Phnom Penh', accountType: 'Savings', balanceUsd: 134800, status: 'Active', kycVerified: true, joinedDate: '2025-06-29' },
  { id: 'cust-17', accountNumber: 'BX-KH-1017', fullName: 'Khemera Touch', email: 'khemera.touch@example.kh', phone: '+855 12 308 775', province: 'Preah Sihanouk', accountType: 'Business', balanceUsd: 268400, status: 'Active', kycVerified: true, joinedDate: '2025-08-05' },
  { id: 'cust-18', accountNumber: 'BX-KH-1018', fullName: 'Sopheaktra Yem', email: 'sopheaktra.yem@example.kh', phone: '+855 93 719 046', province: 'Kandal', accountType: 'Digital Wallet', balanceUsd: 36900, status: 'Active', kycVerified: true, joinedDate: '2025-09-14' },
  { id: 'cust-19', accountNumber: 'BX-KH-1019', fullName: 'Thida Mao', email: 'thida.mao@example.kh', phone: '+855 10 882 315', province: 'Kampot', accountType: 'Savings', balanceUsd: 94300, status: 'Active', kycVerified: true, joinedDate: '2025-10-23' },
  { id: 'cust-20', accountNumber: 'BX-KH-1020', fullName: 'Channarith Sun', email: 'channarith.sun@example.kh', phone: '+855 12 645 991', province: 'Phnom Penh', accountType: 'Checking', balanceUsd: 112400, status: 'Frozen', kycVerified: false, joinedDate: '2025-11-30' },
  { id: 'cust-21', accountNumber: 'BX-KH-1021', fullName: 'Makara Duong', email: 'makara.duong@example.kh', phone: '+855 78 519 420', province: 'Banteay Meanchey', accountType: 'Business', balanceUsd: 198500, status: 'Active', kycVerified: true, joinedDate: '2026-01-18' },
  { id: 'cust-22', accountNumber: 'BX-KH-1022', fullName: 'Kanha Vong', email: 'kanha.vong@example.kh', phone: '+855 98 304 612', province: 'Phnom Penh', accountType: 'Savings', balanceUsd: 126700, status: 'Active', kycVerified: true, joinedDate: '2026-03-07' },
];

const DEMO_TRANSACTIONS: Transaction[] = [
  { id: 'tx-01', reference: 'TXN-261215-01', customerId: 'cust-01', customerName: 'Sokha Meas', accountNumber: 'BX-KH-1001', type: 'Deposit', amountUsd: 45000, channel: 'Digital Branch', status: 'Completed', date: '2026-12-15', description: 'Wholesale rice export settlement' },
  { id: 'tx-02', reference: 'TXN-261214-02', customerId: 'cust-06', customerName: 'Ratanak Seng', accountNumber: 'BX-KH-1006', recipientCustomerId: 'cust-03', recipientName: 'Bopha Chan', recipientAccountNumber: 'BX-KH-1003', type: 'Transfer', amountUsd: 18500, channel: 'Web Portal', status: 'Completed', date: '2026-12-14', description: 'Logistics & port clearance invoice #409' },
  { id: 'tx-03', reference: 'TXN-261214-03', customerId: 'cust-07', customerName: 'Kanya Lim', accountNumber: 'BX-KH-1007', type: 'Withdrawal', amountUsd: 2400, channel: 'KHQR', status: 'Completed', date: '2026-12-14', description: 'Retail supplier KHQR settlement' },
  { id: 'tx-04', reference: 'TXN-261213-04', customerId: 'cust-14', customerName: 'Phalla Nou', accountNumber: 'BX-KH-1014', type: 'Deposit', amountUsd: 62000, channel: 'Web Portal', status: 'Completed', date: '2026-12-13', description: 'Construction milestone tranche B' },
  { id: 'tx-05', reference: 'TXN-261212-05', customerId: 'cust-20', customerName: 'Channarith Sun', accountNumber: 'BX-KH-1020', type: 'Withdrawal', amountUsd: 38000, channel: 'Web Portal', status: 'Flagged', date: '2026-12-12', description: 'Unusual cross-border wire hold for KYC' },
  { id: 'tx-06', reference: 'TXN-261212-06', customerId: 'cust-02', customerName: 'Dara Pich', accountNumber: 'BX-KH-1002', recipientCustomerId: 'cust-05', recipientName: 'Chenda Ros', recipientAccountNumber: 'BX-KH-1005', type: 'Transfer', amountUsd: 6500, channel: 'Mobile App', status: 'Completed', date: '2026-12-12', description: 'Consultancy retainer transfer' },
  { id: 'tx-07', reference: 'TXN-261211-07', customerId: 'cust-03', customerName: 'Bopha Chan', accountNumber: 'BX-KH-1003', type: 'Deposit', amountUsd: 29400, channel: 'KHQR', status: 'Completed', date: '2026-12-11', description: 'Siem Reap hospitality merchant batch' },
  { id: 'tx-08', reference: 'TXN-261210-08', customerId: 'cust-10', customerName: 'Sovann Prak', accountNumber: 'BX-KH-1010', type: 'Withdrawal', amountUsd: 14200, channel: 'Digital Branch', status: 'Completed', date: '2026-12-10', description: 'Agribusiness seasonal payroll' },
  { id: 'tx-09', reference: 'TXN-261209-09', customerId: 'cust-12', customerName: 'Chanthy Ouk', accountNumber: 'BX-KH-1012', type: 'Deposit', amountUsd: 15000, channel: 'Mobile App', status: 'Completed', date: '2026-12-09', description: 'Tourism tour package receipts' },
  { id: 'tx-10', reference: 'TXN-261208-10', customerId: 'cust-04', customerName: 'Vuthy Keo', accountNumber: 'BX-KH-1004', recipientCustomerId: 'cust-13', recipientName: 'Visal Kong', recipientAccountNumber: 'BX-KH-1013', type: 'Transfer', amountUsd: 4800, channel: 'Mobile App', status: 'Completed', date: '2026-12-08', description: 'Rice mill equipment parts' },
  { id: 'tx-11', reference: 'TXN-261207-11', customerId: 'cust-17', customerName: 'Khemera Touch', accountNumber: 'BX-KH-1017', type: 'Deposit', amountUsd: 52000, channel: 'Web Portal', status: 'Completed', date: '2026-12-07', description: 'Coastal warehouse lease deposit' },
  { id: 'tx-12', reference: 'TXN-261206-12', customerId: 'cust-08', customerName: 'Piseth Chhim', accountNumber: 'BX-KH-1008', type: 'Withdrawal', amountUsd: 8900, channel: 'KHQR', status: 'Completed', date: '2026-12-06', description: 'Inventory restocking payment' },
  { id: 'tx-13', reference: 'TXN-261205-13', customerId: 'cust-11', customerName: 'Mony Sok', accountNumber: 'BX-KH-1011', type: 'Deposit', amountUsd: 4200, channel: 'Mobile App', status: 'Completed', date: '2026-12-05', description: 'Freelance UX design invoice' },
  { id: 'tx-14', reference: 'TXN-261204-14', customerId: 'cust-05', customerName: 'Chenda Ros', accountNumber: 'BX-KH-1005', recipientCustomerId: 'cust-16', recipientName: 'Sreymom Ly', recipientAccountNumber: 'BX-KH-1016', type: 'Transfer', amountUsd: 11200, channel: 'Web Portal', status: 'Completed', date: '2026-12-04', description: 'Property management settlement' },
  { id: 'tx-15', reference: 'TXN-261203-15', customerId: 'cust-21', customerName: 'Makara Duong', accountNumber: 'BX-KH-1021', type: 'Deposit', amountUsd: 33500, channel: 'Digital Branch', status: 'Completed', date: '2026-12-03', description: 'Cross-border trade receivables' },
  { id: 'tx-16', reference: 'TXN-261202-16', customerId: 'cust-09', customerName: 'Nary Tep', accountNumber: 'BX-KH-1009', type: 'Withdrawal', amountUsd: 3600, channel: 'Mobile App', status: 'Completed', date: '2026-12-02', description: 'Pepper farm packaging supplies' },
  { id: 'tx-17', reference: 'TXN-261201-17', customerId: 'cust-22', customerName: 'Kanha Vong', accountNumber: 'BX-KH-1022', type: 'Deposit', amountUsd: 19800, channel: 'Mobile App', status: 'Completed', date: '2026-12-01', description: 'E-commerce monthly payout' },
  { id: 'tx-18', reference: 'TXN-261129-18', customerId: 'cust-01', customerName: 'Sokha Meas', accountNumber: 'BX-KH-1001', recipientCustomerId: 'cust-10', recipientName: 'Sovann Prak', recipientAccountNumber: 'BX-KH-1010', type: 'Transfer', amountUsd: 27500, channel: 'Web Portal', status: 'Completed', date: '2026-11-29', description: 'Grain supply contract #18' },
  { id: 'tx-19', reference: 'TXN-261127-19', customerId: 'cust-18', customerName: 'Sopheaktra Yem', accountNumber: 'BX-KH-1018', type: 'Deposit', amountUsd: 7800, channel: 'KHQR', status: 'Completed', date: '2026-11-27', description: 'Digital retail kiosk collections' },
  { id: 'tx-20', reference: 'TXN-261125-20', customerId: 'cust-19', customerName: 'Thida Mao', accountNumber: 'BX-KH-1019', type: 'Withdrawal', amountUsd: 5100, channel: 'Mobile App', status: 'Completed', date: '2026-11-25', description: 'Boutique resort renovation' },
  { id: 'tx-21', reference: 'TXN-261123-21', customerId: 'cust-14', customerName: 'Phalla Nou', accountNumber: 'BX-KH-1014', recipientCustomerId: 'cust-08', recipientName: 'Piseth Chhim', recipientAccountNumber: 'BX-KH-1008', type: 'Transfer', amountUsd: 16400, channel: 'Web Portal', status: 'Completed', date: '2026-11-23', description: 'Electrical contracting milestone' },
  { id: 'tx-22', reference: 'TXN-261121-22', customerId: 'cust-06', customerName: 'Ratanak Seng', accountNumber: 'BX-KH-1006', type: 'Deposit', amountUsd: 74000, channel: 'Digital Branch', status: 'Completed', date: '2026-11-21', description: 'Freight forwarding settlement' },
  { id: 'tx-23', reference: 'TXN-261119-23', customerId: 'cust-15', customerName: 'Borey Heng', accountNumber: 'BX-KH-1015', type: 'Withdrawal', amountUsd: 2150, channel: 'Mobile App', status: 'Pending', date: '2026-11-19', description: 'Scheduled vendor clearing' },
  { id: 'tx-24', reference: 'TXN-261117-24', customerId: 'cust-03', customerName: 'Bopha Chan', accountNumber: 'BX-KH-1003', recipientCustomerId: 'cust-12', recipientName: 'Chanthy Ouk', recipientAccountNumber: 'BX-KH-1012', type: 'Transfer', amountUsd: 9300, channel: 'KHQR', status: 'Completed', date: '2026-11-17', description: 'Hotel catering partnership' },
  { id: 'tx-25', reference: 'TXN-261115-25', customerId: 'cust-16', customerName: 'Sreymom Ly', accountNumber: 'BX-KH-1016', type: 'Deposit', amountUsd: 12400, channel: 'Mobile App', status: 'Completed', date: '2026-11-15', description: 'Clinic pharmacy revenue' },
  { id: 'tx-26', reference: 'TXN-261113-26', customerId: 'cust-04', customerName: 'Vuthy Keo', accountNumber: 'BX-KH-1004', type: 'Deposit', amountUsd: 18900, channel: 'Digital Branch', status: 'Completed', date: '2026-11-13', description: 'Agricultural co-op payout' },
  { id: 'tx-27', reference: 'TXN-261111-27', customerId: 'cust-13', customerName: 'Visal Kong', accountNumber: 'BX-KH-1013', type: 'Withdrawal', amountUsd: 4300, channel: 'KHQR', status: 'Completed', date: '2026-11-11', description: 'Hardware wholesale payment' },
  { id: 'tx-28', reference: 'TXN-261109-28', customerId: 'cust-17', customerName: 'Khemera Touch', accountNumber: 'BX-KH-1017', recipientCustomerId: 'cust-21', recipientName: 'Makara Duong', recipientAccountNumber: 'BX-KH-1021', type: 'Transfer', amountUsd: 22000, channel: 'Web Portal', status: 'Completed', date: '2026-11-09', description: 'Import customs escrow' },
  { id: 'tx-29', reference: 'TXN-261107-29', customerId: 'cust-02', customerName: 'Dara Pich', accountNumber: 'BX-KH-1002', type: 'Deposit', amountUsd: 21500, channel: 'Mobile App', status: 'Completed', date: '2026-11-07', description: 'Software licensing fee receipt' },
  { id: 'tx-30', reference: 'TXN-261105-30', customerId: 'cust-10', customerName: 'Sovann Prak', accountNumber: 'BX-KH-1010', type: 'Deposit', amountUsd: 31000, channel: 'Digital Branch', status: 'Completed', date: '2026-11-05', description: 'Cashew export proceeds' },
  { id: 'tx-31', reference: 'TXN-261103-31', customerId: 'cust-07', customerName: 'Kanya Lim', accountNumber: 'BX-KH-1007', type: 'Deposit', amountUsd: 6400, channel: 'KHQR', status: 'Completed', date: '2026-11-03', description: 'Boutique store weekend receipts' },
  { id: 'tx-32', reference: 'TXN-261101-32', customerId: 'cust-11', customerName: 'Mony Sok', accountNumber: 'BX-KH-1011', type: 'Withdrawal', amountUsd: 1850, channel: 'Mobile App', status: 'Completed', date: '2026-11-01', description: 'Cloud workstation equipment' },
];

function makeLoan(
  id: string,
  loanNumber: string,
  customerId: string,
  customerName: string,
  purpose: string,
  principalUsd: number,
  annualInterestRate: number,
  durationMonths: number,
  monthsPaid: number,
  outstandingBalanceUsd: number,
  status: Loan['status'],
  startDate: string
): Loan {
  return {
    id,
    loanNumber,
    customerId,
    customerName,
    purpose,
    principalUsd,
    annualInterestRate,
    durationMonths,
    monthlyInstallmentUsd: calculateMonthlyInstallment(
      principalUsd,
      annualInterestRate,
      durationMonths
    ),
    outstandingBalanceUsd,
    monthsPaid,
    status,
    startDate,
  };
}

const DEMO_LOANS: Loan[] = [
  makeLoan('ln-01', 'LN-KH-201', 'cust-01', 'Sokha Meas', 'Automated Rice Milling Expansion', 480000, 8.5, 48, 10, 392500, 'Active', '2026-02-01'),
  makeLoan('ln-02', 'LN-KH-202', 'cust-03', 'Bopha Chan', 'Boutique Hotel Solar Retrofit', 320000, 9.0, 36, 8, 256400, 'Active', '2026-04-01'),
  makeLoan('ln-03', 'LN-KH-203', 'cust-06', 'Ratanak Seng', 'Port Cold-Storage Fleet', 550000, 8.25, 60, 11, 468900, 'Active', '2026-01-15'),
  makeLoan('ln-04', 'LN-KH-204', 'cust-14', 'Phalla Nou', 'Commercial Retail Complex Phase II', 410000, 9.2, 48, 7, 361000, 'Active', '2026-05-01'),
  makeLoan('ln-05', 'LN-KH-205', 'cust-10', 'Sovann Prak', 'Cashew Processing Equipment', 280000, 8.8, 36, 9, 218500, 'Active', '2026-03-01'),
  makeLoan('ln-06', 'LN-KH-206', 'cust-17', 'Khemera Touch', 'Coastal Logistics Warehouse', 360000, 9.1, 48, 6, 322400, 'Active', '2026-06-01'),
  makeLoan('ln-07', 'LN-KH-207', 'cust-21', 'Makara Duong', 'Cross-Border Distribution Hub', 240000, 9.4, 36, 5, 211800, 'Active', '2026-07-01'),
  makeLoan('ln-08', 'LN-KH-208', 'cust-04', 'Vuthy Keo', 'SME Working Capital Line', 140000, 10.2, 24, 9, 92400, 'Active', '2026-03-15'),
  makeLoan('ln-09', 'LN-KH-209', 'cust-08', 'Piseth Chhim', 'Distribution Van Fleet', 115000, 9.8, 24, 6, 88600, 'Active', '2026-06-15'),
  makeLoan('ln-10', 'LN-KH-210', 'cust-20', 'Channarith Sun', 'Import Inventory Financing', 120000, 11.5, 24, 3, 106500, 'Non-Performing', '2026-04-10'),
  makeLoan('ln-11', 'LN-KH-211', 'cust-05', 'Chenda Ros', 'Medical Clinic Diagnostic Equipment', 175000, 8.75, 36, 10, 132100, 'Active', '2026-02-10'),
  makeLoan('ln-12', 'LN-KH-212', 'cust-02', 'Dara Pich', 'SaaS Cloud Infrastructure Bridge', 85000, 8.5, 12, 12, 0, 'Paid Off', '2025-12-01'),
];

const DEMO_SAVINGS: SavingsAccount[] = [
  { id: 'sav-01', accountCode: 'SAV-KH-301', customerId: 'cust-02', customerName: 'Dara Pich', initialDepositUsd: 120000, currentBalanceUsd: 126480, annualInterestRate: 5.4, term: '12 Months', startDate: '2026-01-15', maturityDate: '2027-01-15', status: 'Active' },
  { id: 'sav-02', accountCode: 'SAV-KH-302', customerId: 'cust-05', customerName: 'Chenda Ros', initialDepositUsd: 150000, currentBalanceUsd: 159120, annualInterestRate: 6.1, term: '24 Months', startDate: '2025-12-01', maturityDate: '2027-12-01', status: 'Active' },
  { id: 'sav-03', accountCode: 'SAV-KH-303', customerId: 'cust-09', customerName: 'Nary Tep', initialDepositUsd: 90000, currentBalanceUsd: 92430, annualInterestRate: 4.8, term: '6 Months', startDate: '2026-06-10', maturityDate: '2026-12-10', status: 'Matured' },
  { id: 'sav-04', accountCode: 'SAV-KH-304', customerId: 'cust-12', customerName: 'Chanthy Ouk', initialDepositUsd: 110000, currentBalanceUsd: 115280, annualInterestRate: 5.2, term: '12 Months', startDate: '2026-02-20', maturityDate: '2027-02-20', status: 'Active' },
  { id: 'sav-05', accountCode: 'SAV-KH-305', customerId: 'cust-16', customerName: 'Sreymom Ly', initialDepositUsd: 75000, currentBalanceUsd: 77850, annualInterestRate: 4.2, term: 'Flexible', startDate: '2026-03-14', maturityDate: '2027-03-14', status: 'Active' },
  { id: 'sav-06', accountCode: 'SAV-KH-306', customerId: 'cust-19', customerName: 'Thida Mao', initialDepositUsd: 65000, currentBalanceUsd: 68120, annualInterestRate: 5.5, term: '12 Months', startDate: '2026-04-05', maturityDate: '2027-04-05', status: 'Active' },
  { id: 'sav-07', accountCode: 'SAV-KH-307', customerId: 'cust-22', customerName: 'Kanha Vong', initialDepositUsd: 80000, currentBalanceUsd: 83400, annualInterestRate: 5.0, term: '12 Months', startDate: '2026-05-12', maturityDate: '2027-05-12', status: 'Active' },
  { id: 'sav-08', accountCode: 'SAV-KH-308', customerId: 'cust-01', customerName: 'Sokha Meas', initialDepositUsd: 200000, currentBalanceUsd: 211600, annualInterestRate: 5.8, term: '24 Months', startDate: '2026-01-05', maturityDate: '2028-01-05', status: 'Active' },
];

const DEMO_ASSETS: DigitalAsset[] = [
  { id: 'ast-01', assetCode: 'AST-CCE-001', name: 'NBC Central Bank Reserve & Vault Cash', category: 'Cash & Cash Equivalents', purchaseValueUsd: 940000, currentValueUsd: 940000, purchaseDate: '2025-01-01', annualDepreciationRate: 0, condition: 'Excellent', status: 'Operational', location: 'Phnom Penh Head Office' },
  { id: 'ast-02', assetCode: 'AST-CCE-002', name: 'KHQR Instant Settlement Liquidity Pool', category: 'Cash & Cash Equivalents', purchaseValueUsd: 420000, currentValueUsd: 420000, purchaseDate: '2025-03-15', annualDepreciationRate: 0, condition: 'Excellent', status: 'Operational', location: 'Digital Clearing Node' },
  { id: 'ast-03', assetCode: 'AST-LNA-003', name: 'Digital SME & Commercial Loan Book', category: 'Loans & Advances', purchaseValueUsd: 2651100, currentValueUsd: 2651100, purchaseDate: '2026-01-01', annualDepreciationRate: 0, condition: 'Good', status: 'Operational', location: 'Core Credit Ledger' },
  { id: 'ast-04', assetCode: 'AST-BLD-004', name: 'VEXX Digital Tower — Daun Penh HQ', category: 'Buildings & Properties', purchaseValueUsd: 950000, currentValueUsd: 912000, purchaseDate: '2023-06-01', annualDepreciationRate: 2.5, condition: 'Excellent', status: 'Operational', location: 'Phnom Penh' },
  { id: 'ast-05', assetCode: 'AST-BLD-005', name: 'Siem Reap Smart Banking Hub', category: 'Buildings & Properties', purchaseValueUsd: 380000, currentValueUsd: 361000, purchaseDate: '2024-02-15', annualDepreciationRate: 2.5, condition: 'Good', status: 'Operational', location: 'Siem Reap' },
  { id: 'ast-06', assetCode: 'AST-EQP-006', name: 'Smart Self-Service Kiosks & Cash Recyclers (18 Units)', category: 'Equipment', purchaseValueUsd: 216000, currentValueUsd: 168500, purchaseDate: '2024-05-10', annualDepreciationRate: 12, condition: 'Good', status: 'Operational', location: 'National Network' },
  { id: 'ast-07', assetCode: 'AST-EQP-007', name: 'Biometric eKYC Verification Terminals', category: 'Equipment', purchaseValueUsd: 84000, currentValueUsd: 64200, purchaseDate: '2024-09-20', annualDepreciationRate: 15, condition: 'Excellent', status: 'Operational', location: 'All Digital Hubs' },
  { id: 'ast-08', assetCode: 'AST-ITI-008', name: 'Core Banking Cloud Cluster & API Gateway', category: 'IT Infrastructure', purchaseValueUsd: 340000, currentValueUsd: 255000, purchaseDate: '2024-04-01', annualDepreciationRate: 20, condition: 'Excellent', status: 'Operational', location: 'Primary Data Center' },
  { id: 'ast-09', assetCode: 'AST-ITI-009', name: 'AI Fraud Detection & Cybersecurity SOC Stack', category: 'IT Infrastructure', purchaseValueUsd: 195000, currentValueUsd: 156000, purchaseDate: '2025-01-20', annualDepreciationRate: 18, condition: 'Excellent', status: 'Operational', location: 'Security Operations Center' },
  { id: 'ast-10', assetCode: 'AST-ITI-010', name: 'Disaster Recovery & Backup Storage Array', category: 'IT Infrastructure', purchaseValueUsd: 125000, currentValueUsd: 92500, purchaseDate: '2024-07-12', annualDepreciationRate: 16, condition: 'Fair', status: 'Under Maintenance', location: 'Secondary Data Center' },
  { id: 'ast-11', assetCode: 'AST-INV-011', name: 'Cambodia Government Treasury Bills Portfolio', category: 'Investments', purchaseValueUsd: 450000, currentValueUsd: 472500, purchaseDate: '2025-06-01', annualDepreciationRate: 0, condition: 'Excellent', status: 'Appreciating', location: 'Treasury Desk' },
  { id: 'ast-12', assetCode: 'AST-INV-012', name: 'ASEAN Green FinTech Bond Allocation', category: 'Investments', purchaseValueUsd: 240000, currentValueUsd: 254400, purchaseDate: '2025-09-15', annualDepreciationRate: 0, condition: 'Excellent', status: 'Appreciating', location: 'Treasury Desk' },
];

const DEMO_MONTHLY_PERFORMANCE: MonthlyPerformance[] = [
  { month: 'Jan 2026', shortMonth: 'Jan', revenueUsd: 41200, interestIncomeUsd: 31800, feeIncomeUsd: 9400, expensesUsd: 27400, netProfitUsd: 13800, totalAssetsUsd: 5420000, totalDepositsUsd: 3820000, totalLoansUsd: 2180000, equityUsd: 1120000 },
  { month: 'Feb 2026', shortMonth: 'Feb', revenueUsd: 43100, interestIncomeUsd: 33200, feeIncomeUsd: 9900, expensesUsd: 28100, netProfitUsd: 15000, totalAssetsUsd: 5510000, totalDepositsUsd: 3910000, totalLoansUsd: 2240000, equityUsd: 1135000 },
  { month: 'Mar 2026', shortMonth: 'Mar', revenueUsd: 44800, interestIncomeUsd: 34500, feeIncomeUsd: 10300, expensesUsd: 28600, netProfitUsd: 16200, totalAssetsUsd: 5620000, totalDepositsUsd: 3990000, totalLoansUsd: 2310000, equityUsd: 1151000 },
  { month: 'Apr 2026', shortMonth: 'Apr', revenueUsd: 45900, interestIncomeUsd: 35300, feeIncomeUsd: 10600, expensesUsd: 29200, netProfitUsd: 16700, totalAssetsUsd: 5710000, totalDepositsUsd: 4060000, totalLoansUsd: 2360000, equityUsd: 1168000 },
  { month: 'May 2026', shortMonth: 'May', revenueUsd: 47600, interestIncomeUsd: 36700, feeIncomeUsd: 10900, expensesUsd: 29800, netProfitUsd: 17800, totalAssetsUsd: 5830000, totalDepositsUsd: 4150000, totalLoansUsd: 2420000, equityUsd: 1186000 },
  { month: 'Jun 2026', shortMonth: 'Jun', revenueUsd: 49200, interestIncomeUsd: 37900, feeIncomeUsd: 11300, expensesUsd: 30400, netProfitUsd: 18800, totalAssetsUsd: 5940000, totalDepositsUsd: 4230000, totalLoansUsd: 2475000, equityUsd: 1205000 },
  { month: 'Jul 2026', shortMonth: 'Jul', revenueUsd: 50400, interestIncomeUsd: 38800, feeIncomeUsd: 11600, expensesUsd: 30900, netProfitUsd: 19500, totalAssetsUsd: 6040000, totalDepositsUsd: 4310000, totalLoansUsd: 2510000, equityUsd: 1224000 },
  { month: 'Aug 2026', shortMonth: 'Aug', revenueUsd: 51800, interestIncomeUsd: 39900, feeIncomeUsd: 11900, expensesUsd: 31500, netProfitUsd: 20300, totalAssetsUsd: 6150000, totalDepositsUsd: 4390000, totalLoansUsd: 2545000, equityUsd: 1245000 },
  { month: 'Sep 2026', shortMonth: 'Sep', revenueUsd: 53400, interestIncomeUsd: 41200, feeIncomeUsd: 12200, expensesUsd: 32100, netProfitUsd: 21300, totalAssetsUsd: 6270000, totalDepositsUsd: 4480000, totalLoansUsd: 2580000, equityUsd: 1266000 },
  { month: 'Oct 2026', shortMonth: 'Oct', revenueUsd: 54900, interestIncomeUsd: 42300, feeIncomeUsd: 12600, expensesUsd: 32700, netProfitUsd: 22200, totalAssetsUsd: 6390000, totalDepositsUsd: 4570000, totalLoansUsd: 2610000, equityUsd: 1288000 },
  { month: 'Nov 2026', shortMonth: 'Nov', revenueUsd: 56200, interestIncomeUsd: 43200, feeIncomeUsd: 13000, expensesUsd: 33200, netProfitUsd: 23000, totalAssetsUsd: 6490000, totalDepositsUsd: 4650000, totalLoansUsd: 2630000, equityUsd: 1311000 },
  { month: 'Dec 2026', shortMonth: 'Dec', revenueUsd: 58100, interestIncomeUsd: 44600, feeIncomeUsd: 13500, expensesUsd: 33900, netProfitUsd: 24200, totalAssetsUsd: 6747200, totalDepositsUsd: 4778130, totalLoansUsd: 2651100, equityUsd: 1335000 },
];

const DEMO_NOTIFICATIONS: BankNotification[] = [
  {
    id: 'notif-1',
    title: 'NPL Credit Watchlist Alert',
    message: 'Loan LN-KH-210 (Channarith Sun · $106,500) is classified Non-Performing.',
    severity: 'alert',
    timestamp: '2026-12-15 08:20',
    read: false,
    targetModule: 'loans',
  },
  {
    id: 'notif-2',
    title: 'Flagged Wire Hold',
    message: 'Transaction TXN-261212-05 ($38,000) flagged pending KYC verification.',
    severity: 'warning',
    timestamp: '2026-12-14 16:45',
    read: false,
    targetModule: 'transactions',
  },
  {
    id: 'notif-3',
    title: 'Term Savings Matured',
    message: 'Account SAV-KH-303 (Nary Tep · $92,430) has reached 6-month maturity.',
    severity: 'info',
    timestamp: '2026-12-10 09:00',
    read: false,
    targetModule: 'savings',
  },
  {
    id: 'notif-4',
    title: 'IT Asset Maintenance Window',
    message: 'AST-ITI-010 Backup Storage Array flagged for scheduled maintenance.',
    severity: 'warning',
    timestamp: '2026-12-09 14:15',
    read: true,
    targetModule: 'assets',
  },
];

export function createInitialBankState(): BankState {
  return {
    customers: DEMO_CUSTOMERS.map((c) => ({ ...c })),
    transactions: DEMO_TRANSACTIONS.map((t) => ({ ...t })),
    loans: DEMO_LOANS.map((l) => ({ ...l })),
    savings: DEMO_SAVINGS.map((s) => ({ ...s })),
    assets: DEMO_ASSETS.map((a) => ({ ...a })),
    monthlyPerformance: DEMO_MONTHLY_PERFORMANCE.map((m) => ({ ...m })),
    notifications: DEMO_NOTIFICATIONS.map((n) => ({ ...n })),
    lastUpdated: new Date().toISOString(),
  };
}
