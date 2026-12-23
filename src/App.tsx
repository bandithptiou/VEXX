import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BankState,
  CurrencyCode,
  Customer,
  DigitalAsset,
  LoanStatus,
  ModuleId,
  SavingsTerm,
  Transaction,
  TransactionType,
  UserRole,
} from './types/banking';
import { ROLE_PERMISSIONS } from './config/roles';
import {
  findSectionForNav,
  getAllowedTabsForSection,
} from './config/navigation';
import { bankingRepository } from './services/storageAdapter';
import {
  calculateFinancialKPIs,
  calculateMonthlyInstallment,
  getTermMonths,
} from './utils/financialCalculations';
import { LayoutShell } from './components/LayoutShell';
import { ExecutiveDashboard } from './components/ExecutiveDashboard';
import { CustomerManagement } from './components/CustomerManagement';
import { TransactionsModule } from './components/TransactionsModule';
import { VexxExchange } from './components/VexxExchange';
import { LoanManagement } from './components/LoanManagement';
import { SavingsManagement } from './components/SavingsManagement';
import { DigitalAssetManagement } from './components/DigitalAssetManagement';
import { FinancialAnalytics } from './components/FinancialAnalytics';
import { FinancialReports } from './components/FinancialReports';
import { AiAssistantModule } from './components/AiAssistantModule';
import { EfmiCourseModule } from './components/EfmiCourseModule';
import { SystemSettingsModule } from './components/SystemSettingsModule';
import { SectionTabs } from './components/ui/SectionTabs';
import { ConfirmDialog } from './components/ui/ConfirmDialog';
import { ToastContainer, ToastMessage } from './components/ui/Toast';

