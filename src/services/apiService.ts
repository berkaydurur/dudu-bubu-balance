import {
  CardItem,
  CategoryBudget,
  CoupleProfile,
  ExpenseCategory,
  LoanItem,
  OverdraftAccount,
  PartnerId,
  SavingsGoal,
  SettlementRecord,
  Transaction,
} from '../types';

const API_BASE_URL =
  (typeof process !== 'undefined' && process.env?.EXPO_PUBLIC_API_URL) ||
  'http://localhost:3001';

const PAIR_CODE_STORAGE_KEY = 'dudu_bubu_pair_code';

export interface RateTier {
  label: string;
  contractual: number;
  late: number;
}

export interface TcmbRates {
  source: 'tcmb' | 'fallback';
  effectiveDate: string;
  fetchedAt: string | null;
  referenceRate: number;
  tiers: {
    low: RateTier;
    mid: RateTier;
    high: RateTier;
  };
  cashAdvance: { contractual: number; late: number };
  fx: { contractual: number; late: number };
  cached?: boolean;
  stale?: boolean;
}

export interface SyncPayload {
  profile: CoupleProfile;
  cards: CardItem[];
  transactions: Transaction[];
  goals: SavingsGoal[];
  categoryBudgets: CategoryBudget[];
  settlements: SettlementRecord[];
  overdraftAccounts: OverdraftAccount[];
  loans: LoanItem[];
}

class ApiService {
  private pairCode = 'BUBU-7429';

  constructor() {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const saved = window.localStorage.getItem(PAIR_CODE_STORAGE_KEY);
        if (saved) this.pairCode = saved;
      }
    } catch {
      // ignore storage errors
    }
  }

  getPairCode(): string {
    return this.pairCode;
  }

  setPairCode(code: string): void {
    this.pairCode = code.trim().toUpperCase() || 'BUBU-7429';
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(PAIR_CODE_STORAGE_KEY, this.pairCode);
      }
    } catch {
      // ignore
    }
  }

  private async request<T>(path: string, options: RequestInit = {}): Promise<T> {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        'x-pair-code': this.pairCode,
        ...(options.headers || {}),
      },
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => '');
      throw new Error(errorText || `API error: ${response.status}`);
    }

    return response.json() as Promise<T>;
  }

  async sync(pairCodeOverride?: string): Promise<SyncPayload> {
    if (pairCodeOverride) {
      this.setPairCode(pairCodeOverride);
    }
    return this.request<SyncPayload>('/api/sync');
  }

  async updateProfile(profile: CoupleProfile): Promise<{ profile: CoupleProfile }> {
    return this.request<{ profile: CoupleProfile }>('/api/profile', {
      method: 'PUT',
      body: JSON.stringify(profile),
    });
  }

  async addTransaction(tx: Transaction): Promise<void> {
    await this.request('/api/transactions', {
      method: 'POST',
      body: JSON.stringify(tx),
    });
  }

  async updateTransaction(tx: Transaction): Promise<void> {
    await this.request(`/api/transactions/${encodeURIComponent(tx.id)}`, {
      method: 'PUT',
      body: JSON.stringify(tx),
    });
  }

  async addTransactionsBatch(transactions: Transaction[]): Promise<void> {
    await this.request('/api/transactions/batch', {
      method: 'POST',
      body: JSON.stringify({ transactions }),
    });
  }

  async deleteTransaction(id: string): Promise<void> {
    await this.request(`/api/transactions/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  }

  async addCard(card: CardItem): Promise<void> {
    await this.request('/api/cards', {
      method: 'POST',
      body: JSON.stringify(card),
    });
  }

  async addGoal(goal: SavingsGoal): Promise<void> {
    await this.request('/api/goals', {
      method: 'POST',
      body: JSON.stringify(goal),
    });
  }

  async contributeGoal(
    goalId: string,
    amount: number,
    by: PartnerId | 'joint',
    note?: string
  ): Promise<void> {
    await this.request(`/api/goals/${encodeURIComponent(goalId)}/contribute`, {
      method: 'POST',
      body: JSON.stringify({ amount, by, note }),
    });
  }

  async upsertCategoryBudget(category: ExpenseCategory, monthlyLimit: number): Promise<void> {
    await this.request('/api/category-budgets', {
      method: 'PUT',
      body: JSON.stringify({ category, monthlyLimit }),
    });
  }

  async addSettlement(
    amount: number,
    fromPartner: PartnerId,
    toPartner: PartnerId,
    note?: string
  ): Promise<void> {
    await this.request('/api/settlements', {
      method: 'POST',
      body: JSON.stringify({ amount, fromPartner, toPartner, note }),
    });
  }

  async addOverdraftAccount(account: OverdraftAccount): Promise<void> {
    await this.request('/api/overdraft-accounts', {
      method: 'POST',
      body: JSON.stringify(account),
    });
  }

  async updateOverdraftAccount(account: OverdraftAccount): Promise<void> {
    await this.request(`/api/overdraft-accounts/${encodeURIComponent(account.id)}`, {
      method: 'PUT',
      body: JSON.stringify(account),
    });
  }

  async deleteOverdraftAccount(id: string): Promise<void> {
    await this.request(`/api/overdraft-accounts/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  }

  async addLoan(loan: LoanItem): Promise<void> {
    await this.request('/api/loans', {
      method: 'POST',
      body: JSON.stringify(loan),
    });
  }

  async updateLoan(loan: LoanItem): Promise<void> {
    await this.request(`/api/loans/${encodeURIComponent(loan.id)}`, {
      method: 'PUT',
      body: JSON.stringify(loan),
    });
  }

  async payLoanInstallment(id: string): Promise<void> {
    await this.request(`/api/loans/${encodeURIComponent(id)}/pay`, {
      method: 'POST',
    });
  }

  async deleteLoan(id: string): Promise<void> {
    await this.request(`/api/loans/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  }

  async resetCoupleData(): Promise<void> {
    await this.request('/api/couple/reset', {
      method: 'DELETE',
    });
  }

  async getInterestRates(refresh = false): Promise<TcmbRates> {
    const query = refresh ? '?refresh=1' : '';
    return this.request<TcmbRates>(`/api/rates${query}`);
  }
}

export const apiService = new ApiService();
