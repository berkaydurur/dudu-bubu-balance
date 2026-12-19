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
const AUTH_TOKEN_STORAGE_KEY = 'capacious_auth_token';

export interface AuthUser {
  id: string;
  email: string;
  displayName: string;
  partnerId: PartnerId;
  coupleId: string;
}

export interface AuthResponse {
  token: string;
  expiresAt: string;
  user: AuthUser;
  profile: CoupleProfile;
}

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
  private authToken: string | null = null;
  private onUnauthorized: (() => void) | null = null;

  constructor() {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const saved = window.localStorage.getItem(PAIR_CODE_STORAGE_KEY);
        if (saved) this.pairCode = saved;
        const savedToken = window.localStorage.getItem(AUTH_TOKEN_STORAGE_KEY);
        if (savedToken) this.authToken = savedToken;
      }
    } catch {
      // ignore storage errors
    }
  }

  setOnUnauthorized(cb: (() => void) | null): void {
    this.onUnauthorized = cb;
  }

  getToken(): string | null {
    return this.authToken;
  }

  setToken(token: string | null): void {
    this.authToken = token;
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        if (token) {
          window.localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, token);
        } else {
          window.localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
        }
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
    const authHeaders: Record<string, string> = this.authToken
      ? { Authorization: `Bearer ${this.authToken}` }
      : {};

    const response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        'x-pair-code': this.pairCode,
        ...authHeaders,
        ...(options.headers || {}),
      },
    });

    if (response.status === 401 && !path.startsWith('/api/auth/login') && !path.startsWith('/api/auth/register')) {
      this.setToken(null);
      if (this.onUnauthorized) this.onUnauthorized();
    }

    if (!response.ok) {
      let message = `API error: ${response.status}`;
      try {
        const errData = await response.json();
        if (errData?.error) message = errData.error;
      } catch {
        const errorText = await response.text().catch(() => '');
        if (errorText) message = errorText;
      }
      throw new Error(message);
    }

    return response.json() as Promise<T>;
  }

  async register(params: {
    email: string;
    password: string;
    displayName: string;
    partnerId: PartnerId;
    pairCode?: string;
  }): Promise<AuthResponse> {
    const data = await this.request<AuthResponse>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(params),
    });
    this.setToken(data.token);
    this.setPairCode(data.profile.pairCode);
    return data;
  }

  async login(email: string, password: string): Promise<AuthResponse> {
    const data = await this.request<AuthResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    this.setToken(data.token);
    this.setPairCode(data.profile.pairCode);
    return data;
  }

  async getMe(): Promise<{ user: AuthUser; profile: CoupleProfile }> {
    return this.request<{ user: AuthUser; profile: CoupleProfile }>('/api/auth/me');
  }

  async logout(): Promise<void> {
    try {
      if (this.authToken) {
        await this.request('/api/auth/logout', { method: 'POST' });
      }
    } catch {
      // always clear local token
    } finally {
      this.setToken(null);
    }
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

  async addTransactionsBatch(
    transactions: Transaction[],
    statementCardSync?: { cardId: string; totalDebt: number }
  ): Promise<void> {
    await this.request('/api/transactions/batch', {
      method: 'POST',
      body: JSON.stringify({
        transactions,
        cardId: statementCardSync?.cardId,
        statementTotalDebt: statementCardSync?.totalDebt,
      }),
    });
  }

  async deleteTransaction(id: string): Promise<void> {
    await this.request(`/api/transactions/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  }

  async batchDeleteTransactions(ids: string[]): Promise<void> {
    await this.request('/api/transactions/batch-delete', {
      method: 'POST',
      body: JSON.stringify({ ids }),
    });
  }

  async batchUpdateTransactions(
    ids: string[],
    updates: { paidBy?: PartnerId | 'joint'; category?: ExpenseCategory; categoryLabel?: string }
  ): Promise<void> {
    await this.request('/api/transactions/batch-update', {
      method: 'POST',
      body: JSON.stringify({ ids, ...updates }),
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

  async joinCouple(pairCode: string): Promise<{ user: AuthUser; profile: CoupleProfile }> {
    const cleanCode = pairCode.trim().toUpperCase();
    const res = await this.request<{ user: AuthUser; profile: CoupleProfile }>('/api/couple/join', {
      method: 'POST',
      body: JSON.stringify({ pairCode: cleanCode }),
    });
    this.setPairCode(res.profile.pairCode);
    return res;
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

  async getOcrStatus(): Promise<{ visionEnabled: boolean }> {
    return this.request<{ visionEnabled: boolean }>('/api/ocr/status');
  }

  async parseStatementWithVision(
    files: { mimeType: string; dataBase64: string; name?: string }[]
  ): Promise<any> {
    return this.request<any>('/api/ocr/parse-images', {
      method: 'POST',
      body: JSON.stringify({ files }),
    });
  }
}

export const apiService = new ApiService();
