import { ModuleId, UserRole } from '../types/banking';

export interface RolePermissions {
  role: UserRole;
  displayName: string;
  department: string;
  summary: string;
  allowedModules: ModuleId[];
  canCreateCustomer: boolean;
  canEditCustomer: boolean;
  canDeleteCustomer: boolean;
  canExecuteTransaction: boolean;
  canManageLoans: boolean;
  canManageSavings: boolean;
  canManageAssets: boolean;
  canDeleteAssets: boolean;
  canExportReports: boolean;
  canResetDemoData: boolean;
}

export const ROLE_PERMISSIONS: Record<UserRole, RolePermissions> = {
  Administrator: {
    role: 'Administrator',
    displayName: 'Sophea Vireak',
    department: 'Enterprise Systems & Governance',
    summary: 'Full administrative control across all digital banking, asset, analytics, and system modules.',
    allowedModules: [
      'dashboard',
      'customers',
      'transactions',
      'spot-wallet',
      'exchange',
      'loans',
      'savings',
      'assets',
      'analytics',
      'reports',
      'assistant',
      'efmi',
      'settings',
    ],
    canCreateCustomer: true,
    canEditCustomer: true,
    canDeleteCustomer: true,
    canExecuteTransaction: true,
    canManageLoans: true,
    canManageSavings: true,
    canManageAssets: true,
    canDeleteAssets: true,
    canExportReports: true,
    canResetDemoData: true,
  },
  'Bank Manager': {
    role: 'Bank Manager',
    displayName: 'Kosal Narith',
    department: 'Commercial & Retail Banking Operations',
    summary: 'Executive oversight of deposits, credit approvals, asset valuation, and financial KPIs.',
    allowedModules: [
      'dashboard',
      'customers',
      'transactions',
      'spot-wallet',
      'exchange',
      'loans',
      'savings',
      'assets',
      'analytics',
      'reports',
      'assistant',
      'efmi',
      'settings',
    ],
    canCreateCustomer: true,
    canEditCustomer: true,
    canDeleteCustomer: false,
    canExecuteTransaction: true,
    canManageLoans: true,
    canManageSavings: true,
    canManageAssets: true,
    canDeleteAssets: false,
    canExportReports: true,
    canResetDemoData: false,
  },
  'Financial Analyst': {
    role: 'Financial Analyst',
    displayName: 'Malis Rattanak',
    department: 'Treasury, Risk & Financial Planning',
    summary: 'Focused on ROA/ROE analytics, asset valuation, financial statements, CSV exports, and AI risk review.',
    allowedModules: [
      'dashboard',
      'spot-wallet',
      'exchange',
      'assets',
      'analytics',
      'reports',
      'assistant',
      'efmi',
      'settings',
    ],
    canCreateCustomer: false,
    canEditCustomer: false,
    canDeleteCustomer: false,
    canExecuteTransaction: false,
    canManageLoans: false,
    canManageSavings: false,
    canManageAssets: true,
    canDeleteAssets: false,
    canExportReports: true,
    canResetDemoData: false,
  },
  'Customer Service Officer': {
    role: 'Customer Service Officer',
    displayName: 'Rithy Samnang',
    department: 'Digital Client Onboarding & Branch Desk',
    summary: 'Front-office digital onboarding, account updates, deposits, transfers, savings, and loan intake.',
    allowedModules: [
      'dashboard',
      'customers',
      'transactions',
      'spot-wallet',
      'exchange',
      'loans',
      'savings',
      'assistant',
      'efmi',
      'settings',
    ],
    canCreateCustomer: true,
    canEditCustomer: true,
    canDeleteCustomer: false,
    canExecuteTransaction: true,
    canManageLoans: true,
    canManageSavings: true,
    canManageAssets: false,
    canDeleteAssets: false,
    canExportReports: false,
    canResetDemoData: false,
  },
};

export const ALL_ROLES: UserRole[] = [
  'Administrator',
  'Bank Manager',
  'Financial Analyst',
  'Customer Service Officer',
];
