import React, { useEffect, useMemo, useState } from 'react';
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Eye,
  X,
  LayoutGrid,
  List,
  ArrowDownLeft,
  ArrowUpRight,
  ArrowLeftRight,
  History,
  ShieldCheck,
} from 'lucide-react';
import {
  AccountType,
  CurrencyCode,
  Customer,
  CustomerStatus,
  Loan,
  SavingsAccount,
  Transaction,
  TransactionType,
} from '../types/banking';
import { formatCurrency } from '../utils/financialCalculations';
import { RolePermissions } from '../config/roles';
import { ConfirmDialog } from './ui/ConfirmDialog';
import { EmptyState } from './ui/EmptyState';

interface CustomerManagementProps {
  customers: Customer[];
  transactions: Transaction[];
  loans: Loan[];
  savings: SavingsAccount[];
  currency: CurrencyCode;
  permissions: RolePermissions;
  initialViewMode?: 'directory' | 'accounts';
  openAddSignal?: number;
  onAddCustomer: (customer: Omit<Customer, 'id' | 'accountNumber' | 'joinedDate'>) => void;
  onUpdateCustomer: (customer: Customer) => void;
  onDeleteCustomer: (customerId: string) => void;
  onQuickTransaction: (type: TransactionType, customerId: string) => void;
}

const PROVINCES = [
  'Phnom Penh',
  'Siem Reap',
  'Battambang',
  'Preah Sihanouk',
  'Kandal',
  'Kampot',
  'Kampong Cham',
  'Takeo',
  'Banteay Meanchey',
];

