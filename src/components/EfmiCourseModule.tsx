import React from 'react';
import { ArrowRight } from 'lucide-react';
import { CurrencyCode, FinancialKPIs, ModuleId } from '../types/banking';
import { formatCurrency, formatPercent } from '../utils/financialCalculations';

interface EfmiCourseModuleProps {
  kpis: FinancialKPIs;
  currency: CurrencyCode;
  onNavigate: (module: ModuleId) => void;
}

export function EfmiCourseModule({
  kpis,
  currency,
  onNavigate,
}: EfmiCourseModuleProps) {
  const pillars = [
    {
      number: '01. Economics',
      subtitle: 'Banking Efficiency, Productivity & Financial Inclusion',
      description:
        'Digital banking transforms costly brick-and-mortar branch workflows into automated mobile, KHQR, and web channels. Lower transaction marginal cost improves capital allocation productivity while expanding provincial financial inclusion across Cambodia.',
      liveMetricLabel: 'Active Digital Footprint',
      liveMetricValue: `${kpis.activeCustomerCount} active clients · ${formatPercent(kpis.netProfitMarginPercent)} operating margin`,
      actionLabel: 'Inspect Customer Inclusion',
      target: 'customers' as ModuleId,
    },
    {
      number: '02. Finance',
      subtitle: 'Digital Assets, Deposits, Loans, Profitability, ROA & ROE',
      description:
        'Traditional bank balance-sheet items—vault cash, commercial loan books, real estate, and IT equipment—are digitized into live valuation ledgers. Interest spread between deposits and loans drives net income, measured through ROA, ROE, LDR, and NPL ratios.',
      liveMetricLabel: 'Live Balance Sheet & Return',
      liveMetricValue: `${formatCurrency(kpis.totalBankAssetsUsd, currency, { compact: true })} Assets · ROA ${formatPercent(kpis.roaPercent)} · ROE ${formatPercent(kpis.roePercent)}`,
      actionLabel: 'Explore Financial KPIs',
      target: 'analytics' as ModuleId,
    },
    {
      number: '03. Management Information',
      subtitle: 'Data Management, Information Systems, KPI Dashboards & Decision-Making',
      description:
        'Integrated banking MIS unifies customer accounts, loan schedules, asset depreciation, and financial statements into a single real-time executive decision system with role-based governance and exportable reporting.',
      liveMetricLabel: 'Integrated MIS Output',
      liveMetricValue: `6 live statement views · CSV export & Role-Based Governance`,
      actionLabel: 'Open Financial Reports',
      target: 'reports' as ModuleId,
    },
  ];

  const transformationRows = [
    {
      traditional: 'Paper Passbooks & Physical Branch Queues',
      digital: 'Digital Customer Profiles, eKYC & Instant Mobile/KHQR Transfers',
      impact: 'Faster settlement & real-time deposit tracking',
    },
    {
      traditional: 'Manual Loan Filing & Static Spreadsheets',
      digital: 'Automated PMT Amortization, Repayment Schedules & NPL Watchlists',
      impact: 'Proactive credit risk control & accurate interest accrual',
    },
    {
      traditional: 'Physical Ledger Books for Property & Equipment',
      digital: 'Unified Digital Bank Asset Registry with Automated Depreciation',
      impact: 'Live asset valuation feeding Balance Sheet & ROA',
    },
    {
      traditional: 'Delayed End-of-Quarter Accounting Summaries',
      digital: 'Real-Time Executive KPI Dashboard & CSV Financial Statements',
      impact: 'Immediate data-driven management decisions',
    },
  ];

  return (
    <div className="space-y-6">
      <section className="vexx-hero-surface text-white rounded-3xl p-6 sm:p-7 space-y-2">
        <div className="text-xs font-medium text-[#DFFF35]">
          EFMI University Course Integration
        </div>
        <h2 className="text-xl sm:text-2xl font-display font-semibold text-balance">
          Economics, Finance &amp; Management Information in Digital Banking
        </h2>
        <p className="text-sm text-[#8E9299] max-w-3xl leading-relaxed">
          VEXX demonstrates how traditional physical and financial banking assets are transformed into an integrated digital ecosystem—connecting economic efficiency, financial valuation, and management information systems.
        </p>
      </section>

      {/* 3 EFMI Pillars */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {pillars.map((pillar) => (
          <section
            key={pillar.number}
            className="vexx-card p-5 flex flex-col justify-between space-y-4"
          >
            <div className="space-y-2">
              <div className="text-xs font-semibold text-[#DFFF35]">{pillar.number}</div>
              <h3 className="text-base font-display font-semibold text-[#FFFFFF]">
                {pillar.subtitle}
              </h3>
              <p className="text-xs text-[#8E9299] leading-relaxed">{pillar.description}</p>
            </div>

            <div className="pt-3 border-t border-[#222224] space-y-3">
              <div>
                <div className="text-[11px] font-medium text-[#8E9299]">
                  {pillar.liveMetricLabel}
                </div>
                <div className="text-xs font-mono font-semibold text-[#FFFFFF] tabular-nums mt-0.5">
                  {pillar.liveMetricValue}
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate(pillar.target)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#DFFF35] hover:text-[#DFFF35]"
              >
                <span>{pillar.actionLabel}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </section>
        ))}
      </div>

      {/* Physical-to-Digital Transformation Matrix */}
      <section className="vexx-card overflow-hidden">
        <div className="px-5 py-4 border-b border-[#222224]">
          <h3 className="text-base font-display font-semibold text-[#FFFFFF]">
            Traditional Banking vs. Digital Asset Transformation
          </h3>
          <p className="text-xs text-[#8E9299]">
            Mapping legacy banking operations to VEXX modules
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#222224] bg-[#222224]/70 text-xs font-semibold text-[#8E9299]">
                <th className="py-3 px-4">Traditional Physical Process</th>
                <th className="py-3 px-4">VEXX Digital Transformation</th>
                <th className="py-3 px-4">Measurable EFMI Value</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#222224] text-xs">
              {transformationRows.map((row) => (
                <tr key={row.traditional} className="hover:bg-[#222224]/70">
                  <td className="py-3 px-4 text-[#8E9299]">{row.traditional}</td>
                  <td className="py-3 px-4 font-semibold text-[#FFFFFF]">{row.digital}</td>
                  <td className="py-3 px-4 text-[#DFFF35]">{row.impact}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
