import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Search,
  X,
  Users,
  ArrowLeftRight,
  Landmark,
  Server,
  ChevronRight,
} from 'lucide-react';
import {
  BankState,
  CurrencyCode,
  ModuleId,
} from '../../types/banking';
import { formatCurrency } from '../../utils/financialCalculations';
import { RolePermissions } from '../../config/roles';

interface GlobalSearchModalProps {
  open: boolean;
  onClose: () => void;
  state: BankState;
  currency: CurrencyCode;
  permissions: RolePermissions;
  onJumpToModule: (module: ModuleId) => void;
}

export function GlobalSearchModal({
  open,
  onClose,
  state,
  currency,
  permissions,
  onJumpToModule,
}: GlobalSearchModalProps) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return null;

    const customers = permissions.allowedModules.includes('customers')
      ? state.customers
          .filter(
            (c) =>
              c.fullName.toLowerCase().includes(q) ||
              c.accountNumber.toLowerCase().includes(q) ||
              c.province.toLowerCase().includes(q)
          )
          .slice(0, 4)
      : [];

    const transactions = permissions.allowedModules.includes('transactions')
      ? state.transactions
          .filter(
            (t) =>
              t.reference.toLowerCase().includes(q) ||
              t.customerName.toLowerCase().includes(q) ||
              t.description.toLowerCase().includes(q)
          )
          .slice(0, 4)
      : [];

    const loans = permissions.allowedModules.includes('loans')
      ? state.loans
          .filter(
            (l) =>
              l.loanNumber.toLowerCase().includes(q) ||
              l.customerName.toLowerCase().includes(q) ||
              l.purpose.toLowerCase().includes(q)
          )
          .slice(0, 3)
      : [];

    const assets = permissions.allowedModules.includes('assets')
      ? state.assets
          .filter(
            (a) =>
              a.name.toLowerCase().includes(q) ||
              a.assetCode.toLowerCase().includes(q) ||
              a.category.toLowerCase().includes(q)
          )
          .slice(0, 3)
      : [];

    return { customers, transactions, loans, assets };
  }, [query, state, permissions]);

  if (!open) return null;

  const totalMatches = results
    ? results.customers.length +
      results.transactions.length +
      results.loans.length +
      results.assets.length
    : 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Global Banking Search"
      className="fixed inset-0 z-[70] bg-black/80 backdrop-blur-xs flex items-start justify-center pt-[10vh] p-4"
      onClick={onClose}
    >
      <div
        className="bg-[#1C1C1E] border border-white/10 rounded-3xl w-full max-w-xl shadow-2xl overflow-hidden animate-modal-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-white/[0.08]">
          <Search className="w-4 h-4 text-[#DFFF35] shrink-0" />
          <label htmlFor="global-search-input" className="sr-only">
            Search customers, transactions, loans, or assets
          </label>
          <input
            ref={inputRef}
            id="global-search-input"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search customers, accounts, transactions, loans, assets..."
            className="flex-1 bg-transparent text-sm text-[#FFFFFF] placeholder:text-[#636366] focus:outline-none border-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close global search"
            className="w-8 h-8 rounded-full text-[#8E9299] hover:text-[#FFFFFF] hover:bg-[#2A2A2C] flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-2">
          {!results ? (
            <div className="p-6 text-center space-y-1">
              <p className="text-xs font-medium text-[#FFFFFF]">
                Quick jump across VEXX records
              </p>
              <p className="text-xs text-[#8E9299]">
                Try searching &ldquo;Sokha&rdquo;, &ldquo;KHQR&rdquo;, &ldquo;LN-KH&rdquo;, or &ldquo;Cloud&rdquo;.
              </p>
            </div>
          ) : totalMatches === 0 ? (
            <div className="p-8 text-center">
              <p className="text-xs font-medium text-[#8E9299]">
                No matching records for &ldquo;{query}&rdquo;
              </p>
            </div>
          ) : (
            <div className="space-y-3 p-1">
              {results.customers.length > 0 && (
                <div>
                  <div className="px-2.5 py-1 text-[11px] font-semibold text-[#636366]">
                    Customers &amp; Accounts
                  </div>
                  {results.customers.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        onJumpToModule('customers');
                        onClose();
                      }}
                      className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-2xl hover:bg-[#262626] text-left transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-full bg-[#2A2A2C] text-[#DFFF35] flex items-center justify-center shrink-0">
                          <Users className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-[#FFFFFF] truncate">
                            {c.fullName}
                          </div>
                          <div className="text-[11px] text-[#8E9299] font-mono truncate">
                            {c.accountNumber} · {c.accountType}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-xs font-mono font-semibold text-[#DFFF35] tabular-nums">
                          {formatCurrency(c.balanceUsd, currency)}
                        </span>
                        <ChevronRight className="w-3.5 h-3.5 text-[#636366]" />
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {results.transactions.length > 0 && (
                <div>
                  <div className="px-2.5 py-1 text-[11px] font-semibold text-[#636366]">
                    Transactions
                  </div>
                  {results.transactions.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        onJumpToModule('transactions');
                        onClose();
                      }}
                      className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-2xl hover:bg-[#262626] text-left transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-full bg-[#2A2A2C] text-[#FFFFFF] flex items-center justify-center shrink-0">
                          <ArrowLeftRight className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-[#FFFFFF] truncate">
                            {t.customerName} · {t.type}
                          </div>
                          <div className="text-[11px] text-[#8E9299] truncate">
                            {t.reference} · {t.description}
                          </div>
                        </div>
                      </div>
                      <span className="text-xs font-mono font-semibold text-[#FFFFFF] tabular-nums shrink-0">
                        {formatCurrency(t.amountUsd, currency)}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {results.loans.length > 0 && (
                <div>
                  <div className="px-2.5 py-1 text-[11px] font-semibold text-[#636366]">
                    Loans
                  </div>
                  {results.loans.map((l) => (
                    <button
                      key={l.id}
                      type="button"
                      onClick={() => {
                        onJumpToModule('loans');
                        onClose();
                      }}
                      className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-2xl hover:bg-[#262626] text-left transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-full bg-[#2A2A2C] text-[#DFFF35] flex items-center justify-center shrink-0">
                          <Landmark className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-[#FFFFFF] truncate">
                            {l.loanNumber} · {l.customerName}
                          </div>
                          <div className="text-[11px] text-[#8E9299] truncate">
                            {l.purpose}
                          </div>
                        </div>
                      </div>
                      <span className="text-xs font-mono font-semibold text-[#FFFFFF] tabular-nums shrink-0">
                        {formatCurrency(l.outstandingBalanceUsd, currency)}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {results.assets.length > 0 && (
                <div>
                  <div className="px-2.5 py-1 text-[11px] font-semibold text-[#636366]">
                    Digital Assets
                  </div>
                  {results.assets.map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => {
                        onJumpToModule('assets');
                        onClose();
                      }}
                      className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-2xl hover:bg-[#262626] text-left transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-full bg-[#2A2A2C] text-[#DFFF35] flex items-center justify-center shrink-0">
                          <Server className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-[#FFFFFF] truncate">
                            {a.name}
                          </div>
                          <div className="text-[11px] text-[#8E9299] truncate">
                            {a.assetCode} · {a.category}
                          </div>
                        </div>
                      </div>
                      <span className="text-xs font-mono font-semibold text-[#DFFF35] tabular-nums shrink-0">
                        {formatCurrency(a.currentValueUsd, currency)}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
