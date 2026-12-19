export type PartnerId = 'dudu' | 'bubu';

export interface Partner {
  id: PartnerId;
  name: string;
  avatarMood: 'happy' | 'love' | 'surprised' | 'saving' | 'coffee';
  color: string;
  themeColor: string;
}

export interface CoupleProfile {
  id: string;
  partner1: Partner; // Dudu (Berkay)
  partner2: Partner; // Bubu (Sultan)
  coupleSince: string;
  pairCode: string;
  currency: string;
  isSynced: boolean;
  lastSyncedAt?: string;
  monthlyBudget: number;
  salaryDay?: number; // 1-28, default 1
}

export type TransactionType = 'expense' | 'income' | 'savings' | 'interest_fee';

export type ExpenseCategory =
  | 'market'
  | 'dining'
  | 'home_rent'
  | 'bills'
  | 'transport'
  | 'entertainment'
  | 'health'
  | 'travel'
  | 'shopping'
  | 'interest_fee'
  | 'savings'
  | 'other';

export type SplitType = 'equal' | 'dudu_100' | 'bubu_100' | 'custom';

export interface Transaction {
  id: string;
  title: string;
  amount: number;
  type: TransactionType;
  category: ExpenseCategory;
  categoryLabel: string;
  paidBy: PartnerId | 'joint';
  split: {
    type: SplitType;
    duduAmount: number;
    bubuAmount: number;
  };
  cardId?: string;
  date: string; // YYYY-MM-DD
  note?: string;
  isRecurring?: boolean;
  isInterestOrFee?: boolean;
  interestDetails?: {
    feeType: 'akdi_faiz' | 'gecikme_faizi' | 'bsmv' | 'kkdf' | 'kart_aidati' | 'nakit_avans';
    baseAmount?: number;
    rate?: number;
  };
  installmentCount?: number;
  installmentIndex?: number;
  installmentGroupId?: string;
  tags?: string[];
}

export interface CategoryBudget {
  id: string;
  category: ExpenseCategory;
  monthlyLimit: number;
}

export interface SettlementRecord {
  id: string;
  amount: number;
  fromPartner: PartnerId;
  toPartner: PartnerId;
  settledAt: string;
  note?: string;
}

export type PeriodMode = 'calendar' | 'salary';

export type BankType = 'garanti' | 'akbank' | 'isbank' | 'yapikredi' | 'enpara' | 'qnb' | 'ziraat' | 'other';

export interface CardItem {
  id: string;
  bank: BankType;
  bankName: string;
  cardName: string;
  cardType: 'credit' | 'debit';
  owner: PartnerId | 'joint';
  cardNumberLast4: string;
  totalLimit: number;
  currentDebt: number;
  availableLimit: number;
  statementDay: number;
  dueDay: number;
  interestRateMonthly: number;
  minimumPaymentRate: number;
  color: string;
  accentColor: string;
}

export interface OverdraftAccount {
  id: string;
  bankName: string;
  accountName: string;
  owner: PartnerId | 'joint';
  totalLimit: number;
  usedAmount: number;
  availableLimit: number;
  interestRateMonthly: number;
  note?: string;
}

export type LoanType = 'ihtiyac' | 'konut' | 'tasit' | 'egitim' | 'diger';

export interface LoanItem {
  id: string;
  bankName: string;
  loanName: string;
  loanType: LoanType;
  owner: PartnerId | 'joint';
  principalAmount: number;
  monthlyPayment: number;
  totalInstallments: number;
  paidInstallments: number;
  remainingInstallments: number;
  remainingTotal: number;
  interestRateMonthly: number;
  dueDay: number;
  startDate: string;
  note?: string;
}

export interface SavingsGoal {
  id: string;
  title: string;
  targetAmount: number;
  currentAmount: number;
  monthlyTarget: number;
  targetDate: string;
  category: 'travel' | 'home' | 'emergency' | 'wedding' | 'vehicle' | 'gadget' | 'other';
  icon: string;
  duduContribution: number;
  bubuContribution: number;
  history: {
    id: string;
    date: string;
    amount: number;
    by: PartnerId;
    note?: string;
  }[];
}

export interface ParsedStatementItem {
  id: string;
  date: string;
  description: string;
  amount: number;
  category: ExpenseCategory;
  type: 'expense' | 'payment' | 'interest_fee';
  selected: boolean;
  assignedTo: PartnerId | 'joint';
}

export interface StatementParseResult {
  bankName: string;
  bank: BankType;
  cardLast4: string;
  statementDate: string;
  startDate: string;
  endDate: string;
  totalDebt: number;
  minimumDue: number;
  totalInterestAndFees: number;
  items: ParsedStatementItem[];
  rawTextPreview?: string;
}

export interface CoupleSummary {
  totalIncome: number;
  totalExpense: number;
  totalSavings: number;
  totalInterestAndFees: number;
  remainingBudget: number;
  savingsRate: number;
  duduSpent: number;
  bubuSpent: number;
  duduPaid: number;
  bubuPaid: number;
  settlementDifference: number; // >0 means Bubu owes Dudu, <0 means Dudu owes Bubu
  recurringTotal: number;
  installmentTotal: number;
}
