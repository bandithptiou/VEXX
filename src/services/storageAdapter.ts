import { BankState } from '../types/banking';
import { createInitialBankState } from '../data/seedData';

const STORAGE_KEY = 'bankx_digital_demo_state_v1';

export type PersistenceBackend = 'localStorage' | 'supabase-ready' | 'firebase-ready';

/**
 * Repository abstraction designed so LocalStorage can be swapped cleanly
 * for Supabase (PostgreSQL) or Firebase (Firestore) in production.
 */
export interface IBankingRepository {
  readonly backendName: PersistenceBackend;
  loadState(): BankState;
  saveState(state: BankState): void;
  resetState(): BankState;
}

class LocalStorageBankingAdapter implements IBankingRepository {
  readonly backendName: PersistenceBackend = 'localStorage';

  loadState(): BankState {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const seed = createInitialBankState();
        this.saveState(seed);
        return seed;
      }
      const parsed = JSON.parse(raw) as Partial<BankState>;
      if (
        !parsed ||
        !Array.isArray(parsed.customers) ||
        !Array.isArray(parsed.transactions) ||
        !Array.isArray(parsed.loans) ||
        !Array.isArray(parsed.savings) ||
        !Array.isArray(parsed.assets) ||
        !Array.isArray(parsed.monthlyPerformance)
      ) {
        const seed = createInitialBankState();
        this.saveState(seed);
        return seed;
      }
      return {
        customers: parsed.customers,
        transactions: parsed.transactions,
        loans: parsed.loans,
        savings: parsed.savings,
        assets: parsed.assets,
        monthlyPerformance: parsed.monthlyPerformance,
        notifications: Array.isArray(parsed.notifications)
          ? parsed.notifications
          : createInitialBankState().notifications,
        lastUpdated: parsed.lastUpdated ?? new Date().toISOString(),
      };
    } catch {
      return createInitialBankState();
    }
  }

  saveState(state: BankState): void {
    try {
      const next: BankState = {
        ...state,
        lastUpdated: new Date().toISOString(),
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors in restricted sandboxes
    }
  }

  resetState(): BankState {
    const seed = createInitialBankState();
    this.saveState(seed);
    return seed;
  }
}

export const bankingRepository: IBankingRepository = new LocalStorageBankingAdapter();

/**
 * Future Cloud Integration Blueprint (Supabase / Firebase):
 * Implement `loadStateAsync` / `saveStateAsync` on a cloud repository class
 * using the same `BankState` schema and inject it into the application provider.
 */
export const CLOUD_ADAPTER_SPEC = {
  supabaseTables: [
    'bankx_customers',
    'bankx_transactions',
    'bankx_loans',
    'bankx_savings',
    'bankx_digital_assets',
    'bankx_monthly_performance',
  ],
  firestoreCollections: [
    'customers',
    'transactions',
    'loans',
    'savingsAccounts',
    'digitalAssets',
    'monthlyPerformance',
  ],
} as const;