export default function App() {
  const [state, setState] = useState<BankState>(() => bankingRepository.loadState());
  const [activeModule, setActiveModule] = useState<ModuleId>('dashboard');
  const [activeNavId, setActiveNavId] = useState<string>('dashboard');
  const [subView, setSubView] = useState<string | undefined>(undefined);
  const [currency, setCurrency] = useState<CurrencyCode>('USD');
  const [currentRole, setCurrentRole] = useState<UserRole>('Administrator');

  // Deep-link signals for quick action entry points
  const [addCustomerSignal, setAddCustomerSignal] = useState(0);
  const [createLoanSignal, setCreateLoanSignal] = useState(0);
  const [addAssetSignal, setAddAssetSignal] = useState(0);
  const [txPreset, setTxPreset] = useState<{
    type: TransactionType;
    customerId?: string;
    key: number;
  }>({ type: 'Deposit', key: 0 });

  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = useCallback((message: string, tone: ToastMessage['tone'] = 'success') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-2), { id, tone, message }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const permissions = ROLE_PERMISSIONS[currentRole];

  useEffect(() => {
    bankingRepository.saveState(state);
  }, [state]);

  // If user switches to a role that cannot access the current module, fall back to dashboard
  useEffect(() => {
    if (!permissions.allowedModules.includes(activeModule)) {
      setActiveModule('dashboard');
      setActiveNavId('dashboard');
      setSubView(undefined);
    }
  }, [permissions, activeModule]);

  const kpis = useMemo(() => calculateFinancialKPIs(state), [state]);

  const handleSelectNav = (module: ModuleId, nextSubView?: string, navId?: string) => {
    setActiveModule(module);
    setSubView(nextSubView);
    setActiveNavId(navId ?? module);
    if (module === 'transactions') {
      if (nextSubView === 'transfer') {
        setTxPreset((p) => ({ type: 'Transfer', key: p.key + 1 }));
      } else if (nextSubView === 'deposit') {
        setTxPreset((p) => ({ type: 'Deposit', key: p.key + 1 }));
      }
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleQuickAction = (
    action: 'add-customer' | 'deposit' | 'withdraw' | 'transfer' | 'create-loan' | 'add-asset'
  ) => {
    if (action === 'add-customer') {
      if (!permissions.allowedModules.includes('customers')) {
        pushToast(`Role "${currentRole}" cannot access Customers.`, 'error');
        return;
      }
      handleSelectNav('customers', 'directory', 'customers');
      setAddCustomerSignal((n) => n + 1);
    } else if (action === 'deposit' || action === 'withdraw' || action === 'transfer') {
      if (!permissions.allowedModules.includes('transactions')) {
        pushToast(`Role "${currentRole}" cannot access Transactions.`, 'error');
        return;
      }
      const mappedType: TransactionType =
        action === 'deposit' ? 'Deposit' : action === 'withdraw' ? 'Withdrawal' : 'Transfer';
      setTxPreset((p) => ({ type: mappedType, key: p.key + 1 }));
      handleSelectNav(
        'transactions',
        action === 'transfer' ? 'transfer' : 'deposit',
        action === 'transfer' ? 'transfers' : 'deposits-withdrawals'
      );
    } else if (action === 'create-loan') {
      if (!permissions.allowedModules.includes('loans')) {
        pushToast(`Role "${currentRole}" cannot access Loans.`, 'error');
        return;
      }
      handleSelectNav('loans', undefined, 'loans');
      setCreateLoanSignal((n) => n + 1);
    } else if (action === 'add-asset') {
      if (!permissions.allowedModules.includes('assets')) {
        pushToast(`Role "${currentRole}" cannot access Digital Assets.`, 'error');
        return;
      }
      handleSelectNav('assets', 'registry', 'assets');
      setAddAssetSignal((n) => n + 1);
    }
  };

  const handleQuickTransactionForCustomer = (type: TransactionType, customerId: string) => {
    if (!permissions.allowedModules.includes('transactions')) {
      pushToast(`Role "${currentRole}" cannot execute transactions.`, 'error');
      return;
    }
    setTxPreset((p) => ({ type, customerId, key: p.key + 1 }));
    handleSelectNav(
      'transactions',
      type === 'Transfer' ? 'transfer' : 'deposit',
      type === 'Transfer' ? 'transfers' : 'deposits-withdrawals'
    );
  };

  // Customer CRUD
  const handleAddCustomer = (
    payload: Omit<Customer, 'id' | 'accountNumber' | 'joinedDate'>
  ) => {
    const nextNum = 1001 + state.customers.length + Math.floor(Math.random() * 10);
    const newCustomer: Customer = {
      ...payload,
      id: `cust-${Date.now()}`,
      accountNumber: `VX-KH-${nextNum}`,
      joinedDate: new Date().toISOString().slice(0, 10),
    };
    setState((prev) => ({
      ...prev,
      customers: [newCustomer, ...prev.customers],
    }));
    pushToast(`Created customer account ${newCustomer.accountNumber} for ${newCustomer.fullName}.`);
  };

  const handleUpdateCustomer = (updated: Customer) => {
    setState((prev) => ({
      ...prev,
      customers: prev.customers.map((c) => (c.id === updated.id ? updated : c)),
    }));
    pushToast(`Updated account details for ${updated.fullName}.`);
  };

  const handleDeleteCustomer = (customerId: string) => {
    const target = state.customers.find((c) => c.id === customerId);
    setState((prev) => ({
      ...prev,
      customers: prev.customers.filter((c) => c.id !== customerId),
    }));
    pushToast(`Removed customer ${target?.fullName ?? 'account'} from registry.`, 'info');
  };

  // Simulated Transaction Engine
  const handleExecuteTransaction = (payload: {
    type: TransactionType;
    customerId: string;
    recipientCustomerId?: string;
    amountUsd: number;
    channel: Transaction['channel'];
    description: string;
  }): { ok: boolean; error?: string } => {
    const source = state.customers.find((c) => c.id === payload.customerId);
    if (!source) return { ok: false, error: 'Source account not found.' };
    if (source.status !== 'Active') {
      return { ok: false, error: `Account ${source.accountNumber} is ${source.status}.` };
    }

    if (
      (payload.type === 'Withdrawal' || payload.type === 'Transfer') &&
      source.balanceUsd < payload.amountUsd
    ) {
      return {
        ok: false,
        error: `Insufficient funds in ${source.fullName}'s account (${source.accountNumber}).`,
      };
    }

    let recipient: Customer | undefined;
    if (payload.type === 'Transfer') {
      recipient = state.customers.find((c) => c.id === payload.recipientCustomerId);
      if (!recipient) return { ok: false, error: 'Recipient account not found.' };
      if (recipient.status !== 'Active') {
        return {
          ok: false,
          error: `Recipient account ${recipient.accountNumber} is ${recipient.status}.`,
        };
      }
    }

    const newTx: Transaction = {
      id: `tx-${Date.now()}`,
      reference: `TXN-${new Date().toISOString().slice(2, 10).replace(/-/g, '')}-${String(state.transactions.length + 1).padStart(2, '0')}`,
      customerId: source.id,
      customerName: source.fullName,
      accountNumber: source.accountNumber,
      recipientCustomerId: recipient?.id,
      recipientName: recipient?.fullName,
      recipientAccountNumber: recipient?.accountNumber,
      type: payload.type,
      amountUsd: payload.amountUsd,
      channel: payload.channel,
      status: 'Completed',
      date: new Date().toISOString().slice(0, 10),
      description: payload.description,
    };

    setState((prev) => ({
      ...prev,
      customers: prev.customers.map((c) => {
        if (c.id === source.id) {
          const delta = payload.type === 'Deposit' ? payload.amountUsd : -payload.amountUsd;
          return { ...c, balanceUsd: Number((c.balanceUsd + delta).toFixed(2)) };
        }
        if (recipient && c.id === recipient.id) {
          return {
            ...c,
            balanceUsd: Number((c.balanceUsd + payload.amountUsd).toFixed(2)),
          };
        }
        return c;
      }),
      transactions: [newTx, ...prev.transactions],
    }));

    pushToast(`Posted ${payload.type} ${newTx.reference} to ledger.`);
    return { ok: true };
  };

  // Loans
  const handleCreateLoan = (payload: {
    customerId: string;
    purpose: string;
    principalUsd: number;
    annualInterestRate: number;
    durationMonths: number;
  }) => {
    const customer = state.customers.find((c) => c.id === payload.customerId);
    if (!customer) return;

    const installment = calculateMonthlyInstallment(
      payload.principalUsd,
      payload.annualInterestRate,
      payload.durationMonths
    );

    const nextNum = 201 + state.loans.length;
    const newLoan = {
      id: `ln-${Date.now()}`,
      loanNumber: `LN-KH-${nextNum}`,
      customerId: customer.id,
      customerName: customer.fullName,
      purpose: payload.purpose,
      principalUsd: payload.principalUsd,
      annualInterestRate: payload.annualInterestRate,
      durationMonths: payload.durationMonths,
      monthlyInstallmentUsd: installment,
      outstandingBalanceUsd: payload.principalUsd,
      monthsPaid: 0,
      status: 'Active' as LoanStatus,
      startDate: new Date().toISOString().slice(0, 10),
    };

    setState((prev) => ({
      ...prev,
      loans: [newLoan, ...prev.loans],
    }));
    pushToast(`Originated loan ${newLoan.loanNumber} for ${customer.fullName}.`);
  };

  const handleUpdateLoanStatus = (loanId: string, status: LoanStatus) => {
    setState((prev) => ({
      ...prev,
      loans: prev.loans.map((l) =>
        l.id === loanId
          ? {
              ...l,
              status,
              outstandingBalanceUsd: status === 'Paid Off' ? 0 : l.outstandingBalanceUsd,
            }
          : l
      ),
    }));
    pushToast(`Loan status updated to ${status}.`, 'info');
  };

  const handleRecordLoanPayment = (loanId: string) => {
    setState((prev) => ({
      ...prev,
      loans: prev.loans.map((l) => {
        if (l.id !== loanId || l.status === 'Paid Off') return l;
        const monthlyInterest =
          l.outstandingBalanceUsd * (l.annualInterestRate / 100 / 12);
        const principalPaid = Math.max(0, l.monthlyInstallmentUsd - monthlyInterest);
        const nextOutstanding = Math.max(
          0,
          Number((l.outstandingBalanceUsd - principalPaid).toFixed(2))
        );
        const nextMonthsPaid = Math.min(l.durationMonths, l.monthsPaid + 1);
        const paidOff = nextOutstanding <= 0 || nextMonthsPaid >= l.durationMonths;
        return {
          ...l,
          monthsPaid: nextMonthsPaid,
          outstandingBalanceUsd: paidOff ? 0 : nextOutstanding,
          status: paidOff ? 'Paid Off' : l.status,
        };
      }),
    }));
    pushToast('Recorded 1 monthly loan installment payment.');
  };

  // Savings
  const handleCreateSavings = (payload: {
    customerId: string;
    initialDepositUsd: number;
    annualInterestRate: number;
    term: SavingsTerm;
  }) => {
    const customer = state.customers.find((c) => c.id === payload.customerId);
    if (!customer) return;
    const start = new Date();
    const maturity = new Date(start);
    maturity.setMonth(maturity.getMonth() + getTermMonths(payload.term));

    const newSavings = {
      id: `sav-${Date.now()}`,
      accountCode: `SAV-KH-${301 + state.savings.length}`,
      customerId: customer.id,
      customerName: customer.fullName,
      initialDepositUsd: payload.initialDepositUsd,
      currentBalanceUsd: payload.initialDepositUsd,
      annualInterestRate: payload.annualInterestRate,
      term: payload.term,
      startDate: start.toISOString().slice(0, 10),
      maturityDate: maturity.toISOString().slice(0, 10),
      status: 'Active' as const,
    };

    setState((prev) => ({
      ...prev,
      savings: [newSavings, ...prev.savings],
    }));
    pushToast(`Opened savings plan ${newSavings.accountCode} for ${customer.fullName}.`);
  };

  // Digital Bank Assets
  const handleAddAsset = (payload: Omit<DigitalAsset, 'id' | 'assetCode'>) => {
    const codePrefix = payload.category
      .split(' ')
      .map((w) => w[0])
      .join('')
      .slice(0, 3)
      .toUpperCase();
    const newAsset: DigitalAsset = {
      ...payload,
      id: `ast-${Date.now()}`,
      assetCode: `AST-${codePrefix}-${String(state.assets.length + 1).padStart(3, '0')}`,
    };
    setState((prev) => ({
      ...prev,
      assets: [newAsset, ...prev.assets],
    }));
    pushToast(`Registered digital asset ${newAsset.assetCode}.`);
  };

  const handleUpdateAsset = (updated: DigitalAsset) => {
    setState((prev) => ({
      ...prev,
      assets: prev.assets.map((a) => (a.id === updated.id ? updated : a)),
    }));
    pushToast(`Updated valuation for ${updated.assetCode}.`);
  };

  const handleDeleteAsset = (assetId: string) => {
    const target = state.assets.find((a) => a.id === assetId);
    setState((prev) => ({
      ...prev,
      assets: prev.assets.filter((a) => a.id !== assetId),
    }));
    pushToast(`Removed asset ${target?.assetCode ?? ''} from registry.`, 'info');
  };

  // Notifications & Reset
  const handleMarkNotificationRead = (id: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.id === id ? { ...n, read: true } : n
      ),
    }));
  };

  const handleMarkAllRead = () => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  };

  const handleConfirmResetDemoData = () => {
    const fresh = bankingRepository.resetState();
    setState(fresh);
    setResetConfirmOpen(false);
    pushToast('Restored original VEXX demonstration dataset.', 'info');
  };

  const { section: activeSection, tab: activeTab } = findSectionForNav(
    activeModule,
    subView,
    activeNavId
  );
  const sectionTabs = activeSection
    ? getAllowedTabsForSection(activeSection, permissions)
    : [];

  return (
    <>
      <LayoutShell
        activeModule={activeModule}
        activeNavId={activeNavId}
        subView={subView}
        onSelectNav={handleSelectNav}
        bankState={state}
        currency={currency}
        onChangeCurrency={setCurrency}
        currentRole={currentRole}
        onChangeRole={(role) => {
          setCurrentRole(role);
          pushToast(`Switched active role to ${role}.`, 'info');
        }}
        notifications={state.notifications}
        onMarkNotificationRead={handleMarkNotificationRead}
        onMarkAllRead={handleMarkAllRead}
        onRequestResetDemoData={() => setResetConfirmOpen(true)}
      >
        {activeSection && sectionTabs.length > 1 && (
          <SectionTabs
            tabs={sectionTabs}
            activeTabId={activeTab?.id ?? sectionTabs[0].id}
            ariaLabel={`${activeSection.label} sections`}
            onSelectTab={(tab) => handleSelectNav(tab.module, tab.subView, tab.id)}
          />
        )}

        {activeModule === 'dashboard' && (
          <ExecutiveDashboard
            state={state}
            kpis={kpis}
            currency={currency}
            onNavigate={handleSelectNav}
            onQuickAction={handleQuickAction}
          />
        )}
        {activeModule === 'customers' && (
          <CustomerManagement
            customers={state.customers}
            transactions={state.transactions}
            loans={state.loans}
            savings={state.savings}
            currency={currency}
            permissions={permissions}
            initialViewMode={subView === 'accounts' ? 'accounts' : 'directory'}
            openAddSignal={addCustomerSignal}
            onAddCustomer={handleAddCustomer}
            onUpdateCustomer={handleUpdateCustomer}
            onDeleteCustomer={handleDeleteCustomer}
            onQuickTransaction={handleQuickTransactionForCustomer}
          />
        )}
        {activeModule === 'transactions' && (
          <TransactionsModule
            customers={state.customers}
            transactions={state.transactions}
            currency={currency}
            permissions={permissions}
            initialType={txPreset.type}
            initialCustomerId={txPreset.customerId}
            presetKey={txPreset.key}
            onExecuteTransaction={handleExecuteTransaction}
          />
        )}
        {activeModule === 'exchange' && (
          <VexxExchange permissions={permissions} onNotify={pushToast} />
        )}
        {activeModule === 'loans' && (
          <LoanManagement
            loans={state.loans}
            customers={state.customers}
            currency={currency}
            permissions={permissions}
            openCreateSignal={createLoanSignal}
            onCreateLoan={handleCreateLoan}
            onUpdateLoanStatus={handleUpdateLoanStatus}
            onRecordPayment={handleRecordLoanPayment}
          />
        )}
        {activeModule === 'savings' && (
          <SavingsManagement
            savings={state.savings}
            customers={state.customers}
            currency={currency}
            permissions={permissions}
            onCreateSavings={handleCreateSavings}
          />
        )}
        {activeModule === 'assets' && (
          <DigitalAssetManagement
            assets={state.assets}
            currency={currency}
            permissions={permissions}
            initialSubView={subView === 'valuation' ? 'valuation' : 'registry'}
            openAddSignal={addAssetSignal}
            onAddAsset={handleAddAsset}
            onUpdateAsset={handleUpdateAsset}
            onDeleteAsset={handleDeleteAsset}
          />
        )}
        {activeModule === 'analytics' && (
          <FinancialAnalytics
            state={state}
            kpis={kpis}
            currency={currency}
            focusSection={subView === 'trends' ? 'trends' : 'kpis'}
          />
        )}
        {activeModule === 'reports' && (
          <FinancialReports
            state={state}
            kpis={kpis}
            currency={currency}
            permissions={permissions}
          />
        )}
        {activeModule === 'assistant' && (
          <AiAssistantModule state={state} kpis={kpis} currency={currency} />
        )}
        {activeModule === 'efmi' && (
          <EfmiCourseModule
            kpis={kpis}
            currency={currency}
            onNavigate={(mod) => handleSelectNav(mod, undefined, mod)}
          />
        )}
        {activeModule === 'settings' && (
          <SystemSettingsModule
            initialTab={subView === 'preferences' ? 'preferences' : 'users'}
            currentRole={currentRole}
            onChangeRole={(role) => {
              setCurrentRole(role);
              pushToast(`Switched active role to ${role}.`, 'info');
            }}
            currency={currency}
            onChangeCurrency={setCurrency}
            lastUpdated={state.lastUpdated}
            onRequestResetDemoData={() => setResetConfirmOpen(true)}
            recordCounts={{
              customers: state.customers.length,
              transactions: state.transactions.length,
              loans: state.loans.length,
              savings: state.savings.length,
              assets: state.assets.length,
            }}
          />
        )}
      </LayoutShell>

      <ConfirmDialog
        open={resetConfirmOpen}
        title="Reset Demonstration Data?"
        description="This will restore all customers, transactions, loans, savings plans, and digital assets back to the original VEXX demonstration dataset."
        confirmLabel="Reset Data"
        onCancel={() => setResetConfirmOpen(false)}
        onConfirm={handleConfirmResetDemoData}
      />

      <ToastContainer
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </>
  );
}
