import React from 'react';
import {
  LayoutDashboard,
  Wallet,
  Landmark,
  BarChart3,
  Bot,
  Users,
  CreditCard,
  ArrowLeftRight,
  PiggyBank,
  Server,
  TrendingUp,
  FileSpreadsheet,
  GraduationCap,
  Repeat,
  Briefcase,
} from 'lucide-react';
import { ModuleId } from '../types/banking';
import { RolePermissions } from './roles';

export type PrimarySectionId =
  | 'dashboard'
  | 'banking'
  | 'financing'
  | 'assets-analytics'
  | 'ai-efmi';

export interface SectionTabItem {
  id: string;
  label: string;
  shortLabel?: string;
  module: ModuleId;
  subView?: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}

export interface PrimarySection {
  id: PrimarySectionId;
  label: string;
  mobileLabel: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  tabs: SectionTabItem[];
}

export const PRIMARY_SECTIONS: PrimarySection[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    mobileLabel: 'Home',
    description: 'Executive overview of assets, liabilities, earnings, and activity',
    icon: LayoutDashboard,
    tabs: [
      {
        id: 'dashboard',
        label: 'Overview',
        module: 'dashboard',
        description: 'Key balance sheet, profit, and activity metrics',
        icon: LayoutDashboard,
      },
    ],
  },
  {
    id: 'banking',
    label: 'Banking',
    mobileLabel: 'Banking',
    description: 'Customers, accounts, Spot Wallet, transactions, and exchange',
    icon: Wallet,
    tabs: [
      {
        id: 'customers',
        label: 'Customers',
        module: 'customers',
        subView: 'directory',
        description: 'Customer directory, profiles, and eKYC records',
        icon: Users,
      },
      {
        id: 'accounts',
        label: 'Accounts',
        module: 'customers',
        subView: 'accounts',
        description: 'Customer account cards with instant action shortcuts',
        icon: CreditCard,
      },
      {
        id: 'spot-wallet',
        label: 'Spot Wallet',
        shortLabel: 'Wallet',
        module: 'spot-wallet',
        description: 'Multi-currency & crypto portfolio with atomic ledger',
        icon: Briefcase,
      },
      {
        id: 'transactions',
        label: 'Transactions',
        shortLabel: 'Activity',
        module: 'transactions',
        subView: 'ledger',
        description: 'Deposits, withdrawals, transfers, and full ledger history',
        icon: ArrowLeftRight,
      },
      {
        id: 'exchange',
        label: 'Exchange',
        shortLabel: 'Exchange',
        module: 'exchange',
        description: 'Demo Forex & Crypto currency exchange with TradingView charts',
        icon: Repeat,
      },
    ],
  },
  {
    id: 'financing',
    label: 'Financing',
    mobileLabel: 'Financing',
    description: 'Loans, repayment schedules, savings plans, and interest calculators',
    icon: Landmark,
    tabs: [
      {
        id: 'loans',
        label: 'Loans & Repayments',
        shortLabel: 'Loans',
        module: 'loans',
        description: 'Loan applications, portfolio status, and amortization schedules',
        icon: Landmark,
      },
      {
        id: 'savings',
        label: 'Savings & Interest',
        shortLabel: 'Savings',
        module: 'savings',
        description: 'Savings accounts and compound interest projections',
        icon: PiggyBank,
      },
    ],
  },
  {
    id: 'assets-analytics',
    label: 'Assets & Analytics',
    mobileLabel: 'Assets',
    description: 'Digital bank assets, depreciation, financial KPIs, charts, and reports',
    icon: BarChart3,
    tabs: [
      {
        id: 'assets',
        label: 'Digital Assets',
        shortLabel: 'Assets',
        module: 'assets',
        subView: 'registry',
        description: 'Asset registry, valuation, and depreciation tracking',
        icon: Server,
      },
      {
        id: 'kpis',
        label: 'KPIs & Charts',
        shortLabel: 'KPIs',
        module: 'analytics',
        subView: 'kpis',
        description: 'ROA, ROE, NPL, LDR, and historical performance charts',
        icon: TrendingUp,
      },
      {
        id: 'reports',
        label: 'Financial Reports',
        shortLabel: 'Reports',
        module: 'reports',
        description: 'Balance sheet, income statement, and CSV exports',
        icon: FileSpreadsheet,
      },
    ],
  },
  {
    id: 'ai-efmi',
    label: 'AI & EFMI',
    mobileLabel: 'AI & EFMI',
    description: 'Financial diagnostics, risk insights, recommendations, and EFMI course links',
    icon: Bot,
    tabs: [
      {
        id: 'assistant',
        label: 'AI Financial Assistant',
        shortLabel: 'AI Assistant',
        module: 'assistant',
        description: 'Performance explanations, risk review, and recommendations',
        icon: Bot,
      },
      {
        id: 'efmi',
        label: 'EFMI Course',
        shortLabel: 'EFMI',
        module: 'efmi',
        description: 'Economics, Finance, and Management Information alignment',
        icon: GraduationCap,
      },
    ],
  },
];

export function findSectionForNav(
  module: ModuleId,
  subView?: string,
  navId?: string
): { section: PrimarySection | null; tab: SectionTabItem | null } {
  if (module === 'settings') {
    return { section: null, tab: null };
  }

  for (const section of PRIMARY_SECTIONS) {
    if (navId) {
      const byId = section.tabs.find((t) => t.id === navId);
      if (byId) return { section, tab: byId };
    }
    if (subView) {
      const bySub = section.tabs.find(
        (t) => t.module === module && t.subView === subView
      );
      if (bySub) return { section, tab: bySub };
    }
  }

  for (const section of PRIMARY_SECTIONS) {
    const byMod = section.tabs.find((t) => t.module === module);
    if (byMod) return { section, tab: byMod };
  }

  return { section: PRIMARY_SECTIONS[0], tab: PRIMARY_SECTIONS[0].tabs[0] };
}

export function getAllowedTabsForSection(
  section: PrimarySection,
  permissions: RolePermissions
): SectionTabItem[] {
  return section.tabs.filter((t) => permissions.allowedModules.includes(t.module));
}

export function isSectionAllowed(
  section: PrimarySection,
  permissions: RolePermissions
): boolean {
  return getAllowedTabsForSection(section, permissions).length > 0;
}
