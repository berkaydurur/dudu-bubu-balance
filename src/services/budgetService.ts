import {
  CategoryBudget,
  CoupleProfile,
  CoupleSummary,
  ExpenseCategory,
  LoanItem,
  OverdraftAccount,
  PeriodMode,
  SettlementRecord,
  Transaction,
} from '../types';

const MONTHS_TR = [
  'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran',
  'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık',
];

const formatISO = (dt: Date): string => {
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

export interface PeriodBounds {
  startDate: string;
  endDate: string;
  label: string;
}

export const getPeriodBounds = (
  periodOffset: number = 0,
  mode: PeriodMode = 'calendar',
  salaryDay: number = 1
): PeriodBounds => {
  const now = new Date();

  if (mode === 'calendar' || salaryDay <= 1) {
    const target = new Date(now.getFullYear(), now.getMonth() + periodOffset, 1);
    const start = new Date(target.getFullYear(), target.getMonth(), 1);
    const end = new Date(target.getFullYear(), target.getMonth() + 1, 0);
    return {
      startDate: formatISO(start),
      endDate: formatISO(end),
      label: `${MONTHS_TR[start.getMonth()]} ${start.getFullYear()}`,
    };
  }

  // Salary period mode: e.g., salaryDay = 15
  const clampedDay = Math.min(28, Math.max(1, salaryDay));
  let baseMonth = now.getMonth();
  if (now.getDate() < clampedDay) {
    baseMonth -= 1;
  }
  const start = new Date(now.getFullYear(), baseMonth + periodOffset, clampedDay);
  const end = new Date(start.getFullYear(), start.getMonth() + 1, clampedDay - 1);

  return {
    startDate: formatISO(start),
    endDate: formatISO(end),
    label: `${start.getDate()} ${MONTHS_TR[start.getMonth()].slice(0, 3)} - ${end.getDate()} ${MONTHS_TR[end.getMonth()].slice(0, 3)}`,
  };
};

export const filterTransactionsByPeriod = (
  transactions: Transaction[],
  startDate: string,
  endDate: string
): Transaction[] => {
  return transactions.filter((tx) => tx.date >= startDate && tx.date <= endDate);
};

export const calculateCoupleSummary = (
  transactions: Transaction[],
  profile: CoupleProfile,
  settlements: SettlementRecord[] = []
): CoupleSummary => {
  let totalIncome = 0;
  let totalExpense = 0;
  let totalSavings = 0;
  let totalInterestAndFees = 0;
  let recurringTotal = 0;
  let installmentTotal = 0;

  let duduSpent = 0;
  let bubuSpent = 0;
  let duduPaid = 0;
  let bubuPaid = 0;

  transactions.forEach((tx) => {
    if (tx.type === 'income') {
      totalIncome += tx.amount;
      return;
    }

    if (tx.type === 'savings') {
      totalSavings += tx.amount;
      if (tx.paidBy === 'dudu') duduPaid += tx.amount;
      else if (tx.paidBy === 'bubu') bubuPaid += tx.amount;
      else {
        duduPaid += tx.split.duduAmount;
        bubuPaid += tx.split.bubuAmount;
      }
      return;
    }

    totalExpense += tx.amount;

    if (tx.type === 'interest_fee' || tx.isInterestOrFee) {
      totalInterestAndFees += tx.amount;
    }

    if (tx.isRecurring) {
      recurringTotal += tx.amount;
    }

    if ((tx.installmentCount || 1) > 1) {
      installmentTotal += tx.amount;
    }

    if (tx.paidBy === 'dudu') {
      duduPaid += tx.amount;
    } else if (tx.paidBy === 'bubu') {
      bubuPaid += tx.amount;
    } else {
      duduPaid += tx.amount / 2;
      bubuPaid += tx.amount / 2;
    }

    duduSpent += tx.split.duduAmount;
    bubuSpent += tx.split.bubuAmount;
  });

  const remainingBudget = Math.max(0, profile.monthlyBudget - totalExpense);
  const savingsRate = totalIncome > 0 ? Math.round((totalSavings / totalIncome) * 100) : 0;

  // Base difference: >0 means Bubu (Sultan) owes Dudu (Berkay)
  let settlementDifference = duduPaid - duduSpent;

  // Apply recorded settlements
  settlements.forEach((s) => {
    if (s.fromPartner === 'bubu' && s.toPartner === 'dudu') {
      settlementDifference -= s.amount;
    } else if (s.fromPartner === 'dudu' && s.toPartner === 'bubu') {
      settlementDifference += s.amount;
    }
  });

  if (Math.abs(settlementDifference) < 0.01) {
    settlementDifference = 0;
  }

  return {
    totalIncome,
    totalExpense,
    totalSavings,
    totalInterestAndFees,
    remainingBudget,
    savingsRate,
    duduSpent,
    bubuSpent,
    duduPaid,
    bubuPaid,
    settlementDifference,
    recurringTotal,
    installmentTotal,
  };
};

export interface CategoryBreakdownItem {
  category: ExpenseCategory;
  label: string;
  amount: number;
  percentage: number;
  color: string;
  icon: string;
  budgetLimit?: number;
  budgetRatio?: number;
}

export const CATEGORY_META: Record<string, { label: string; color: string; icon: string }> = {
  market: { label: 'Market & Gıda', color: '#10B981', icon: 'cart-outline' },
  dining: { label: 'Yeme & İçme', color: '#F59E0B', icon: 'restaurant-outline' },
  home_rent: { label: 'Kira & Ev', color: '#3B82F6', icon: 'home-outline' },
  bills: { label: 'Faturalar', color: '#8B5CF6', icon: 'flash-outline' },
  transport: { label: 'Ulaşım & Akaryakıt', color: '#06B6D4', icon: 'car-outline' },
  shopping: { label: 'Giyim & Alışveriş', color: '#EC4899', icon: 'bag-handle-outline' },
  interest_fee: { label: 'Faiz & Finansal Ek Masraf', color: '#EF4444', icon: 'alert-circle-outline' },
  savings: { label: 'Düzenli Birikim', color: '#F59E0B', icon: 'sparkles-outline' },
  entertainment: { label: 'Eğlence & Kültür', color: '#6366F1', icon: 'film-outline' },
  health: { label: 'Sağlık & Bakım', color: '#14B8A6', icon: 'medkit-outline' },
  travel: { label: 'Seyahat & Tatil', color: '#F97316', icon: 'airplane-outline' },
  other: { label: 'Diğer', color: '#6B7280', icon: 'ellipsis-horizontal-outline' },
};

export const getCategoryBreakdown = (
  transactions: Transaction[],
  categoryBudgets: CategoryBudget[] = []
): CategoryBreakdownItem[] => {
  const amounts: Record<string, number> = {};
  let total = 0;

  transactions.forEach((tx) => {
    if (tx.type === 'expense' || tx.type === 'interest_fee') {
      const cat = tx.type === 'interest_fee' ? 'interest_fee' : tx.category || 'other';
      amounts[cat] = (amounts[cat] || 0) + tx.amount;
      total += tx.amount;
    }
  });

  // Include categories that have a budget limit even if 0 spent so far
  categoryBudgets.forEach((cb) => {
    if (cb.monthlyLimit > 0 && amounts[cb.category] === undefined) {
      amounts[cb.category] = 0;
    }
  });

  return Object.entries(amounts)
    .filter(([cat, amt]) => amt > 0 || categoryBudgets.some((b) => b.category === cat && b.monthlyLimit > 0))
    .map(([cat, amt]) => {
      const meta = CATEGORY_META[cat] || { label: cat, color: '#6B7280', icon: 'cube-outline' };
      const limitObj = categoryBudgets.find((b) => b.category === cat);
      const budgetLimit = limitObj && limitObj.monthlyLimit > 0 ? limitObj.monthlyLimit : undefined;
      const budgetRatio = budgetLimit ? Math.round((amt / budgetLimit) * 100) : undefined;

      return {
        category: cat as ExpenseCategory,
        label: meta.label,
        amount: amt,
        percentage: total > 0 ? Math.round((amt / total) * 100) : 0,
        color: meta.color,
        icon: meta.icon,
        budgetLimit,
        budgetRatio,
      };
    })
    .sort((a, b) => b.amount - a.amount);
};

export interface FutureMonthLoad {
  monthKey: string;
  label: string;
  installmentsAmount: number;
  count: number;
}

export const getFutureInstallmentsSummary = (transactions: Transaction[]): FutureMonthLoad[] => {
  const today = new Date();
  const currentMonthKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
  const map: Record<string, { amount: number; count: number }> = {};

  transactions.forEach((tx) => {
    if ((tx.installmentCount || 1) > 1 && (tx.type === 'expense' || tx.type === 'interest_fee')) {
      const monthKey = tx.date.slice(0, 7);
      if (monthKey > currentMonthKey) {
        if (!map[monthKey]) map[monthKey] = { amount: 0, count: 0 };
        map[monthKey].amount += tx.amount;
        map[monthKey].count += 1;
      }
    }
  });

  return Object.entries(map)
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(0, 4)
    .map(([monthKey, val]) => {
      const [y, m] = monthKey.split('-').map(Number);
      return {
        monthKey,
        label: `${MONTHS_TR[(m - 1) % 12]} ${y}`,
        installmentsAmount: val.amount,
        count: val.count,
      };
    });
};

export interface MonthlyTrendPoint {
  monthKey: string;
  label: string;
  expense: number;
  income: number;
}

export const getMonthlyTrend = (transactions: Transaction[], monthsCount = 6): MonthlyTrendPoint[] => {
  const now = new Date();
  const points: MonthlyTrendPoint[] = [];

  for (let i = monthsCount - 1; i >= 0; i--) {
    const dt = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
    let expense = 0;
    let income = 0;

    transactions.forEach((tx) => {
      if (tx.date.startsWith(key)) {
        if (tx.type === 'expense' || tx.type === 'interest_fee') expense += tx.amount;
        else if (tx.type === 'income') income += tx.amount;
      }
    });

    points.push({
      monthKey: key,
      label: MONTHS_TR[dt.getMonth()].slice(0, 3),
      expense,
      income,
    });
  }

  return points;
};

export const getMonthOverMonthChange = (
  currentPeriodTxs: Transaction[],
  previousPeriodTxs: Transaction[]
): { currentTotal: number; previousTotal: number; percentChange: number | null } => {
  const sumExp = (list: Transaction[]) =>
    list
      .filter((t) => t.type === 'expense' || t.type === 'interest_fee')
      .reduce((acc, t) => acc + t.amount, 0);

  const currentTotal = sumExp(currentPeriodTxs);
  const previousTotal = sumExp(previousPeriodTxs);

  if (previousTotal === 0) {
    return { currentTotal, previousTotal, percentChange: null };
  }

  const percentChange = Math.round(((currentTotal - previousTotal) / previousTotal) * 100);
  return { currentTotal, previousTotal, percentChange };
};

export const exportTransactionsToCSV = (transactions: Transaction[]): string => {
  const header = ['Tarih', 'Başlık', 'Tür', 'Kategori', 'Ödeyen', 'Tutar (TL)', 'Taksit', 'Sabit Gider', 'Etiketler', 'Not'];
  const escape = (val: string) => `"${String(val || '').replace(/"/g, '""')}"`;

  const rows = transactions.map((tx) => [
    tx.date,
    escape(tx.title),
    tx.type === 'income' ? 'Gelir' : tx.type === 'savings' ? 'Birikim' : tx.type === 'interest_fee' ? 'Faiz/Masraf' : 'Gider',
    escape(CATEGORY_META[tx.category]?.label || tx.categoryLabel || tx.category),
    tx.paidBy === 'dudu' ? 'Berkay' : tx.paidBy === 'bubu' ? 'Sultan' : 'Ortak',
    tx.amount.toFixed(2),
    (tx.installmentCount || 1) > 1 ? `${tx.installmentIndex}/${tx.installmentCount}` : 'Tek Çekim',
    tx.isRecurring ? 'Evet' : 'Hayır',
    escape((tx.tags || []).join(', ')),
    escape(tx.note || ''),
  ]);

  return '\uFEFF' + [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
};

export interface NextMonthForecast {
  nextMonthLabel: string;
  recurringEstimate: number;
  nextMonthInstallments: number;
  nextMonthLoans: number;
  variableAverage: number;
  overdraftInterestEstimate: number;
  projectedTotal: number;
  activeMonthsCount: number;
}

export const calculateNextMonthForecast = (
  transactions: Transaction[],
  overdraftAccounts: OverdraftAccount[] = [],
  loans: LoanItem[] = []
): NextMonthForecast => {
  const now = new Date();
  const nextMonthDate = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  const nextMonthKey = `${nextMonthDate.getFullYear()}-${String(nextMonthDate.getMonth() + 1).padStart(2, '0')}`;
  const nextMonthLabel = `${MONTHS_TR[nextMonthDate.getMonth()]} ${nextMonthDate.getFullYear()}`;
  const currentMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

  // 1. Next month scheduled installments
  let nextMonthInstallments = 0;
  transactions.forEach((tx) => {
    if (
      (tx.installmentCount || 1) > 1 &&
      (tx.type === 'expense' || tx.type === 'interest_fee') &&
      tx.date.startsWith(nextMonthKey)
    ) {
      nextMonthInstallments += tx.amount;
    }
  });

  // 2. Group historical/current expenses by month (excluding future installments)
  const recurringByMonth: Record<string, number> = {};
  const variableByMonth: Record<string, number> = {};

  transactions.forEach((tx) => {
    if (tx.type !== 'expense' && tx.type !== 'interest_fee') return;
    const mKey = tx.date.slice(0, 7);
    if (mKey > currentMonthKey) return; // don't count future months in historical average

    if (tx.isRecurring) {
      recurringByMonth[mKey] = (recurringByMonth[mKey] || 0) + tx.amount;
    } else if ((tx.installmentCount || 1) <= 1) {
      variableByMonth[mKey] = (variableByMonth[mKey] || 0) + tx.amount;
    }
  });

  // Use the latest month's recurring total as the fixed baseline
  const recurringMonths = Object.keys(recurringByMonth).sort();
  const recurringEstimate =
    recurringMonths.length > 0 ? recurringByMonth[recurringMonths[recurringMonths.length - 1]] : 0;

  // Average variable spending over active months (up to last 6)
  const variableMonths = Object.keys(variableByMonth).sort().slice(-6);
  const activeMonthsCount = variableMonths.length;
  const variableSum = variableMonths.reduce((acc, k) => acc + variableByMonth[k], 0);
  const variableAverage = activeMonthsCount > 0 ? variableSum / activeMonthsCount : 0;

  // 3. Overdraft (Ek Hesap / KMH) monthly interest incl. %15 KKDF + %15 BSMV (x1.30)
  const overdraftInterestEstimate = overdraftAccounts.reduce((acc, oa) => {
    if (oa.usedAmount <= 0) return acc;
    return acc + oa.usedAmount * ((oa.interestRateMonthly || 4.25) / 100) * 1.3;
  }, 0);

  // 4. Active loan monthly installments
  const nextMonthLoans = loans.reduce((acc, loan) => {
    if (loan.paidInstallments < loan.totalInstallments) {
      return acc + loan.monthlyPayment;
    }
    return acc;
  }, 0);

  const projectedTotal =
    recurringEstimate +
    nextMonthInstallments +
    nextMonthLoans +
    variableAverage +
    overdraftInterestEstimate;

  return {
    nextMonthLabel,
    recurringEstimate,
    nextMonthInstallments,
    nextMonthLoans,
    variableAverage,
    overdraftInterestEstimate,
    projectedTotal,
    activeMonthsCount,
  };
};

export const formatCurrency = (amount: number, currency = '₺'): string => {
  return `${amount.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${currency}`;
};