export function CustomerManagement({
  customers,
  transactions,
  loans,
  savings,
  currency,
  permissions,
  initialViewMode = 'directory',
  openAddSignal,
  onAddCustomer,
  onUpdateCustomer,
  onDeleteCustomer,
  onQuickTransaction,
}: CustomerManagementProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | CustomerStatus>('All');
  const [typeFilter, setTypeFilter] = useState<'All' | AccountType>('All');
  const [layoutMode, setLayoutMode] = useState<'cards' | 'table'>(
    initialViewMode === 'accounts' ? 'cards' : 'table'
  );

  const [modalOpen, setModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [viewingCustomer, setViewingCustomer] = useState<Customer | null>(null);
  const [deletingCustomer, setDeletingCustomer] = useState<Customer | null>(null);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [province, setProvince] = useState('Phnom Penh');
  const [accountType, setAccountType] = useState<AccountType>('Savings');
  const [balanceUsd, setBalanceUsd] = useState('');
  const [status, setStatus] = useState<CustomerStatus>('Active');
  const [kycVerified, setKycVerified] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    setLayoutMode(initialViewMode === 'accounts' ? 'cards' : 'table');
  }, [initialViewMode]);

  useEffect(() => {
    if (openAddSignal && openAddSignal > 0 && permissions.canCreateCustomer) {
      openAddModal();
    }
  }, [openAddSignal]);

  const filteredCustomers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers.filter((c) => {
      const matchesQuery =
        !q ||
        c.fullName.toLowerCase().includes(q) ||
        c.accountNumber.toLowerCase().includes(q) ||
        c.province.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q);
      const matchesStatus = statusFilter === 'All' || c.status === statusFilter;
      const matchesType = typeFilter === 'All' || c.accountType === typeFilter;
      return matchesQuery && matchesStatus && matchesType;
    });
  }, [customers, search, statusFilter, typeFilter]);

  const totalBalances = useMemo(
    () => filteredCustomers.reduce((sum, c) => sum + c.balanceUsd, 0),
    [filteredCustomers]
  );

  const activeCount = useMemo(
    () => customers.filter((c) => c.status === 'Active').length,
    [customers]
  );

  const verifiedCount = useMemo(
    () => customers.filter((c) => c.kycVerified).length,
    [customers]
  );

  const openAddModal = () => {
    setEditingCustomer(null);
    setFullName('');
    setEmail('');
    setPhone('+855 ');
    setProvince('Phnom Penh');
    setAccountType('Savings');
    setBalanceUsd('');
    setStatus('Active');
    setKycVerified(true);
    setErrorMsg('');
    setModalOpen(true);
  };

  const openEditModal = (c: Customer) => {
    setEditingCustomer(c);
    setFullName(c.fullName);
    setEmail(c.email);
    setPhone(c.phone);
    setProvince(c.province);
    setAccountType(c.accountType);
    setBalanceUsd(String(c.balanceUsd));
    setStatus(c.status);
    setKycVerified(c.kycVerified);
    setErrorMsg('');
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();
    const trimmedPhone = phone.trim();
    const parsedBalance = Number(balanceUsd);

    if (trimmedName.length < 2) {
      setErrorMsg('Please enter a valid customer full name (at least 2 characters).');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (trimmedPhone.length < 7) {
      setErrorMsg('Please enter a valid Cambodian phone number.');
      return;
    }
    if (Number.isNaN(parsedBalance) || parsedBalance < 0) {
      setErrorMsg('Account balance must be a valid non-negative USD amount.');
      return;
    }

    if (editingCustomer) {
      const updated = {
        ...editingCustomer,
        fullName: trimmedName,
        email: trimmedEmail,
        phone: trimmedPhone,
        province,
        accountType,
        balanceUsd: Number(parsedBalance.toFixed(2)),
        status,
        kycVerified,
      };
      onUpdateCustomer(updated);
      if (viewingCustomer?.id === updated.id) setViewingCustomer(updated);
    } else {
      onAddCustomer({
        fullName: trimmedName,
        email: trimmedEmail,
        phone: trimmedPhone,
        province,
        accountType,
        balanceUsd: Number(parsedBalance.toFixed(2)),
        status,
        kycVerified,
      });
    }
    setModalOpen(false);
  };

  const viewingTx = viewingCustomer
    ? transactions.filter(
        (t) =>
          t.customerId === viewingCustomer.id ||
          t.recipientCustomerId === viewingCustomer.id
      )
    : [];
  const viewingLoans = viewingCustomer
    ? loans.filter((l) => l.customerId === viewingCustomer.id)
    : [];
  const viewingSavings = viewingCustomer
    ? savings.filter((s) => s.customerId === viewingCustomer.id)
    : [];

  return (
    <div className="space-y-5">
      {/* Portfolio Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="vexx-card p-5">
          <div className="text-xs font-medium text-[#8E9299]">Aggregate Account Balances</div>
          <div className="mt-1.5 text-2xl font-display font-bold text-[#FFFFFF] tabular-nums">
            {formatCurrency(totalBalances, currency)}
          </div>
          <div className="mt-1 text-xs text-[#8E9299] tabular-nums">
            Across {filteredCustomers.length} displayed accounts
          </div>
        </div>
        <div className="vexx-card p-5">
          <div className="text-xs font-medium text-[#8E9299]">Active Digital Accounts</div>
          <div className="mt-1.5 text-2xl font-display font-bold text-[#DFFF35] tabular-nums">
            {activeCount} / {customers.length}
          </div>
          <div className="mt-1 text-xs text-[#8E9299]">
            Ready for instant KHQR &amp; transfers
          </div>
        </div>
        <div className="vexx-card p-5">
          <div className="text-xs font-medium text-[#8E9299]">eKYC Verification Rate</div>
          <div className="mt-1.5 text-2xl font-display font-bold text-[#FFFFFF] tabular-nums">
            {customers.length > 0 ? Math.round((verifiedCount / customers.length) * 100) : 0}%
          </div>
          <div className="mt-1 text-xs text-[#8E9299]">
            {verifiedCount} verified · {customers.length - verifiedCount} pending review
          </div>
        </div>
      </div>

      {/* Header & Search/Filter Toolbar */}
      <div className="vexx-card p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-base font-display font-semibold text-[#FFFFFF]">
              {initialViewMode === 'accounts'
                ? 'Customer Accounts & Quick Actions'
                : 'Customer Directory'}
            </h2>
            <p className="text-xs text-[#8E9299]">
              Demonstration customer registry · Live localStorage persistence
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center p-1 bg-[#141414] rounded-xl">
              <button
                type="button"
                onClick={() => setLayoutMode('cards')}
                aria-label="Card view"
                className={`p-1.5 rounded-lg transition-colors ${
                  layoutMode === 'cards'
                    ? 'bg-[#DFFF35] text-[#000000]'
                    : 'text-[#8E9299] hover:text-[#FFFFFF]'
                }`}
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setLayoutMode('table')}
                aria-label="Table view"
                className={`p-1.5 rounded-lg transition-colors ${
                  layoutMode === 'table'
                    ? 'bg-[#DFFF35] text-[#000000]'
                    : 'text-[#8E9299] hover:text-[#FFFFFF]'
                }`}
              >
                <List className="w-4 h-4" />
              </button>
            </div>
            {permissions.canCreateCustomer && (
              <button
                type="button"
                onClick={openAddModal}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#DFFF35] hover:bg-[#C5E32B] text-[#000000] text-xs font-semibold transition-colors whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>Add Customer</span>
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-col md:flex-row gap-2.5 pt-1 border-t border-[#222224]">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#636366] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <label htmlFor="customer-search" className="sr-only">
              Search customers
            </label>
            <input
              id="customer-search"
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, account number, province, or email..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-[#222224] rounded-xl focus:outline-none focus:ring-2 focus:border-[#3A3A3C] focus:ring-2 focus:ring-[#3A3A3C]/45"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <select
              aria-label="Filter by account type"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as 'All' | AccountType)}
              className="px-3 py-2 text-xs font-medium border border-[#3A3A3C]/40 rounded-xl bg-[#1C1C1E] text-[#FFFFFF] focus:outline-none focus:ring-2 focus:border-[#3A3A3C] focus:ring-2 focus:ring-[#3A3A3C]/45"
            >
              <option value="All">All Account Types</option>
              <option value="Checking">Checking</option>
              <option value="Savings">Savings</option>
              <option value="Business">Business</option>
              <option value="Digital Wallet">Digital Wallet</option>
            </select>
            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'All' | CustomerStatus)}
              className="px-3 py-2 text-xs font-medium border border-[#3A3A3C]/40 rounded-xl bg-[#1C1C1E] text-[#FFFFFF] focus:outline-none focus:ring-2 focus:border-[#3A3A3C] focus:ring-2 focus:ring-[#3A3A3C]/45"
            >
              <option value="All">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
              <option value="Frozen">Frozen</option>
            </select>
          </div>
        </div>
      </div>

      {/* Empty State */}
      {filteredCustomers.length === 0 ? (
        <div className="vexx-card">
          <EmptyState
            title="No matching customers found"
            description="Try adjusting your search query or account status filters to view customer profiles."
            actionLabel="Clear Filters"
            onAction={() => {
              setSearch('');
              setStatusFilter('All');
              setTypeFilter('All');
            }}
          />
        </div>
      ) : layoutMode === 'cards' ? (
        /* Fintech Profile Cards Grid */
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredCustomers.map((c) => (
            <div
              key={c.id}
              className="vexx-card p-5 flex flex-col justify-between gap-4 hover:border-[#DFFF35]/60 transition-colors"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-[#DFFF35] text-[#000000] text-xs font-semibold flex items-center justify-center shrink-0">
                      {c.fullName
                        .split(' ')
                        .map((n) => n[0])
                        .join('')
                        .slice(0, 2)}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-display font-semibold text-[#FFFFFF] truncate">
                        {c.fullName}
                      </div>
                      <div className="text-[11px] font-mono text-[#8E9299] truncate">
                        {c.accountNumber} · {c.accountType}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`text-xs font-semibold shrink-0 ${
                      c.status === 'Active'
                        ? 'text-[#DFFF35]'
                        : c.status === 'Frozen'
                          ? 'text-[#F6465D]'
                          : 'text-[#E9B949]'
                    }`}
                  >
                    {c.status}
                  </span>
                </div>

                <div className="mt-4 pt-3 border-t border-[#222224] flex items-baseline justify-between gap-2">
                  <span className="text-xs text-[#8E9299]">Available Balance</span>
                  <span className="text-lg font-display font-bold text-[#FFFFFF] tabular-nums">
                    {formatCurrency(c.balanceUsd, currency)}
                  </span>
                </div>
                <div className="mt-1 text-xs text-[#8E9299] flex items-center justify-between">
                  <span>{c.province}</span>
                  <span>{c.kycVerified ? 'eKYC Verified' : 'Pending KYC'}</span>
                </div>
              </div>

              {/* Contextual Quick Actions */}
              <div className="pt-3 border-t border-[#222224] flex items-center justify-between gap-1.5">
                <div className="flex items-center gap-1">
                  {permissions.canExecuteTransaction && c.status === 'Active' && (
                    <>
                      <button
                        type="button"
                        onClick={() => onQuickTransaction('Deposit', c.id)}
                        title="Deposit"
                        className="px-2.5 py-1.5 rounded-lg bg-[#DFFF35]/15 hover:bg-[#DFFF35]/20 text-[#DFFF35] text-[11px] font-semibold transition-colors"
                      >
                        Deposit
                      </button>
                      <button
                        type="button"
                        onClick={() => onQuickTransaction('Transfer', c.id)}
                        title="Transfer"
                        className="px-2.5 py-1.5 rounded-lg bg-[#DFFF35]/15 hover:bg-[#DFFF35]/20 text-[#DFFF35] text-[11px] font-semibold transition-colors"
                      >
                        Transfer
                      </button>
                    </>
                  )}
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setViewingCustomer(c)}
                    aria-label={`View profile for ${c.fullName}`}
                    className="p-1.5 rounded-lg text-[#8E9299] hover:text-[#DFFF35] hover:bg-[#DFFF35]/15"
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                  {permissions.canEditCustomer && (
                    <button
                      type="button"
                      onClick={() => openEditModal(c)}
                      aria-label={`Edit ${c.fullName}`}
                      className="p-1.5 rounded-lg text-[#8E9299] hover:text-[#DFFF35] hover:bg-[#DFFF35]/15"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                  )}
                  {permissions.canDeleteCustomer && (
                    <button
                      type="button"
                      onClick={() => setDeletingCustomer(c)}
                      aria-label={`Delete ${c.fullName}`}
                      className="p-1.5 rounded-lg text-[#8E9299] hover:text-[#F6465D] hover:bg-[#F6465D]/15"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* Directory Table */
        <div className="vexx-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#222224] bg-[#222224]/70 text-xs font-semibold text-[#8E9299]">
                  <th className="py-3 px-4">Account</th>
                  <th className="py-3 px-4">Customer Profile</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Province</th>
                  <th className="py-3 px-4 text-right">Balance</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#222224] text-sm">
                {filteredCustomers.map((c) => (
                  <tr
                    key={c.id}
                    onClick={() => setViewingCustomer(c)}
                    className="hover:bg-[#222224]/70 transition-colors cursor-pointer"
                  >
                    <td className="py-3 px-4 font-mono text-xs text-[#FFFFFF] whitespace-nowrap">
                      {c.accountNumber}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-[#FFFFFF]">{c.fullName}</div>
                      <div className="text-xs text-[#8E9299]">
                        {c.email} · {c.phone}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs text-[#FFFFFF] whitespace-nowrap">
                      {c.accountType}
                    </td>
                    <td className="py-3 px-4 text-xs text-[#8E9299] whitespace-nowrap">
                      {c.province}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs font-semibold text-[#FFFFFF] tabular-nums whitespace-nowrap">
                      {formatCurrency(c.balanceUsd, currency)}
                    </td>
                    <td className="py-3 px-4 text-xs font-medium whitespace-nowrap">
                      <span
                        className={
                          c.status === 'Active'
                            ? 'text-[#DFFF35] font-semibold'
                            : c.status === 'Frozen'
                              ? 'text-[#F6465D] font-semibold'
                              : 'text-[#E9B949] font-semibold'
                        }
                      >
                        {c.status}
                      </span>
                      <span className="text-[#8E9299]"> · </span>
                      <span className="text-[#8E9299]">
                        {c.kycVerified ? 'eKYC' : 'Pending'}
                      </span>
                    </td>
                    <td
                      className="py-3 px-4 text-right whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setViewingCustomer(c)}
                          aria-label={`View profile for ${c.fullName}`}
                          className="p-1.5 rounded-lg text-[#8E9299] hover:text-[#DFFF35] hover:bg-[#DFFF35]/15 transition-colors"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        {permissions.canEditCustomer && (
                          <button
                            type="button"
                            onClick={() => openEditModal(c)}
                            aria-label={`Edit ${c.fullName}`}
                            className="p-1.5 rounded-lg text-[#8E9299] hover:text-[#DFFF35] hover:bg-[#DFFF35]/15 transition-colors"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                        )}
                        {permissions.canDeleteCustomer && (
                          <button
                            type="button"
                            onClick={() => setDeletingCustomer(c)}
                            aria-label={`Delete ${c.fullName}`}
                            className="p-1.5 rounded-lg text-[#8E9299] hover:text-[#F6465D] hover:bg-[#F6465D]/15 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add / Edit Customer Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={editingCustomer ? 'Edit Customer' : 'Register Customer'}
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="bg-[#1C1C1E] border border-[#3A3A3C]/40 rounded-2xl w-full max-w-lg p-6 space-y-4 shadow-xl animate-modal-in max-h-[92vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-display font-semibold text-[#FFFFFF]">
                  {editingCustomer ? 'Update Customer Account' : 'Add New Customer'}
                </h3>
                <p className="text-xs text-[#8E9299]">
                  Fictional demonstration record stored locally
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close customer modal"
                className="p-1.5 rounded-lg text-[#8E9299] hover:bg-[#141414]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {errorMsg && (
              <div className="p-3 rounded-xl bg-[#F6465D]/15 border border-[#F6465D]/45 text-xs text-[#F6465D]">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label htmlFor="cust-name" className="block text-xs font-medium text-[#FFFFFF] mb-1">
                    Full Name
                  </label>
                  <input
                    id="cust-name"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Virak Rathana"
                    className="w-full px-3 py-2 text-sm border border-[#222224] rounded-xl focus:outline-none focus:ring-2 focus:border-[#3A3A3C] focus:ring-2 focus:ring-[#3A3A3C]/45"
                  />
                </div>
                <div>
                  <label htmlFor="cust-email" className="block text-xs font-medium text-[#FFFFFF] mb-1">
                    Email
                  </label>
                  <input
                    id="cust-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.kh"
                    className="w-full px-3 py-2 text-sm border border-[#222224] rounded-xl focus:outline-none focus:ring-2 focus:border-[#3A3A3C] focus:ring-2 focus:ring-[#3A3A3C]/45"
                  />
                </div>
                <div>
                  <label htmlFor="cust-phone" className="block text-xs font-medium text-[#FFFFFF] mb-1">
                    Phone Number
                  </label>
                  <input
                    id="cust-phone"
                    type="text"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+855 12 345 678"
                    className="w-full px-3 py-2 text-sm border border-[#222224] rounded-xl focus:outline-none focus:ring-2 focus:border-[#3A3A3C] focus:ring-2 focus:ring-[#3A3A3C]/45"
                  />
                </div>
                <div>
                  <label htmlFor="cust-province" className="block text-xs font-medium text-[#FFFFFF] mb-1">
                    Province / City
                  </label>
                  <select
                    id="cust-province"
                    value={province}
                    onChange={(e) => setProvince(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-[#3A3A3C]/40 rounded-xl bg-[#1C1C1E] focus:outline-none focus:ring-2 focus:border-[#3A3A3C] focus:ring-2 focus:ring-[#3A3A3C]/45"
                  >
                    {PROVINCES.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="cust-type" className="block text-xs font-medium text-[#FFFFFF] mb-1">
                    Account Type
                  </label>
                  <select
                    id="cust-type"
                    value={accountType}
                    onChange={(e) => setAccountType(e.target.value as AccountType)}
                    className="w-full px-3 py-2 text-sm border border-[#3A3A3C]/40 rounded-xl bg-[#1C1C1E] focus:outline-none focus:ring-2 focus:border-[#3A3A3C] focus:ring-2 focus:ring-[#3A3A3C]/45"
                  >
                    <option value="Checking">Checking</option>
                    <option value="Savings">Savings</option>
                    <option value="Business">Business</option>
                    <option value="Digital Wallet">Digital Wallet</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="cust-balance" className="block text-xs font-medium text-[#FFFFFF] mb-1">
                    Balance (USD)
                  </label>
                  <input
                    id="cust-balance"
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={balanceUsd}
                    onChange={(e) => setBalanceUsd(e.target.value)}
                    placeholder="25000"
                    className="w-full px-3 py-2 text-sm font-mono border border-[#222224] rounded-xl focus:outline-none focus:ring-2 focus:border-[#3A3A3C] focus:ring-2 focus:ring-[#3A3A3C]/45"
                  />
                </div>
                <div>
                  <label htmlFor="cust-status" className="block text-xs font-medium text-[#FFFFFF] mb-1">
                    Account Status
                  </label>
                  <select
                    id="cust-status"
                    value={status}
                    onChange={(e) => setStatus(e.target.value as CustomerStatus)}
                    className="w-full px-3 py-2 text-sm border border-[#3A3A3C]/40 rounded-xl bg-[#1C1C1E] focus:outline-none focus:ring-2 focus:border-[#3A3A3C] focus:ring-2 focus:ring-[#3A3A3C]/45"
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                    <option value="Frozen">Frozen</option>
                  </select>
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs text-[#FFFFFF] pt-1">
                <input
                  type="checkbox"
                  checked={kycVerified}
                  onChange={(e) => setKycVerified(e.target.checked)}
                  className="rounded border-[#4A4D40] text-[#DFFF35] focus:border-[#3A3A3C] focus:ring-2 focus:ring-[#3A3A3C]/45"
                />
                <span>Digital eKYC Identity Verified</span>
              </label>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#222224]">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-[#FFFFFF] border border-[#222224] rounded-xl hover:bg-[#0A0A0A]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-[#000000] bg-[#DFFF35] rounded-xl hover:bg-[#C5E32B]"
                >
                  {editingCustomer ? 'Save Changes' : 'Create Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Customer Details Drawer */}
      {viewingCustomer && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Profile for ${viewingCustomer.fullName}`}
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[2px] flex justify-end"
          onClick={() => setViewingCustomer(null)}
        >
          <div
            className="w-full max-w-md bg-[#1C1C1E] h-full overflow-y-auto shadow-2xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Navy Profile Header */}
            <div className="vexx-hero-surface text-white p-6 space-y-4">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-[#222224] text-white font-display font-bold text-base flex items-center justify-center">
                    {viewingCustomer.fullName
                      .split(' ')
                      .map((n) => n[0])
                      .join('')
                      .slice(0, 2)}
                  </div>
                  <div>
                    <h3 className="text-lg font-display font-semibold">
                      {viewingCustomer.fullName}
                    </h3>
                    <div className="text-xs font-mono text-[#DFFF35]">
                      {viewingCustomer.accountNumber} · {viewingCustomer.accountType}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setViewingCustomer(null)}
                  aria-label="Close customer profile"
                  className="p-1.5 rounded-lg text-[#8E9299] hover:text-[#FFFFFF] hover:bg-[#222224]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div>
                <div className="text-[11px] text-[#8E9299]">Account Balance</div>
                <div className="text-3xl font-display font-bold tabular-nums mt-0.5">
                  {formatCurrency(viewingCustomer.balanceUsd, currency)}
                </div>
              </div>

              {/* Quick Account Actions */}
              {permissions.canExecuteTransaction && viewingCustomer.status === 'Active' && (
                <div className="grid grid-cols-3 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setViewingCustomer(null);
                      onQuickTransaction('Deposit', viewingCustomer.id);
                    }}
                    className="flex flex-col items-center gap-1 py-2.5 rounded-xl bg-[#1C1C1E] border border-[#222224] hover:bg-[#222224] text-xs font-medium text-[#FFFFFF] transition-colors"
                  >
                    <ArrowDownLeft className="w-4 h-4 text-[#DFFF35]" />
                    <span>Deposit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setViewingCustomer(null);
                      onQuickTransaction('Withdrawal', viewingCustomer.id);
                    }}
                    className="flex flex-col items-center gap-1 py-2.5 rounded-xl bg-[#1C1C1E] border border-[#222224] hover:bg-[#222224] text-xs font-medium text-[#FFFFFF] transition-colors"
                  >
                    <ArrowUpRight className="w-4 h-4 text-[#F6465D]" />
                    <span>Withdraw</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setViewingCustomer(null);
                      onQuickTransaction('Transfer', viewingCustomer.id);
                    }}
                    className="flex flex-col items-center gap-1 py-2.5 rounded-xl bg-[#1C1C1E] border border-[#222224] hover:bg-[#222224] text-xs font-medium text-[#FFFFFF] transition-colors"
                  >
                    <ArrowLeftRight className="w-4 h-4 text-[#C5E32B]" />
                    <span>Transfer</span>
                  </button>
                </div>
              )}
            </div>

            <div className="p-6 space-y-6 flex-1">
              {/* Contact & KYC Info */}
              <div>
                <h4 className="text-xs font-semibold text-[#8E9299] mb-2.5 flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#DFFF35]" />
                  <span>Account Profile</span>
                </h4>
                <div className="divide-y divide-[#222224] text-xs">
                  <div className="py-2.5 flex justify-between gap-4">
                    <span className="text-[#8E9299]">Status</span>
                    <span className="font-semibold text-[#FFFFFF]">{viewingCustomer.status}</span>
                  </div>
                  <div className="py-2.5 flex justify-between gap-4">
                    <span className="text-[#8E9299]">eKYC</span>
                    <span className={viewingCustomer.kycVerified ? 'text-[#DFFF35] font-semibold' : 'text-[#E9B949] font-semibold'}>
                      {viewingCustomer.kycVerified ? 'Verified' : 'Pending Review'}
                    </span>
                  </div>
                  <div className="py-2.5 flex justify-between gap-4">
                    <span className="text-[#8E9299]">Province</span>
                    <span className="text-[#FFFFFF]">{viewingCustomer.province}</span>
                  </div>
                  <div className="py-2.5 flex justify-between gap-4">
                    <span className="text-[#8E9299]">Email</span>
                    <span className="text-[#FFFFFF] truncate">{viewingCustomer.email}</span>
                  </div>
                  <div className="py-2.5 flex justify-between gap-4">
                    <span className="text-[#8E9299]">Phone</span>
                    <span className="font-mono text-[#FFFFFF]">{viewingCustomer.phone}</span>
                  </div>
                  <div className="py-2.5 flex justify-between gap-4">
                    <span className="text-[#8E9299]">Joined</span>
                    <span className="font-mono text-[#FFFFFF]">{viewingCustomer.joinedDate}</span>
                  </div>
                </div>
              </div>

              {/* Linked Credit & Savings */}
              {(viewingLoans.length > 0 || viewingSavings.length > 0) && (
                <div className="space-y-2.5">
                  <h4 className="text-xs font-semibold text-[#8E9299]">
                    Linked Products
                  </h4>
                  {viewingLoans.map((l) => (
                    <div
                      key={l.id}
                      className="p-3 rounded-xl bg-[#0A0A0A] border border-[#222224] flex items-center justify-between text-xs"
                    >
                      <div>
                        <div className="font-semibold text-[#FFFFFF]">{l.loanNumber}</div>
                        <div className="text-[#8E9299]">{l.purpose}</div>
                      </div>
                      <div className="text-right font-mono">
                        <div className="font-semibold text-[#FFFFFF]">
                          {formatCurrency(l.outstandingBalanceUsd, currency)}
                        </div>
                        <div className={l.status === 'Non-Performing' ? 'text-[#F6465D]' : 'text-[#8E9299]'}>
                          {l.status}
                        </div>
                      </div>
                    </div>
                  ))}
                  {viewingSavings.map((s) => (
                    <div
                      key={s.id}
                      className="p-3 rounded-xl bg-[#DFFF35]/10 border border-[#DFFF35]/30 flex items-center justify-between text-xs"
                    >
                      <div>
                        <div className="font-semibold text-[#FFFFFF]">{s.accountCode}</div>
                        <div className="text-[#8E9299]">{s.term} · {s.annualInterestRate}% APR</div>
                      </div>
                      <div className="text-right font-mono font-semibold text-[#DFFF35]">
                        {formatCurrency(s.currentBalanceUsd, currency)}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Recent Account Transactions */}
              <div className="space-y-2.5">
                <h4 className="text-xs font-semibold text-[#8E9299] flex items-center gap-1.5">
                  <History className="w-3.5 h-3.5 text-[#636366]" />
                  <span>Transaction History ({viewingTx.length})</span>
                </h4>
                {viewingTx.length === 0 ? (
                  <p className="text-xs text-[#636366]">No recorded transactions for this account yet.</p>
                ) : (
                  <div className="divide-y divide-[#222224] border border-[#222224] rounded-xl overflow-hidden">
                    {viewingTx.slice(0, 6).map((t) => (
                      <div key={t.id} className="px-3 py-2.5 flex items-center justify-between gap-2 text-xs">
                        <div className="min-w-0">
                          <div className="font-medium text-[#FFFFFF] truncate">{t.description}</div>
                          <div className="text-[11px] text-[#636366] font-mono">
                            {t.type} · {t.date}
                          </div>
                        </div>
                        <span className="font-mono font-semibold text-[#FFFFFF] tabular-nums shrink-0">
                          {formatCurrency(t.amountUsd, currency)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="p-4 border-t border-[#222224] flex items-center justify-between gap-2 bg-[#0A0A0A]/80">
              <div className="flex items-center gap-2">
                {permissions.canEditCustomer && (
                  <button
                    type="button"
                    onClick={() => openEditModal(viewingCustomer)}
                    className="px-3.5 py-2 rounded-xl border border-[#222224] bg-[#1C1C1E] hover:bg-[#0A0A0A] text-xs font-semibold text-[#FFFFFF]"
                  >
                    Edit Customer
                  </button>
                )}
                {permissions.canDeleteCustomer && (
                  <button
                    type="button"
                    onClick={() => setDeletingCustomer(viewingCustomer)}
                    className="px-3.5 py-2 rounded-xl bg-[#F6465D]/15 hover:bg-[#F6465D]/20 text-[#F6465D] text-xs font-semibold"
                  >
                    Delete
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => setViewingCustomer(null)}
                className="px-4 py-2 rounded-xl bg-[#DFFF35] text-[#000000] text-xs font-semibold hover:bg-[#C5E32B]"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Delete Dialog */}
      <ConfirmDialog
        open={Boolean(deletingCustomer)}
        title="Delete Customer Account?"
        description={
          deletingCustomer
            ? `This will permanently remove ${deletingCustomer.fullName} (${deletingCustomer.accountNumber}) from the demonstration registry. This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete Account"
        onCancel={() => setDeletingCustomer(null)}
        onConfirm={() => {
          if (deletingCustomer) {
            onDeleteCustomer(deletingCustomer.id);
            if (viewingCustomer?.id === deletingCustomer.id) {
              setViewingCustomer(null);
            }
          }
          setDeletingCustomer(null);
        }}
      />
    </div>
  );
}
