import { CardItem, CoupleProfile, SavingsGoal, Transaction } from '../types';
import { initialCards, initialCoupleProfile, initialSavingsGoals, initialTransactions } from '../constants/mockData';

const KEYS = {
  PROFILE: 'dudu_bubu_v2_couple_profile',
  TRANSACTIONS: 'dudu_bubu_v2_transactions',
  CARDS: 'dudu_bubu_v2_cards',
  GOALS: 'dudu_bubu_v2_goals',
};

// Safe storage wrapper for React Native & Web
class StorageService {
  private memoryStore: Record<string, string> = {};

  private setItem(key: string, value: string): void {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(key, value);
      }
    } catch (e) {
      // fallback
    }
    this.memoryStore[key] = value;
  }

  private getItem(key: string): string | null {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const item = window.localStorage.getItem(key);
        if (item) return item;
      }
    } catch (e) {
      // fallback
    }
    return this.memoryStore[key] || null;
  }

  getCoupleProfile(): CoupleProfile {
    const data = this.getItem(KEYS.PROFILE);
    if (data) {
      try {
        return JSON.parse(data);
      } catch (e) {}
    }
    return initialCoupleProfile;
  }

  saveCoupleProfile(profile: CoupleProfile): void {
    this.setItem(KEYS.PROFILE, JSON.stringify(profile));
  }

  getTransactions(): Transaction[] {
    const data = this.getItem(KEYS.TRANSACTIONS);
    if (data) {
      try {
        return JSON.parse(data);
      } catch (e) {}
    }
    return initialTransactions;
  }

  saveTransactions(transactions: Transaction[]): void {
    this.setItem(KEYS.TRANSACTIONS, JSON.stringify(transactions));
  }

  getCards(): CardItem[] {
    const data = this.getItem(KEYS.CARDS);
    if (data) {
      try {
        return JSON.parse(data);
      } catch (e) {}
    }
    return initialCards;
  }

  saveCards(cards: CardItem[]): void {
    this.setItem(KEYS.CARDS, JSON.stringify(cards));
  }

  getSavingsGoals(): SavingsGoal[] {
    const data = this.getItem(KEYS.GOALS);
    if (data) {
      try {
        return JSON.parse(data);
      } catch (e) {}
    }
    return initialSavingsGoals;
  }

  saveSavingsGoals(goals: SavingsGoal[]): void {
    this.setItem(KEYS.GOALS, JSON.stringify(goals));
  }

  exportBackup(): string {
    const backup = {
      profile: this.getCoupleProfile(),
      transactions: this.getTransactions(),
      cards: this.getCards(),
      goals: this.getSavingsGoals(),
      exportedAt: new Date().toISOString(),
    };
    return JSON.stringify(backup, null, 2);
  }

  importBackup(jsonString: string): boolean {
    try {
      const data = JSON.parse(jsonString);
      if (data.profile) this.saveCoupleProfile(data.profile);
      if (data.transactions) this.saveTransactions(data.transactions);
      if (data.cards) this.saveCards(data.cards);
      if (data.goals) this.saveSavingsGoals(data.goals);
      return true;
    } catch (e) {
      return false;
    }
  }

  resetToDefault(): void {
    this.saveCoupleProfile(initialCoupleProfile);
    this.saveTransactions(initialTransactions);
    this.saveCards(initialCards);
    this.saveSavingsGoals(initialSavingsGoals);
  }
}

export const storageService = new StorageService();
