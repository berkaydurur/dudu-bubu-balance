import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  SafeAreaView,
  StatusBar,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Platform,
  BackHandler,
  Animated,
  Easing,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from './src/constants/theme';
import {
  CardItem,
  CategoryBudget,
  CoupleProfile,
  ExpenseCategory,
  LoanItem,
  OverdraftAccount,
  PartnerId,
  PeriodMode,
  SavingsGoal,
  SettlementRecord,
  Transaction,
} from './src/types';
import { apiService, AuthResponse, AuthUser } from './src/services/apiService';
import {
  calculateCoupleSummary,
  calculateNextMonthForecast,
  filterTransactionsByPeriod,
  formatCurrency,
  getCategoryBreakdown,
  getPeriodBounds,
} from './src/services/budgetService';

// Components
import { CoupleHeader } from './src/components/CoupleHeader';
import { SummaryCard } from './src/components/SummaryCard';
import { CardCarousel } from './src/components/CardCarousel';
import { SavingsGoalList } from './src/components/SavingsGoalList';
import { TransactionList } from './src/components/TransactionList';
import { AnalyticsCharts } from './src/components/AnalyticsCharts';
import { OCRScannerModal } from './src/components/OCRScannerModal';
import { AddTransactionModal } from './src/components/AddTransactionModal';
import { AddCardModal } from './src/components/AddCardModal';
import { CoupleSyncModal } from './src/components/CoupleSyncModal';
import { AddSavingsModal } from './src/components/AddSavingsModal';
import { AddNewGoalModal } from './src/components/AddNewGoalModal';
import { OverdraftSection } from './src/components/OverdraftSection';
import { AddOverdraftModal } from './src/components/AddOverdraftModal';
import { LoanSection } from './src/components/LoanSection';
import { AddLoanModal } from './src/components/AddLoanModal';
import { AuthScreen } from './src/components/AuthScreen';
import { ToastBanner, ToastState } from './src/components/ToastBanner';
import { confirmAction } from './src/utils/uiFeedback';

const fallbackProfile: CoupleProfile = {
  id: 'couple-1',
  partner1: {
    id: 'dudu',
    name: 'Berkay',
    avatarMood: 'happy',
    color: '#5C4033',
    themeColor: '#8D6E63',
  },
  partner2: {
    id: 'bubu',
    name: 'Sultan',
    avatarMood: 'love',
    color: '#DB2777',
    themeColor: '#EC4899',
  },
  coupleSince: '2023-11-18',
  pairCode: 'BUBU-7429',
  currency: '₺',
  isSynced: false,
  monthlyBudget: 60000,
  salaryDay: 1,
};

