import React, { useEffect, useState } from 'react';
import {
  ShieldCheck,
  Database,
  RotateCcw,
  Check,
  SlidersHorizontal,
} from 'lucide-react';
import { CurrencyCode, UserRole } from '../types/banking';
import { ALL_ROLES, ROLE_PERMISSIONS } from '../config/roles';
import { bankingRepository } from '../services/storageAdapter';

interface SystemSettingsModuleProps {
  initialTab?: 'users' | 'preferences';
  currentRole: UserRole;
  onChangeRole: (role: UserRole) => void;
  currency: CurrencyCode;
  onChangeCurrency: (currency: CurrencyCode) => void;
  lastUpdated: string;
  onRequestResetDemoData: () => void;
  recordCounts: {
    customers: number;
    transactions: number;
    loans: number;
    savings: number;
    assets: number;
  };
}

export function SystemSettingsModule({
  initialTab = 'users',
  currentRole,
  onChangeRole,
  currency,
  onChangeCurrency,
  lastUpdated,
  onRequestResetDemoData,
  recordCounts,
}: SystemSettingsModuleProps) {
  const [tab, setTab] = useState<'users' | 'preferences'>(initialTab);
  const permissions = ROLE_PERMISSIONS[currentRole];

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  return (
    <div className="space-y-6">
      {/* Header & Tabs */}
      <div className="vexx-card p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-lg font-display font-semibold text-[#FFFFFF]">
            VEXX Governance &amp; System Settings
          </h2>
          <p className="text-xs text-[#8E9299] mt-0.5">
            Role-based access controls, display preferences, and local demonstration data management
          </p>
        </div>
        <div className="flex items-center gap-1 p-1 bg-[#141414] rounded-xl w-fit">
          <button
            type="button"
            onClick={() => setTab('users')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
              tab === 'users'
                ? 'bg-[#1C1C1E] text-[#FFFFFF] shadow-xs'
                : 'text-[#8E9299] hover:text-[#FFFFFF]'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>User Management</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('preferences')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
              tab === 'preferences'
                ? 'bg-[#1C1C1E] text-[#FFFFFF] shadow-xs'
                : 'text-[#8E9299] hover:text-[#FFFFFF]'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Settings</span>
          </button>
        </div>
      </div>

      {tab === 'users' ? (
        <div className="space-y-6">
          {/* Role Switch Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {ALL_ROLES.map((roleKey) => {
              const info = ROLE_PERMISSIONS[roleKey];
              const active = currentRole === roleKey;
              return (
                <div
                  key={roleKey}
                  className={`vexx-card p-5 flex flex-col justify-between gap-4 transition-colors ${
                    active ? 'ring-2 ring-blue-600 border-[#DFFF35]/40' : ''
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-10 h-10 rounded-xl flex items-center justify-center text-xs font-semibold ${
                            active
                              ? 'bg-[#DFFF35] text-[#000000]'
                              : 'bg-[#141414] text-[#FFFFFF]'
                          }`}
                        >
                          {info.displayName
                            .split(' ')
                            .map((n) => n[0])
                            .join('')}
                        </div>
                        <div>
                          <div className="text-sm font-display font-semibold text-[#FFFFFF]">
                            {info.displayName}
                          </div>
                          <div className="text-xs text-[#8E9299]">
                            {roleKey} · {info.department}
                          </div>
                        </div>
                      </div>
                      {active && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#DFFF35] shrink-0">
                          <Check className="w-3.5 h-3.5" />
                          Active
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#8E9299] mt-3 leading-relaxed">
                      {info.summary}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-[#222224]">
                    <span className="text-xs text-[#8E9299] tabular-nums">
                      {info.allowedModules.length} accessible modules
                    </span>
                    <button
                      type="button"
                      disabled={active}
                      onClick={() => onChangeRole(roleKey)}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                        active
                          ? 'bg-[#141414] text-[#636366] cursor-default'
                          : 'bg-[#DFFF35] hover:bg-[#C5E32B] text-[#000000]'
                      }`}
                    >
                      {active ? 'Current Role' : 'Switch to Role'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Permissions Matrix */}
          <div className="vexx-card overflow-hidden">
            <div className="px-5 py-4 border-b border-[#222224]">
              <h3 className="text-sm font-display font-semibold text-[#FFFFFF]">
                Role Permission Matrix
              </h3>
              <p className="text-xs text-[#8E9299]">
                Operational capabilities enforced live across VEXX modules
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#0A0A0A] border-b border-[#222224] text-[#8E9299] font-semibold">
                    <th className="py-3 px-4">Capability</th>
                    {ALL_ROLES.map((r) => (
                      <th key={r} className="py-3 px-4 text-center whitespace-nowrap">
                        {r}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#222224]">
                  {[
                    { label: 'Create Customers', key: 'canCreateCustomer' as const },
                    { label: 'Edit Customers', key: 'canEditCustomer' as const },
                    { label: 'Delete Customers', key: 'canDeleteCustomer' as const },
                    { label: 'Execute Transactions', key: 'canExecuteTransaction' as const },
                    { label: 'Manage Loans', key: 'canManageLoans' as const },
                    { label: 'Manage Savings', key: 'canManageSavings' as const },
                    { label: 'Manage Digital Assets', key: 'canManageAssets' as const },
                    { label: 'Delete Assets', key: 'canDeleteAssets' as const },
                    { label: 'Export CSV Reports', key: 'canExportReports' as const },
                    { label: 'Reset Demo Data', key: 'canResetDemoData' as const },
                  ].map((cap) => (
                    <tr key={cap.key} className="hover:bg-[#0A0A0A]/80">
                      <td className="py-2.5 px-4 font-medium text-[#FFFFFF]">{cap.label}</td>
                      {ALL_ROLES.map((r) => {
                        const allowed = ROLE_PERMISSIONS[r][cap.key];
                        return (
                          <td key={r} className="py-2.5 px-4 text-center">
                            <span
                              className={
                                allowed
                                  ? 'text-[#DFFF35] font-semibold'
                                  : 'text-[#8E9299]'
                              }
                            >
                              {allowed ? 'Allowed' : '—'}
                            </span>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Display Preferences */}
          <div className="vexx-card p-6 space-y-5">
            <div>
              <h3 className="text-base font-display font-semibold text-[#FFFFFF]">
                Regional &amp; Display Preferences
              </h3>
              <p className="text-xs text-[#8E9299] mt-0.5">
                Applied instantaneously across charts, ledgers, KPIs, and exports
              </p>
            </div>

            <div className="flex items-center justify-between py-3 border-y border-[#222224]">
              <div>
                <div className="text-sm font-medium text-[#FFFFFF]">Reporting Currency</div>
                <div className="text-xs text-[#8E9299]">
                  Reference FX rate: 1 USD = 4,080 KHR (demo rate)
                </div>
              </div>
              <div className="flex items-center p-1 bg-[#141414] rounded-xl">
                {(['USD', 'KHR'] as CurrencyCode[]).map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => onChangeCurrency(code)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                      currency === code
                        ? 'bg-[#DFFF35] text-[#000000]'
                        : 'text-[#8E9299] hover:text-[#FFFFFF]'
                    }`}
                  >
                    {code}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5 text-xs text-[#8E9299] leading-relaxed">
              <div className="font-semibold text-[#FFFFFF]">Demonstration Notice</div>
              <p>
                All customer profiles, account balances, loans, savings accounts, and asset records inside VEXX are fictional demonstration data created strictly for university FinTech and EFMI coursework. Do not connect real customer or banking credentials.
              </p>
            </div>
          </div>

          {/* Storage & Reset */}
          <div className="vexx-card p-6 space-y-5">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#DFFF35]/15 text-[#DFFF35] flex items-center justify-center shrink-0">
                <Database className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-display font-semibold text-[#FFFFFF]">
                  Local Persistence Ledger
                </h3>
                <p className="text-xs text-[#8E9299] mt-0.5">
                  Storage adapter: {bankingRepository.backendName} · Last saved{' '}
                  {new Date(lastUpdated).toLocaleString()}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {[
                { label: 'Customers', value: recordCounts.customers },
                { label: 'Transactions', value: recordCounts.transactions },
                { label: 'Loans', value: recordCounts.loans },
                { label: 'Savings', value: recordCounts.savings },
                { label: 'Assets', value: recordCounts.assets },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="p-3 rounded-xl bg-[#0A0A0A] border border-[#222224]"
                >
                  <div className="text-[11px] text-[#8E9299]">{stat.label}</div>
                  <div className="text-lg font-display font-bold text-[#FFFFFF] tabular-nums">
                    {stat.value}
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-[#222224] flex items-center justify-between gap-3">
              <p className="text-xs text-[#8E9299]">
                {permissions.canResetDemoData
                  ? 'Restore the original seed dataset across all modules.'
                  : 'Switch to Administrator role to reset demonstration data.'}
              </p>
              {permissions.canResetDemoData && (
                <button
                  type="button"
                  onClick={onRequestResetDemoData}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#F6465D]/15 hover:bg-[#F6465D]/20 text-[#F6465D] border border-[#F6465D]/45 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Demo</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
