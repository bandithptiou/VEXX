import React, { useEffect, useMemo, useState } from 'react';
import {
  Search,
  ArrowDownLeft,
  ArrowUpRight,
  ArrowLeftRight,
  X,
} from 'lucide-react';
import {
  CurrencyCode,
  Customer,
  Transaction,
  TransactionStatus,
  TransactionType,
} from '../types/banking';
import { formatCurrency } from '../utils/financialCalculations';
import { RolePermissions } from '../config/roles';
import { ConfirmDialog } from './ui/ConfirmDialog';
import { EmptyState } from './ui/EmptyState';

interface TransactionsModuleProps {
  customers: Customer[];
  transactions: Transaction[];
  currency: CurrencyCode;
  permissions: RolePermissions;
  initialType?: TransactionType;
  initialCustomerId?: string;
  presetKey?: number;
  onExecuteTransaction: (payload: {
    type: TransactionType;
    customerId: string;
    recipientCustomerId?: string;
    amountUsd: number;
    channel: Transaction['channel'];
    description: string;
  }) => { ok: boolean; error?: string };
}

export function TransactionsModule({
  customers,
  transactions,
  currency,
  permissions,
  initialType = 'Deposit',
  initialCustomerId,
  presetKey,
  onExecuteTransaction,
}: TransactionsModuleProps) {
  const activeCustomers = useMemo(
    () => customers.filter((c) => c.status === 'Active'),
    [customers]
  );

  const [txType, setTxType] = useState<TransactionType>(initialType);
  const [customerId, setCustomerId] = useState(
    initialCustomerId ?? activeCustomers[0]?.id ?? customers[0]?.id ?? ''
  );
  const [recipientId, setRecipientId] = useState(
    activeCustomers[1]?.id ?? customers[1]?.id ?? ''
  );
  const [amountUsd, setAmountUsd] = useState('');
  const [channel, setChannel] = useState<Transaction['channel']>('Mobile App');
  const [description, setDescription] = useState('');
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');
  const [pendingConfirm, setPendingConfirm] = useState(false);

  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState<'All' | TransactionType>('All');
  const [filterStatus, setFilterStatus] = useState<'All' | TransactionStatus>('All');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [minAmount, setMinAmount] = useState('');
  const [selectedTx, setSelectedTx] = useState<Transaction | null>(null);
  const [showAllRows, setShowAllRows] = useState(false);

  useEffect(() => {
    setTxType(initialType);
    if (initialCustomerId) {
      setCustomerId(initialCustomerId);
      const other = activeCustomers.find((c) => c.id !== initialCustomerId);
      if (other) setRecipientId(other.id);
    }
    setFormError('');
    setFormSuccess('');
  }, [initialType, initialCustomerId, presetKey]);

  const filteredTransactions = useMemo(() => {
    const q = search.trim().toLowerCase();
    const minVal = minAmount ? Number(minAmount) : null;
    return transactions.filter((t) => {
      const matchesQ =
        !q ||
        t.reference.toLowerCase().includes(q) ||
        t.customerName.toLowerCase().includes(q) ||
        t.accountNumber.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q);
      const matchesType = filterType === 'All' || t.type === filterType;
      const matchesStatus = filterStatus === 'All' || t.status === filterStatus;
      const matchesFrom = !dateFrom || t.date >= dateFrom;
      const matchesTo = !dateTo || t.date <= dateTo;
      const matchesMin = minVal === null || Number.isNaN(minVal) || t.amountUsd >= minVal;
      return matchesQ && matchesType && matchesStatus && matchesFrom && matchesTo && matchesMin;
    });
  }, [transactions, search, filterType, filterStatus, dateFrom, dateTo, minAmount]);

  const isFiltering = Boolean(
    search.trim() || filterType !== 'All' || filterStatus !== 'All' || dateFrom || dateTo || minAmount
  );
  const visibleTransactions =
    showAllRows || isFiltering ? filteredTransactions : filteredTransactions.slice(0, 6);
  const hasMoreRows = !isFiltering && filteredTransactions.length > 6;

  const summary = useMemo(() => {
    return transactions.reduce(
      (acc, t) => {
        if (t.type === 'Deposit') acc.deposits += t.amountUsd;
        if (t.type === 'Withdrawal') acc.withdrawals += t.amountUsd;
        if (t.type === 'Transfer') acc.transfers += t.amountUsd;
        return acc;
      },
      { deposits: 0, withdrawals: 0, transfers: 0 }
    );
  }, [transactions]);

  const selectedSource = customers.find((c) => c.id === customerId);
  const selectedRecipient = customers.find((c) => c.id === recipientId);

  const handleRequestSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setFormSuccess('');

    const numericAmount = Number(amountUsd);
    if (!customerId) {
      setFormError('Please select a customer account.');
      return;
    }
    if (Number.isNaN(numericAmount) || numericAmount <= 0) {
      setFormError('Transaction amount must be greater than $0.00.');
      return;
    }
    if (txType === 'Transfer' && (!recipientId || recipientId === customerId)) {
      setFormError('Please select a different recipient account for transfers.');
      return;
    }
    if (description.trim().length < 3) {
      setFormError('Please enter a brief transaction memo (at least 3 characters).');
      return;
    }
    setPendingConfirm(true);
  };

  const handleConfirmExecute = () => {
    setPendingConfirm(false);
    const numericAmount = Number(amountUsd);
    const res = onExecuteTransaction({
      type: txType,
      customerId,
      recipientCustomerId: txType === 'Transfer' ? recipientId : undefined,
      amountUsd: Number(numericAmount.toFixed(2)),
      channel,
      description: description.trim(),
    });

    if (!res.ok) {
      setFormError(res.error ?? 'Unable to complete simulated transaction.');
      return;
    }

    setAmountUsd('');
    setDescription('');
    setFormSuccess(
      `Simulated ${txType.toLowerCase()} of ${formatCurrency(numericAmount, currency)} posted to ledger.`
    );
  };

  return (
    <div className="space-y-6">
      {/* Volume Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="vexx-card p-5 flex items-center justify-between gap-3">
          <div>
            <div className="text-xs font-medium text-[#8E9299]">Total Deposit Volume</div>
            <div className="mt-1.5 text-2xl font-display font-bold text-[#FFFFFF] tabular-nums">
              {formatCurrency(summary.deposits, currency)}
            </div>
            <div className="mt-1 text-xs text-[#DFFF35] font-medium">Simulated inbound credits</div>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-[#DFFF35]/15 text-[#DFFF35] flex items-center justify-center shrink-0">
            <ArrowDownLeft className="w-5 h-5" />
          </div>
        </div>
        <div className="vexx-card p-5 flex items-center justify-between gap-3">
          <div>
            <div className="text-xs font-medium text-[#8E9299]">Total Withdrawal Volume</div>
            <div className="mt-1.5 text-2xl font-display font-bold text-[#FFFFFF] tabular-nums">
              {formatCurrency(summary.withdrawals, currency)}
            </div>
            <div className="mt-1 text-xs text-[#F6465D] font-medium">KHQR &amp; digital payouts</div>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-[#F6465D]/15 text-[#F6465D] flex items-center justify-center shrink-0">
            <ArrowUpRight className="w-5 h-5" />
          </div>
        </div>
        <div className="vexx-card p-5 flex items-center justify-between gap-3">
          <div>
            <div className="text-xs font-medium text-[#8E9299]">Internal Transfers</div>
            <div className="mt-1.5 text-2xl font-display font-bold text-[#FFFFFF] tabular-nums">
              {formatCurrency(summary.transfers, currency)}
            </div>
            <div className="mt-1 text-xs text-[#8E9299]">{transactions.length} ledger records</div>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-[#DFFF35]/15 text-[#DFFF35] flex items-center justify-center shrink-0">
            <ArrowLeftRight className="w-5 h-5" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Simulated Transaction Desk */}
        <section className="xl:col-span-4 vexx-card p-5 h-fit">
          <div className="mb-4">
            <h2 className="text-base font-display font-semibold text-[#FFFFFF]">
              Simulated Transaction Desk
            </h2>
            <p className="text-xs text-[#8E9299] mt-0.5">
              Demo ledger only — updates account balances live
            </p>
          </div>

          {!permissions.canExecuteTransaction ? (
            <div className="p-4 rounded-xl bg-[#0A0A0A] border border-[#222224] text-xs text-[#8E9299]">
              Your current role ({permissions.role}) has read-only access to the transaction ledger.
            </div>
          ) : (
            <form onSubmit={handleRequestSubmit} className="space-y-3.5">
              <div className="grid grid-cols-3 gap-1 p-1 bg-[#0A0A0A] border border-[#242424] rounded-full">
                {(['Deposit', 'Withdrawal', 'Transfer'] as TransactionType[]).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => {
                      setTxType(t);
                      setFormError('');
                      setFormSuccess('');
                    }}
                    className={`py-2 px-2 text-xs font-semibold rounded-full transition-colors ${
                      txType === t
                        ? 'bg-[#DFFF35] text-[#000000]'
                        : 'text-[#8E9299] hover:text-[#FFFFFF]'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>

              {formError && (
                <div className="p-3 rounded-xl bg-[#F6465D]/15 border border-[#F6465D]/45 text-xs text-[#F6465D]">
                  {formError}
                </div>
              )}
              {formSuccess && (
                <div className="p-3 rounded-xl bg-[#DFFF35]/15 border border-[#DFFF35]/40 text-xs text-[#DFFF35]">
                  {formSuccess}
                </div>
              )}

              <div>
                <label htmlFor="tx-source" className="block text-xs font-medium text-[#FFFFFF] mb-1">
                  {txType === 'Transfer' ? 'Source Account' : 'Customer Account'}
                </label>
                <select
                  id="tx-source"
                  value={customerId}
                  onChange={(e) => setCustomerId(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#3A3A3C]/40 rounded-xl bg-[#1C1C1E] focus:outline-none focus:ring-2 focus:border-[#3A3A3C] focus:ring-2 focus:ring-[#3A3A3C]/45"
                >
                  {activeCustomers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.fullName} ({c.accountNumber}) — {formatCurrency(c.balanceUsd, currency)}
                    </option>
                  ))}
                </select>
              </div>

              {txType === 'Transfer' && (
                <div>
                  <label htmlFor="tx-recipient" className="block text-xs font-medium text-[#FFFFFF] mb-1">
                    Recipient Account
                  </label>
                  <select
                    id="tx-recipient"
                    value={recipientId}
                    onChange={(e) => setRecipientId(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-[#3A3A3C]/40 rounded-xl bg-[#1C1C1E] focus:outline-none focus:ring-2 focus:border-[#3A3A3C] focus:ring-2 focus:ring-[#3A3A3C]/45"
                  >
                    {activeCustomers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.fullName} ({c.accountNumber})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="tx-amount" className="block text-xs font-medium text-[#FFFFFF] mb-1">
                    Amount (USD)
                  </label>
                  <input
                    id="tx-amount"
                    type="number"
                    min="1"
                    step="0.01"
                    required
                    value={amountUsd}
                    onChange={(e) => setAmountUsd(e.target.value)}
                    placeholder="2500"
                    className="w-full px-3 py-2 text-sm font-mono border border-[#222224] rounded-xl focus:outline-none focus:ring-2 focus:border-[#3A3A3C] focus:ring-2 focus:ring-[#3A3A3C]/45"
                  />
                </div>
                <div>
                  <label htmlFor="tx-channel" className="block text-xs font-medium text-[#FFFFFF] mb-1">
                    Digital Channel
                  </label>
                  <select
                    id="tx-channel"
                    value={channel}
                    onChange={(e) => setChannel(e.target.value as Transaction['channel'])}
                    className="w-full px-3 py-2 text-sm border border-[#3A3A3C]/40 rounded-xl bg-[#1C1C1E] focus:outline-none focus:ring-2 focus:border-[#3A3A3C] focus:ring-2 focus:ring-[#3A3A3C]/45"
                  >
                    <option value="Mobile App">Mobile App</option>
                    <option value="KHQR">KHQR</option>
                    <option value="Web Portal">Web Portal</option>
                    <option value="Digital Branch">Digital Branch</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="tx-desc" className="block text-xs font-medium text-[#FFFFFF] mb-1">
                  Description / Memo
                </label>
                <input
                  id="tx-desc"
                  type="text"
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="e.g. Supplier invoice settlement"
                  className="w-full px-3 py-2 text-sm border border-[#222224] rounded-xl focus:outline-none focus:ring-2 focus:border-[#3A3A3C] focus:ring-2 focus:ring-[#3A3A3C]/45"
                />
              </div>

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-full bg-[#DFFF35] hover:bg-[#C5E32B] text-[#000000] text-sm font-semibold transition-colors"
              >
                <span>Review &amp; Execute {txType}</span>
              </button>
            </form>
          )}
        </section>

        {/* Transaction History Ledger */}
        <section className="xl:col-span-8 vexx-card overflow-hidden">
          <div className="p-4 border-b border-[#222224] space-y-3">
            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#636366] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <label htmlFor="tx-search" className="sr-only">
                  Search transactions
                </label>
                <input
                  id="tx-search"
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search reference, customer, or memo..."
                  className="w-full pl-9 pr-3 py-2 text-sm border border-[#222224] rounded-xl focus:outline-none focus:ring-2 focus:border-[#3A3A3C] focus:ring-2 focus:ring-[#3A3A3C]/45"
                />
              </div>
              <div className="flex gap-2">
                <select
                  aria-label="Filter by transaction type"
                  value={filterType}
                  onChange={(e) => setFilterType(e.target.value as 'All' | TransactionType)}
                  className="px-3 py-2 text-xs font-medium border border-[#3A3A3C]/40 rounded-xl bg-[#1C1C1E] text-[#FFFFFF]"
                >
                  <option value="All">All Types</option>
                  <option value="Deposit">Deposit</option>
                  <option value="Withdrawal">Withdrawal</option>
                  <option value="Transfer">Transfer</option>
                </select>
                <select
                  aria-label="Filter by transaction status"
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value as 'All' | TransactionStatus)}
                  className="px-3 py-2 text-xs font-medium border border-[#3A3A3C]/40 rounded-xl bg-[#1C1C1E] text-[#FFFFFF]"
                >
                  <option value="All">All Statuses</option>
                  <option value="Completed">Completed</option>
                  <option value="Pending">Pending</option>
                  <option value="Flagged">Flagged</option>
                </select>
              </div>
            </div>

            {/* Date & Amount Filters */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div className="flex items-center gap-2">
                <label htmlFor="tx-from" className="text-[11px] font-medium text-[#8E9299] shrink-0">
                  From
                </label>
                <input
                  id="tx-from"
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs font-mono border border-[#222224] rounded-lg bg-[#0A0A0A]/80"
                />
              </div>
              <div className="flex items-center gap-2">
                <label htmlFor="tx-to" className="text-[11px] font-medium text-[#8E9299] shrink-0">
                  To
                </label>
                <input
                  id="tx-to"
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs font-mono border border-[#222224] rounded-lg bg-[#0A0A0A]/80"
                />
              </div>
              <div className="flex items-center gap-2">
                <label htmlFor="tx-min" className="text-[11px] font-medium text-[#8E9299] shrink-0">
                  Min $
                </label>
                <input
                  id="tx-min"
                  type="number"
                  min="0"
                  placeholder="0"
                  value={minAmount}
                  onChange={(e) => setMinAmount(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs font-mono border border-[#222224] rounded-lg bg-[#0A0A0A]/80"
                />
              </div>
            </div>
          </div>

          {filteredTransactions.length === 0 ? (
            <EmptyState
              title="No matching transactions"
              description="Try widening your date range, lowering the minimum amount, or clearing filters."
              actionLabel="Reset Filters"
              onAction={() => {
                setSearch('');
                setFilterType('All');
                setFilterStatus('All');
                setDateFrom('');
                setDateTo('');
                setMinAmount('');
              }}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#222224] text-[11px] font-medium text-[#636366] uppercase tracking-wider">
                    <th className="py-3 px-4">Transaction</th>
                    <th className="py-3 px-4 hidden md:table-cell">Channel</th>
                    <th className="py-3 px-4 hidden sm:table-cell">Date</th>
                    <th className="py-3 px-4 text-right">Amount / Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1F1F1F] text-sm">
                  {visibleTransactions.map((t) => {
                    const isDeposit = t.type === 'Deposit';
                    const isWithdrawal = t.type === 'Withdrawal';
                    return (
                      <tr
                        key={t.id}
                        onClick={() => setSelectedTx(t)}
                        className="hover:bg-[#1C1C1E] transition-colors cursor-pointer"
                      >
                        <td className="py-3.5 px-4 max-w-[260px]">
                          <div className="flex items-center gap-3 min-w-0">
                            <div
                              className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                                isDeposit
                                  ? 'bg-[#DFFF35]/12 text-[#DFFF35]'
                                  : isWithdrawal
                                    ? 'bg-[#F6465D]/12 text-[#F6465D]'
                                    : 'bg-[#242424] text-[#FFFFFF]'
                              }`}
                            >
                              {isDeposit ? (
                                <ArrowDownLeft className="w-4 h-4" />
                              ) : isWithdrawal ? (
                                <ArrowUpRight className="w-4 h-4" />
                              ) : (
                                <ArrowLeftRight className="w-4 h-4" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <div className="font-semibold text-[#FFFFFF] truncate">
                                {t.customerName}
                                {t.recipientName ? ` → ${t.recipientName}` : ''}
                              </div>
                              <div className="font-mono text-[11px] text-[#636366] truncate">
                                {t.reference} · {t.type}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-[#8E9299] hidden md:table-cell max-w-[170px]">
                          <div className="truncate text-[#FFFFFF]/90">{t.description}</div>
                          <div className="text-[11px] text-[#636366] mt-0.5">{t.channel}</div>
                        </td>
                        <td className="py-3.5 px-4 font-mono text-xs text-[#8E9299] whitespace-nowrap hidden sm:table-cell">
                          {t.date}
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div
                            className={`font-mono text-xs font-semibold tabular-nums ${
                              isDeposit
                                ? 'text-[#DFFF35]'
                                : isWithdrawal
                                  ? 'text-[#F6465D]'
                                  : 'text-[#FFFFFF]'
                            }`}
                          >
                            {isDeposit ? '+' : isWithdrawal ? '−' : ''}
                            {formatCurrency(t.amountUsd, currency)}
                          </div>
                          <div
                            className={`text-[11px] font-medium mt-0.5 ${
                              t.status === 'Completed'
                                ? 'text-[#8E9299]'
                                : t.status === 'Flagged'
                                  ? 'text-[#F6465D]'
                                  : 'text-[#E9B949]'
                            }`}
                          >
                            {t.status}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {hasMoreRows && (
                <div className="p-4 border-t border-[#1F1F1F] flex justify-center">
                  <button
                    type="button"
                    onClick={() => setShowAllRows((prev) => !prev)}
                    className="px-6 h-10 rounded-full bg-[#242424] hover:bg-[#2E2E30] text-xs font-semibold text-[#FFFFFF] transition-colors"
                  >
                    {showAllRows
                      ? 'Show fewer'
                      : `View all (${filteredTransactions.length})`}
                  </button>
                </div>
              )}
            </div>
          )}
        </section>
      </div>

      {/* Transaction Detail Drawer */}
      {selectedTx && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Transaction ${selectedTx.reference}`}
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[2px] flex justify-end"
          onClick={() => setSelectedTx(null)}
        >
          <div
            className="w-full max-w-md bg-[#1C1C1E] h-full overflow-y-auto shadow-2xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="vexx-hero-surface text-white p-6 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono text-[#DFFF35]">{selectedTx.reference}</span>
                <button
                  type="button"
                  onClick={() => setSelectedTx(null)}
                  aria-label="Close transaction detail"
                  className="p-1.5 rounded-lg text-[#8E9299] hover:text-[#FFFFFF] hover:bg-[#222224]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="text-3xl font-display font-bold tabular-nums">
                {selectedTx.type === 'Deposit' ? '+' : selectedTx.type === 'Withdrawal' ? '−' : ''}
                {formatCurrency(selectedTx.amountUsd, currency)}
              </div>
              <div className="text-xs text-[#DFFF35]">
                {selectedTx.type} · {selectedTx.status} · {selectedTx.date}
              </div>
            </div>

            <div className="p-6 space-y-4 flex-1 text-xs">
              <div className="divide-y divide-[#222224]">
                <div className="py-3 flex justify-between gap-4">
                  <span className="text-[#8E9299]">Customer / Source</span>
                  <span className="font-semibold text-[#FFFFFF] text-right">
                    {selectedTx.customerName}
                    <span className="block font-mono font-normal text-[#8E9299]">
                      {selectedTx.accountNumber}
                    </span>
                  </span>
                </div>
                {selectedTx.recipientName && (
                  <div className="py-3 flex justify-between gap-4">
                    <span className="text-[#8E9299]">Recipient</span>
                    <span className="font-semibold text-[#FFFFFF] text-right">
                      {selectedTx.recipientName}
                      <span className="block font-mono font-normal text-[#8E9299]">
                        {selectedTx.recipientAccountNumber}
                      </span>
                    </span>
                  </div>
                )}
                <div className="py-3 flex justify-between gap-4">
                  <span className="text-[#8E9299]">Channel</span>
                  <span className="font-medium text-[#FFFFFF]">{selectedTx.channel}</span>
                </div>
                <div className="py-3 flex justify-between gap-4">
                  <span className="text-[#8E9299]">Description</span>
                  <span className="text-[#FFFFFF] text-right max-w-[220px]">
                    {selectedTx.description}
                  </span>
                </div>
                <div className="py-3 flex justify-between gap-4">
                  <span className="text-[#8E9299]">Settlement Status</span>
                  <span
                    className={`font-semibold ${
                      selectedTx.status === 'Completed'
                        ? 'text-[#DFFF35]'
                        : selectedTx.status === 'Flagged'
                          ? 'text-[#F6465D]'
                          : 'text-[#E9B949]'
                    }`}
                  >
                    {selectedTx.status}
                  </span>
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-[#0A0A0A] border border-[#222224] text-[11px] text-[#8E9299] leading-relaxed">
                This entry belongs to the VEXX simulated demonstration ledger. No real funds were moved.
              </div>
            </div>

            <div className="p-4 border-t border-[#222224]">
              <button
                type="button"
                onClick={() => setSelectedTx(null)}
                className="w-full py-2.5 rounded-xl bg-[#DFFF35] text-[#000000] text-xs font-semibold hover:bg-[#C5E32B]"
              >
                Close Receipt
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Dialog before posting simulated transaction */}
      <ConfirmDialog
        open={pendingConfirm}
        variant="primary"
        title={`Confirm Simulated ${txType}`}
        description={`Post ${formatCurrency(Number(amountUsd) || 0, currency)} ${txType.toLowerCase()} for ${selectedSource?.fullName ?? 'account'}${txType === 'Transfer' && selectedRecipient ? ` to ${selectedRecipient.fullName}` : ''} via ${channel}?`}
        confirmLabel={`Post ${txType}`}
        onCancel={() => setPendingConfirm(false)}
        onConfirm={handleConfirmExecute}
      />
    </div>
  );
}