export default function App() {
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [isAuthChecking, setIsAuthChecking] = useState<boolean>(true);
  const [profile, setProfile] = useState<CoupleProfile>(fallbackProfile);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [cards, setCards] = useState<CardItem[]>([]);
  const [goals, setGoals] = useState<SavingsGoal[]>([]);
  const [categoryBudgets, setCategoryBudgets] = useState<CategoryBudget[]>([]);
  const [settlements, setSettlements] = useState<SettlementRecord[]>([]);
  const [overdraftAccounts, setOverdraftAccounts] = useState<OverdraftAccount[]>([]);
  const [loans, setLoans] = useState<LoanItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [dbError, setDbError] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);

  const showToast = useCallback((type: ToastState['type'], message: string) => {
    setToast({ type, message });
  }, []);

  const runWithFeedback = useCallback(
    async (
      loadingMsg: string,
      successMsg: string,
      errorMsg: string,
      fn: () => Promise<void>
    ) => {
      showToast('loading', loadingMsg);
      try {
        await fn();
        showToast('success', successMsg);
      } catch (err: any) {
        console.error(errorMsg, err);
        showToast('error', err?.message || errorMsg);
      }
    },
    [showToast]
  );

  // Period filtering state
  const [periodOffset, setPeriodOffset] = useState<number>(0);
  const [periodMode, setPeriodMode] = useState<PeriodMode>('calendar');

  const [activeTab, setActiveTab] = useState<'home' | 'cards' | 'savings' | 'analytics'>('home');
  const tabHistoryRef = useRef<Array<'home' | 'cards' | 'savings' | 'analytics'>>(['home']);

  // Smooth directional tab transitions
  const TAB_ORDER: Record<'home' | 'cards' | 'savings' | 'analytics', number> = {
    home: 0,
    cards: 1,
    savings: 2,
    analytics: 3,
  };
  const prevTabRef = useRef<'home' | 'cards' | 'savings' | 'analytics'>('home');
  const screenOpacity = useRef(new Animated.Value(1)).current;
  const screenTranslateX = useRef(new Animated.Value(0)).current;
  const tabIndicatorAnim = useRef(new Animated.Value(0)).current;
  const [tabBarWidth, setTabBarWidth] = useState<number>(0);

  useEffect(() => {
    const prevIdx = TAB_ORDER[prevTabRef.current];
    const nextIdx = TAB_ORDER[activeTab];
    const direction = nextIdx >= prevIdx ? 1 : -1;
    prevTabRef.current = activeTab;

    const useNative = Platform.OS !== 'web';
    screenOpacity.setValue(0);
    screenTranslateX.setValue(direction * 18);

    Animated.parallel([
      Animated.timing(screenOpacity, {
        toValue: 1,
        duration: 240,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: useNative,
      }),
      Animated.timing(screenTranslateX, {
        toValue: 0,
        duration: 260,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: useNative,
      }),
      Animated.spring(tabIndicatorAnim, {
        toValue: nextIdx,
        damping: 20,
        stiffness: 220,
        mass: 0.7,
        useNativeDriver: useNative,
      }),
    ]).start();
  }, [activeTab]);

  const [isOCRVisible, setIsOCRVisible] = useState(false);
  const [isAddTxVisible, setIsAddTxVisible] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [isAddCardVisible, setIsAddCardVisible] = useState(false);
  const [isSyncVisible, setIsSyncVisible] = useState(false);
  const [isDepositVisible, setIsDepositVisible] = useState(false);
  const [isNewGoalVisible, setIsNewGoalVisible] = useState(false);
  const [selectedGoalForDeposit, setSelectedGoalForDeposit] = useState<SavingsGoal | null>(null);
  const [preselectedCardForOCR, setPreselectedCardForOCR] = useState<CardItem | null>(null);
  const [isOverdraftModalVisible, setIsOverdraftModalVisible] = useState(false);
  const [editingOverdraft, setEditingOverdraft] = useState<OverdraftAccount | null>(null);
  const [isLoanModalVisible, setIsLoanModalVisible] = useState(false);
  const [editingLoan, setEditingLoan] = useState<LoanItem | null>(null);

  const navigateToTab = useCallback((nextTab: 'home' | 'cards' | 'savings' | 'analytics') => {
    const stack = tabHistoryRef.current;
    if (stack[stack.length - 1] === nextTab) return;
    tabHistoryRef.current = [...stack, nextTab];
    setActiveTab(nextTab);
    if (Platform.OS === 'web' && typeof window !== 'undefined' && window.history) {
      window.history.pushState({ capaciousTab: nextTab }, '');
    }
  }, []);

  const anyModalOpen =
    isOCRVisible ||
    isAddTxVisible ||
    isAddCardVisible ||
    isSyncVisible ||
    isDepositVisible ||
    isNewGoalVisible ||
    isOverdraftModalVisible ||
    isLoanModalVisible;

  const prevAnyModalOpenRef = useRef(false);
  useEffect(() => {
    if (anyModalOpen && !prevAnyModalOpenRef.current) {
      if (Platform.OS === 'web' && typeof window !== 'undefined' && window.history) {
        window.history.pushState({ capaciousModal: true }, '');
      }
    }
    prevAnyModalOpenRef.current = anyModalOpen;
  }, [anyModalOpen]);

  const handleGoBack = useCallback((): boolean => {
    // 1. Close topmost open modal first
    if (isOCRVisible) {
      setIsOCRVisible(false);
      setPreselectedCardForOCR(null);
      return true;
    }
    if (isAddTxVisible) {
      setIsAddTxVisible(false);
      setEditingTx(null);
      return true;
    }
    if (isOverdraftModalVisible) {
      setIsOverdraftModalVisible(false);
      setEditingOverdraft(null);
      return true;
    }
    if (isLoanModalVisible) {
      setIsLoanModalVisible(false);
      setEditingLoan(null);
      return true;
    }
    if (isAddCardVisible) {
      setIsAddCardVisible(false);
      return true;
    }
    if (isDepositVisible) {
      setIsDepositVisible(false);
      setSelectedGoalForDeposit(null);
      return true;
    }
    if (isNewGoalVisible) {
      setIsNewGoalVisible(false);
      return true;
    }
    if (isSyncVisible) {
      setIsSyncVisible(false);
      return true;
    }

    // 2. Pop previous tab from navigation tree
    if (tabHistoryRef.current.length > 1) {
      const nextStack = tabHistoryRef.current.slice(0, -1);
      tabHistoryRef.current = nextStack;
      setActiveTab(nextStack[nextStack.length - 1]);
      return true;
    }

    // 3. Already at root ('home'): keep app open instead of abruptly closing
    if (Platform.OS === 'web' && typeof window !== 'undefined' && window.history) {
      window.history.pushState({ capaciousRoot: true }, '');
      return true;
    }
    return false;
  }, [
    isOCRVisible,
    isAddTxVisible,
    isOverdraftModalVisible,
    isLoanModalVisible,
    isAddCardVisible,
    isDepositVisible,
    isNewGoalVisible,
    isSyncVisible,
  ]);

  const handleGoBackRef = useRef(handleGoBack);
  useEffect(() => {
    handleGoBackRef.current = handleGoBack;
  }, [handleGoBack]);

  useEffect(() => {
    if (Platform.OS === 'web' && typeof window !== 'undefined' && window.history) {
      // Seed initial history sentinel so first back swipe stays inside the PWA
      window.history.replaceState({ capaciousRoot: true }, '');
      window.history.pushState({ capaciousRoot: true }, '');

      const onPopState = () => {
        handleGoBackRef.current();
      };
      window.addEventListener('popstate', onPopState);
      return () => window.removeEventListener('popstate', onPopState);
    }

    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      return handleGoBackRef.current();
    });
    return () => subscription.remove();
  }, []);

  const loadFromPostgres = useCallback(async (pairCodeOverride?: string) => {
    try {
      setDbError(null);
      const data = await apiService.sync(pairCodeOverride);
      setProfile(data.profile);
      setCards(data.cards);
      setTransactions(data.transactions);
      setGoals(data.goals);
      setCategoryBudgets(data.categoryBudgets || []);
      setSettlements(data.settlements || []);
      setOverdraftAccounts(data.overdraftAccounts || []);
      setLoans(data.loans || []);
    } catch (err: any) {
      console.error('PostgreSQL sync error:', err);
      setDbError('Veritabanı sunucusuna bağlanılamadı.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    apiService.setOnUnauthorized(() => {
      setAuthUser(null);
      setTransactions([]);
      setCards([]);
      setGoals([]);
      setOverdraftAccounts([]);
      setLoans([]);
    });

    const bootstrapAuth = async () => {
      try {
        if (!apiService.getToken()) {
          setIsAuthChecking(false);
          setIsLoading(false);
          return;
        }
        const me = await apiService.getMe();
        setAuthUser(me.user);
        setProfile(me.profile);
        await loadFromPostgres();
      } catch {
        apiService.setToken(null);
        setAuthUser(null);
        setIsLoading(false);
      } finally {
        setIsAuthChecking(false);
      }
    };

    bootstrapAuth();
  }, [loadFromPostgres]);

  const handleAuthenticated = async (auth: AuthResponse) => {
    setAuthUser(auth.user);
    setProfile(auth.profile);
    setIsLoading(true);
    await loadFromPostgres();
  };

  const handleLogout = async () => {
    await apiService.logout();
    setAuthUser(null);
    setIsSyncVisible(false);
    setTransactions([]);
    setCards([]);
    setGoals([]);
    setOverdraftAccounts([]);
    setLoans([]);
  };

  const handleBatchDeleteTransactions = async (ids: string[]) => {
    await runWithFeedback(
      `${ids.length} işlem siliniyor...`,
      `${ids.length} işlem silindi.`,
      'Seçili işlemler silinemedi.',
      async () => {
        await apiService.batchDeleteTransactions(ids);
        await loadFromPostgres();
      }
    );
  };

  const handleBatchUpdateOwner = async (ids: string[], paidBy: PartnerId | 'joint') => {
    await runWithFeedback(
      `${ids.length} işlem güncelleniyor...`,
      `${ids.length} işlem güncellendi.`,
      'Seçili işlemler güncellenemedi.',
      async () => {
        await apiService.batchUpdateTransactions(ids, { paidBy });
        await loadFromPostgres();
      }
    );
  };

  const handleJoinCouple = async (code: string): Promise<CoupleProfile> => {
    const res = await apiService.joinCouple(code);
    setAuthUser(res.user);
    setProfile(res.profile);
    await loadFromPostgres();
    return res.profile;
  };

  // Period filtering
  const salaryDay = profile.salaryDay || 1;
  const currentPeriod = getPeriodBounds(periodOffset, periodMode, salaryDay);
  const previousPeriod = getPeriodBounds(periodOffset - 1, periodMode, salaryDay);

  const periodTransactions = filterTransactionsByPeriod(
    transactions,
    currentPeriod.startDate,
    currentPeriod.endDate
  );
  const previousPeriodTransactions = filterTransactionsByPeriod(
    transactions,
    previousPeriod.startDate,
    previousPeriod.endDate
  );
  const periodSettlements = settlements.filter(
    (s) => s.settledAt >= currentPeriod.startDate && s.settledAt <= currentPeriod.endDate
  );

  const summary = calculateCoupleSummary(periodTransactions, profile, periodSettlements);
  const categoryAlerts = getCategoryBreakdown(periodTransactions, categoryBudgets);
  const nextMonthForecast = calculateNextMonthForecast(transactions, overdraftAccounts, loans);

  const handleSaveLoan = async (loan: LoanItem, isEditing: boolean) => {
    await runWithFeedback(
      isEditing ? 'Kredi güncelleniyor...' : 'Kredi kaydediliyor...',
      isEditing ? 'Kredi güncellendi.' : 'Kredi eklendi.',
      'Kredi kaydedilemedi.',
      async () => {
        if (isEditing) {
          await apiService.updateLoan(loan);
        } else {
          await apiService.addLoan(loan);
        }
        await loadFromPostgres();
      }
    );
  };

  const handleDeleteLoan = async (id: string) => {
    await runWithFeedback(
      'Kredi siliniyor...',
      'Kredi silindi.',
      'Kredi silinemedi.',
      async () => {
        await apiService.deleteLoan(id);
        await loadFromPostgres();
      }
    );
  };

  const handlePayLoanInstallment = (loan: LoanItem) => {
    const nextNum = loan.paidInstallments + 1;
    confirmAction(
      'Taksit Ödemesi',
      `${loan.bankName} - ${loan.loanName} için ${nextNum}/${loan.totalInstallments}. taksit (${formatCurrency(loan.monthlyPayment)}) ödendi olarak işaretlenip giderlere eklensin mi?`,
      async () => {
        await runWithFeedback(
          'Taksit ödeniyor...',
          `${nextNum}/${loan.totalInstallments}. taksit ödendi.`,
          'Taksit ödemesi kaydedilemedi.',
          async () => {
            await apiService.payLoanInstallment(loan.id);
            await loadFromPostgres();
          }
        );
      },
      'Öde'
    );
  };

  const handleSaveOverdraft = async (account: OverdraftAccount, isEditing: boolean) => {
    await runWithFeedback(
      isEditing ? 'Ek hesap güncelleniyor...' : 'Ek hesap kaydediliyor...',
      isEditing ? 'Ek hesap güncellendi.' : 'Ek hesap eklendi.',
      'Ek hesap kaydedilemedi.',
      async () => {
        if (isEditing) {
          await apiService.updateOverdraftAccount(account);
        } else {
          await apiService.addOverdraftAccount(account);
        }
        await loadFromPostgres();
      }
    );
  };

  const handleDeleteOverdraft = async (id: string) => {
    await runWithFeedback(
      'Ek hesap siliniyor...',
      'Ek hesap silindi.',
      'Ek hesap silinemedi.',
      async () => {
        await apiService.deleteOverdraftAccount(id);
        await loadFromPostgres();
      }
    );
  };

  const handleAddTransaction = async (newTx: Transaction) => {
    await runWithFeedback(
      'İşlem kaydediliyor...',
      'İşlem eklendi.',
      'İşlem veritabanına kaydedilemedi.',
      async () => {
        await apiService.addTransaction(newTx);
        await loadFromPostgres();
      }
    );
  };

  const handleUpdateTransaction = async (updatedTx: Transaction) => {
    await runWithFeedback(
      'İşlem güncelleniyor...',
      'İşlem güncellendi.',
      'İşlem güncellenemedi.',
      async () => {
        await apiService.updateTransaction(updatedTx);
        await loadFromPostgres();
      }
    );
  };

  const handleDeleteTransaction = async (id: string) => {
    await runWithFeedback(
      'İşlem siliniyor...',
      'İşlem silindi.',
      'İşlem silinemedi.',
      async () => {
        await apiService.deleteTransaction(id);
        await loadFromPostgres();
      }
    );
  };

  const handleImportOCRTransactions = async (
    newTxs: Transaction[],
    statementCardSync?: { cardId: string; totalDebt: number }
  ) => {
    showToast('loading', `${newTxs.length} ekstre işlemi aktarılıyor...`);
    try {
      await apiService.addTransactionsBatch(newTxs, statementCardSync);
      await loadFromPostgres();

      // Auto-jump period selector to the imported statement's month so rows are immediately visible
      const dates = newTxs
        .map((t) => t.date)
        .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))
        .sort();
      let periodLabel = '';
      if (dates.length > 0) {
        const latestDate = dates[dates.length - 1];
        const [ty, tm] = latestDate.split('-').map(Number);
        const now = new Date();
        const targetOffset = (ty - now.getFullYear()) * 12 + (tm - (now.getMonth() + 1));
        if (!Number.isNaN(targetOffset)) {
          setPeriodOffset(targetOffset);
        }
        periodLabel = ` (${ty}-${String(tm).padStart(2, '0')} dönemi)`;
      }
      const debtMsg = statementCardSync ? ' · Kart borcu güncellendi' : '';
      showToast('success', `${newTxs.length} işlem aktarıldı${periodLabel}${debtMsg}.`);
    } catch (err: any) {
      showToast('error', err?.message || 'Ekstre işlemleri aktarılamadı.');
      throw err;
    }
  };

  const handleAddCard = async (newCard: CardItem) => {
    await runWithFeedback(
      'Kart kaydediliyor...',
      'Kart eklendi.',
      'Kart veritabanına kaydedilemedi.',
      async () => {
        await apiService.addCard(newCard);
        await loadFromPostgres();
      }
    );
  };

  const handleAddSavingsContribution = async (
    goalId: string,
    amount: number,
    by: 'dudu' | 'bubu' | 'joint',
    note?: string
  ) => {
    await runWithFeedback(
      'Birikim ekleniyor...',
      `${formatCurrency(amount)} birikime eklendi.`,
      'Birikim kaydı işlenemedi.',
      async () => {
        await apiService.contributeGoal(goalId, amount, by, note);
        await loadFromPostgres();
      }
    );
  };

  const handleAddNewGoal = async (newGoal: SavingsGoal) => {
    await runWithFeedback(
      'Hedef oluşturuluyor...',
      'Yeni birikim hedefi eklendi.',
      'Hedef veritabanına kaydedilemedi.',
      async () => {
        await apiService.addGoal(newGoal);
        await loadFromPostgres();
      }
    );
  };

  const handleUpsertCategoryBudget = async (category: ExpenseCategory, limit: number) => {
    await runWithFeedback(
      'Kategori limiti kaydediliyor...',
      'Kategori limiti güncellendi.',
      'Kategori limiti kaydedilemedi.',
      async () => {
        await apiService.upsertCategoryBudget(category, limit);
        await loadFromPostgres();
      }
    );
  };

  const handleSettleDebt = () => {
    if (summary.settlementDifference === 0) return;
    const amount = Math.abs(summary.settlementDifference);
    const fromPartner = summary.settlementDifference > 0 ? 'bubu' : 'dudu';
    const toPartner = summary.settlementDifference > 0 ? 'dudu' : 'bubu';
    const text =
      fromPartner === 'bubu'
        ? `Sultan'ın Berkay'a olan ${amount.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺ borcu ödeşildi olarak kaydedilsin mi?`
        : `Berkay'ın Sultan'a olan ${amount.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺ borcu ödeşildi olarak kaydedilsin mi?`;

    confirmAction(
      'Hesaplaşmayı Kaydet',
      text,
      async () => {
        await runWithFeedback(
          'Hesaplaşma kaydediliyor...',
          'Hesaplaşma kaydedildi.',
          'Hesaplaşma kaydedilemedi.',
          async () => {
            await apiService.addSettlement(amount, fromPartner, toPartner, `${currentPeriod.label} hesaplaşması`);
            await loadFromPostgres();
          }
        );
      },
      'Ödeşildi'
    );
  };

  const handleUpdateProfile = async (updated: CoupleProfile) => {
    await runWithFeedback(
      'Ayarlar güncelleniyor...',
      'Profil ayarları kaydedildi.',
      'Profil ayarları güncellenemedi.',
      async () => {
        const res = await apiService.updateProfile(updated);
        setProfile(res.profile);
      }
    );
  };

  const handleResetData = () => {
    confirmAction(
      'Verileri Temizle',
      'Veritabanındaki tüm işlemler, kartlar, ek hesaplar, krediler ve birikim hedefleri silinecek. Onaylıyor musunuz?',
      async () => {
        setIsSyncVisible(false);
        await runWithFeedback(
          'Veriler sıfırlanıyor...',
          'Tüm veriler temizlendi.',
          'Veritabanı sıfırlanamadı.',
          async () => {
            await apiService.resetCoupleData();
            await loadFromPostgres();
          }
        );
      },
      'Temizle'
    );
  };

  if (isAuthChecking) {
    return (
      <SafeAreaView style={styles.loadingScreen}>
        <ActivityIndicator size="large" color={Colors.textPrimary} />
        <Text style={styles.loadingText}>Oturum kontrol ediliyor...</Text>
      </SafeAreaView>
    );
  }

  if (!authUser) {
    return <AuthScreen onAuthenticated={handleAuthenticated} />;
  }

  if (isLoading) {
    return (
      <SafeAreaView style={styles.loadingScreen}>
        <ActivityIndicator size="large" color={Colors.textPrimary} />
        <Text style={styles.loadingText}>PostgreSQL veritabanına bağlanılıyor...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor={Colors.card} />
      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />

      <CoupleHeader
        profile={profile}
        onOpenSync={() => setIsSyncVisible(true)}
        onOpenOCR={() => {
          setPreselectedCardForOCR(null);
          setIsOCRVisible(true);
        }}
      />

      {dbError && (
        <TouchableOpacity style={styles.errorBanner} onPress={() => loadFromPostgres()}>
          <Ionicons name="alert-circle-outline" size={15} color={Colors.expense} />
          <Text style={styles.errorBannerText}>{dbError} Yeniden denemek için dokunun.</Text>
        </TouchableOpacity>
      )}

      <Animated.View
        style={[
          styles.contentContainer,
          {
            opacity: screenOpacity,
            transform: [{ translateX: screenTranslateX }],
          },
        ]}
      >
        {activeTab === 'home' && (
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
            <SummaryCard
              summary={summary}
              profile={profile}
              periodLabel={currentPeriod.label}
              periodMode={periodMode}
              categoryAlerts={categoryAlerts}
              onPrevPeriod={() => setPeriodOffset((o) => o - 1)}
              onNextPeriod={() => setPeriodOffset((o) => o + 1)}
              onTogglePeriodMode={() =>
                setPeriodMode((m) => (m === 'calendar' ? 'salary' : 'calendar'))
              }
              onSettleDebt={handleSettleDebt}
              onOpenAnalytics={() => navigateToTab('analytics')}
              onOpenSavings={() => navigateToTab('savings')}
            />

            <View style={styles.quickActionsRow}>
              <TouchableOpacity
                style={styles.quickActionBtn}
                onPress={() => {
                  setEditingTx(null);
                  setIsAddTxVisible(true);
                }}
                activeOpacity={0.75}
              >
                <View style={styles.quickIconBox}>
                  <Ionicons name="add-outline" size={18} color={Colors.textPrimary} />
                </View>
                <Text style={styles.quickActionText}>İşlem Ekle</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.quickActionBtn}
                onPress={() => {
                  setPreselectedCardForOCR(null);
                  setIsOCRVisible(true);
                }}
                activeOpacity={0.75}
              >
                <View style={styles.quickIconBox}>
                  <Ionicons name="scan-outline" size={16} color={Colors.textPrimary} />
                </View>
                <Text style={styles.quickActionText}>Ekstre Tara</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.quickActionBtn}
                onPress={() => {
                  if (goals.length === 0) {
                    setIsNewGoalVisible(true);
                  } else {
                    setSelectedGoalForDeposit(null);
                    setIsDepositVisible(true);
                  }
                }}
                activeOpacity={0.75}
              >
                <View style={styles.quickIconBox}>
                  <Ionicons name="sparkles-outline" size={16} color={Colors.textPrimary} />
                </View>
                <Text style={styles.quickActionText}>Biriktir</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.quickActionBtn}
                onPress={() => setIsAddCardVisible(true)}
                activeOpacity={0.75}
              >
                <View style={styles.quickIconBox}>
                  <Ionicons name="card-outline" size={16} color={Colors.textPrimary} />
                </View>
                <Text style={styles.quickActionText}>Kart Ekle</Text>
              </TouchableOpacity>
            </View>

            <CardCarousel
              cards={cards}
              onAddCard={() => setIsAddCardVisible(true)}
              onScanStatementForCard={(card) => {
                setPreselectedCardForOCR(card);
                setIsOCRVisible(true);
              }}
            />

            {/* Next Month Average Expense Forecast Preview */}
            <TouchableOpacity
              style={styles.forecastBanner}
              activeOpacity={0.8}
              onPress={() => navigateToTab('analytics')}
            >
              <View style={styles.forecastBannerIcon}>
                <Ionicons name="trending-up-outline" size={18} color={Colors.textPrimary} />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={styles.forecastBannerLabel} numberOfLines={1}>
                  {nextMonthForecast.nextMonthLabel} Tahmini Gider
                </Text>
                <Text style={styles.forecastBannerSub} numberOfLines={1}>
                  Sabit + taksit + kredi + KMH faizi
                </Text>
              </View>
              <Text style={styles.forecastBannerValue}>
                {formatCurrency(nextMonthForecast.projectedTotal)}
              </Text>
            </TouchableOpacity>

            <OverdraftSection
              accounts={overdraftAccounts}
              onAddAccount={() => {
                setEditingOverdraft(null);
                setIsOverdraftModalVisible(true);
              }}
              onSelectAccount={(acc) => {
                setEditingOverdraft(acc);
                setIsOverdraftModalVisible(true);
              }}
            />

            <LoanSection
              loans={loans}
              onAddLoan={() => {
                setEditingLoan(null);
                setIsLoanModalVisible(true);
              }}
              onSelectLoan={(loan) => {
                setEditingLoan(loan);
                setIsLoanModalVisible(true);
              }}
              onPayInstallment={handlePayLoanInstallment}
            />

            <SavingsGoalList
              goals={goals}
              onAddContribution={(goal) => {
                setSelectedGoalForDeposit(goal);
                setIsDepositVisible(true);
              }}
              onAddNewGoal={() => setIsNewGoalVisible(true)}
            />

            <TransactionList
              transactions={periodTransactions}
              cards={cards}
              onAddTransaction={() => {
                setEditingTx(null);
                setIsAddTxVisible(true);
              }}
              onSelectTransaction={(tx) => {
                setEditingTx(tx);
                setIsAddTxVisible(true);
              }}
              onBatchDeleteTransactions={handleBatchDeleteTransactions}
              onBatchUpdateOwner={handleBatchUpdateOwner}
            />
          </ScrollView>
        )}

        {activeTab === 'cards' && (
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
            <CardCarousel
              cards={cards}
              onAddCard={() => setIsAddCardVisible(true)}
              onScanStatementForCard={(card) => {
                setPreselectedCardForOCR(card);
                setIsOCRVisible(true);
              }}
            />

            <OverdraftSection
              accounts={overdraftAccounts}
              onAddAccount={() => {
                setEditingOverdraft(null);
                setIsOverdraftModalVisible(true);
              }}
              onSelectAccount={(acc) => {
                setEditingOverdraft(acc);
                setIsOverdraftModalVisible(true);
              }}
            />

            <LoanSection
              loans={loans}
              onAddLoan={() => {
                setEditingLoan(null);
                setIsLoanModalVisible(true);
              }}
              onSelectLoan={(loan) => {
                setEditingLoan(loan);
                setIsLoanModalVisible(true);
              }}
              onPayInstallment={handlePayLoanInstallment}
            />

            <View style={{ marginTop: 6 }}>
              <TransactionList
                transactions={periodTransactions.filter((t) => !!t.cardId)}
                cards={cards}
                onAddTransaction={() => {
                  setEditingTx(null);
                  setIsAddTxVisible(true);
                }}
                onSelectTransaction={(tx) => {
                  setEditingTx(tx);
                  setIsAddTxVisible(true);
                }}
                onBatchDeleteTransactions={handleBatchDeleteTransactions}
                onBatchUpdateOwner={handleBatchUpdateOwner}
              />
            </View>
          </ScrollView>
        )}

        {activeTab === 'savings' && (
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
            <SavingsGoalList
              goals={goals}
              onAddContribution={(goal) => {
                setSelectedGoalForDeposit(goal);
                setIsDepositVisible(true);
              }}
              onAddNewGoal={() => setIsNewGoalVisible(true)}
            />

            <View style={{ marginTop: 6 }}>
              <TransactionList
                transactions={periodTransactions.filter((t) => t.type === 'savings')}
                cards={cards}
                onAddTransaction={() => {
                  setEditingTx(null);
                  setIsAddTxVisible(true);
                }}
                onSelectTransaction={(tx) => {
                  setEditingTx(tx);
                  setIsAddTxVisible(true);
                }}
                onBatchDeleteTransactions={handleBatchDeleteTransactions}
                onBatchUpdateOwner={handleBatchUpdateOwner}
              />
            </View>
          </ScrollView>
        )}

        {activeTab === 'analytics' && (
          <AnalyticsCharts
            summary={summary}
            periodTransactions={periodTransactions}
            previousPeriodTransactions={previousPeriodTransactions}
            allTransactions={transactions}
            cards={cards}
            overdraftAccounts={overdraftAccounts}
            loans={loans}
            categoryBudgets={categoryBudgets}
            settlements={settlements}
            onUpsertCategoryBudget={handleUpsertCategoryBudget}
            onClose={() => handleGoBack()}
          />
        )}
      </Animated.View>

      <View
        style={styles.bottomTabBar}
        onLayout={(e) => setTabBarWidth(e.nativeEvent.layout.width)}
      >
        {tabBarWidth > 0 && (
          <Animated.View
            style={[
              styles.activeTabIndicator,
              {
                width: (tabBarWidth - 24) / 4,
                transform: [
                  {
                    translateX: tabIndicatorAnim.interpolate({
                      inputRange: [0, 1, 2, 3],
                      outputRange: [
                        0,
                        (tabBarWidth - 24) / 4,
                        ((tabBarWidth - 24) / 4) * 2,
                        ((tabBarWidth - 24) / 4) * 3,
                      ],
                    }),
                  },
                ],
              },
            ]}
          />
        )}
        {[
          { key: 'home', label: 'Özet', icon: 'grid-outline', activeIcon: 'grid' },
          { key: 'cards', label: 'Kartlar', icon: 'card-outline', activeIcon: 'card' },
          { key: 'savings', label: 'Birikim', icon: 'sparkles-outline', activeIcon: 'sparkles' },
          { key: 'analytics', label: 'Analiz', icon: 'stats-chart-outline', activeIcon: 'stats-chart' },
        ].map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <TouchableOpacity
              key={tab.key}
              style={styles.tabItem}
              onPress={() => navigateToTab(tab.key as any)}
              activeOpacity={0.7}
            >
              <Ionicons
                name={(isActive ? tab.activeIcon : tab.icon) as any}
                size={20}
                color={isActive ? Colors.textPrimary : Colors.textMuted}
              />
              <Text style={[styles.tabLabel, isActive && styles.tabLabelActive]}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
        <Text style={styles.versionText} numberOfLines={1}>
          v1.3.2
        </Text>
      </View>

      <OCRScannerModal
        visible={isOCRVisible}
        cards={cards}
        preselectedCard={preselectedCardForOCR}
        currentUserPartnerId={authUser.partnerId}
        onClose={() => setIsOCRVisible(false)}
        onImportTransactions={handleImportOCRTransactions}
      />

      <AddTransactionModal
        visible={isAddTxVisible}
        cards={cards}
        editingTransaction={editingTx}
        onClose={() => {
          setIsAddTxVisible(false);
          setEditingTx(null);
        }}
        onAddTransaction={handleAddTransaction}
        onUpdateTransaction={handleUpdateTransaction}
        onDeleteTransaction={handleDeleteTransaction}
      />

      <AddCardModal
        visible={isAddCardVisible}
        onClose={() => setIsAddCardVisible(false)}
        onAddCard={handleAddCard}
      />

      <CoupleSyncModal
        visible={isSyncVisible}
        profile={profile}
        userEmail={authUser.email}
        userName={authUser.displayName}
        onClose={() => setIsSyncVisible(false)}
        onUpdateProfile={handleUpdateProfile}
        onSwitchPairCode={handleJoinCouple}
        onResetData={handleResetData}
        onLogout={handleLogout}
      />

      <AddSavingsModal
        visible={isDepositVisible}
        goals={goals}
        selectedGoal={selectedGoalForDeposit}
        onClose={() => setIsDepositVisible(false)}
        onAddContribution={handleAddSavingsContribution}
      />

      <AddNewGoalModal
        visible={isNewGoalVisible}
        onClose={() => setIsNewGoalVisible(false)}
        onAddGoal={handleAddNewGoal}
      />

      <AddOverdraftModal
        visible={isOverdraftModalVisible}
        editingAccount={editingOverdraft}
        onClose={() => {
          setIsOverdraftModalVisible(false);
          setEditingOverdraft(null);
        }}
        onSaveAccount={handleSaveOverdraft}
        onDeleteAccount={handleDeleteOverdraft}
      />

      <AddLoanModal
        visible={isLoanModalVisible}
        editingLoan={editingLoan}
        onClose={() => {
          setIsLoanModalVisible(false);
          setEditingLoan(null);
        }}
        onSaveLoan={handleSaveLoan}
        onDeleteLoan={handleDeleteLoan}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  loadingScreen: {
    flex: 1,
    backgroundColor: Colors.background,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  safeArea: {
    flex: 1,
    width: '100%',
    backgroundColor: Colors.card,
    overflow: 'hidden',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FEF2F2',
    paddingVertical: 8,
    paddingHorizontal: 14,
    gap: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#FECACA',
  },
  errorBannerText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: Colors.expense,
  },
  contentContainer: {
    flex: 1,
    width: '100%',
    backgroundColor: Colors.background,
    overflow: 'hidden',
  },
  scroll: {
    paddingBottom: 90,
    width: '100%',
  },
  quickActionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    marginTop: 14,
    gap: 8,
  },
  quickActionBtn: {
    flex: 1,
    backgroundColor: Colors.card,
    borderRadius: 14,
    paddingVertical: 11,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  quickIconBox: {
    width: 32,
    height: 32,
    borderRadius: 9,
    backgroundColor: Colors.cardSubtle,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 5,
  },
  quickActionText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  bottomTabBar: {
    flexDirection: 'row',
    backgroundColor: Colors.card,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: 10,
    paddingBottom: 18,
    paddingHorizontal: 12,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  tabLabel: {
    fontSize: 10.5,
    fontWeight: '500',
    color: Colors.textMuted,
  },
  tabLabelActive: {
    color: Colors.textPrimary,
    fontWeight: '700',
  },
  activeTabIndicator: {
    position: 'absolute',
    top: 0,
    left: 12,
    height: 2.5,
    backgroundColor: Colors.textPrimary,
    borderBottomLeftRadius: 2,
    borderBottomRightRadius: 2,
  },
  versionText: {
    position: 'absolute',
    bottom: 3,
    left: 0,
    right: 0,
    textAlign: 'center',
    fontSize: 9.5,
    fontWeight: '500',
    color: Colors.textMuted,
    letterSpacing: 0.3,
  },
  forecastBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderRadius: 14,
    padding: 13,
    marginHorizontal: 16,
    marginTop: 18,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 10,
  },
  forecastBannerIcon: {
    width: 34,
    height: 34,
    borderRadius: 9,
    backgroundColor: Colors.cardSubtle,
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
  },
  forecastBannerLabel: {
    fontSize: 12.5,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  forecastBannerSub: {
    fontSize: 10.5,
    color: Colors.textMuted,
    marginTop: 1,
  },
  forecastBannerValue: {
    fontSize: 13.5,
    fontWeight: '800',
    color: Colors.textPrimary,
    flexShrink: 0,
  },
});
