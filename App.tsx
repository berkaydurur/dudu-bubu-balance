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
    try {
      await apiService.batchDeleteTransactions(ids);
      await loadFromPostgres();
    } catch (err: any) {
      Alert.alert('Hata', err?.message || 'Seçili işlemler silinemedi.');
    }
  };

  const handleBatchUpdateOwner = async (ids: string[], paidBy: PartnerId | 'joint') => {
    try {
      await apiService.batchUpdateTransactions(ids, { paidBy });
      await loadFromPostgres();
    } catch (err: any) {
      Alert.alert('Hata', err?.message || 'Seçili işlemler güncellenemedi.');
    }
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
    try {
      if (isEditing) {
        await apiService.updateLoan(loan);
      } else {
        await apiService.addLoan(loan);
      }
      await loadFromPostgres();
    } catch (err) {
      console.error('Save loan error:', err);
      Alert.alert('Hata', 'Kredi kaydedilemedi.');
    }
  };

  const handleDeleteLoan = async (id: string) => {
    try {
      await apiService.deleteLoan(id);
      await loadFromPostgres();
    } catch (err) {
      console.error('Delete loan error:', err);
      Alert.alert('Hata', 'Kredi silinemedi.');
    }
  };

  const handlePayLoanInstallment = (loan: LoanItem) => {
    const nextNum = loan.paidInstallments + 1;
    Alert.alert(
      'Taksit Ödemesi',
      `${loan.bankName} - ${loan.loanName} için ${nextNum}/${loan.totalInstallments}. taksit (${formatCurrency(loan.monthlyPayment)}) ödendi olarak işaretlenip giderlere eklensin mi?`,
      [
        { text: 'İptal', style: 'cancel' },
        {
          text: 'Öde',
          onPress: async () => {
            try {
              await apiService.payLoanInstallment(loan.id);
              await loadFromPostgres();
            } catch {
              Alert.alert('Hata', 'Taksit ödemesi kaydedilemedi.');
            }
          },
        },
      ]
    );
  };

  const handleSaveOverdraft = async (account: OverdraftAccount, isEditing: boolean) => {
    try {
      if (isEditing) {
        await apiService.updateOverdraftAccount(account);
      } else {
        await apiService.addOverdraftAccount(account);
      }
      await loadFromPostgres();
    } catch (err) {
      console.error('Save overdraft error:', err);
      Alert.alert('Hata', 'Ek hesap kaydedilemedi.');
    }
  };

  const handleDeleteOverdraft = async (id: string) => {
    try {
      await apiService.deleteOverdraftAccount(id);
      await loadFromPostgres();
    } catch (err) {
      console.error('Delete overdraft error:', err);
      Alert.alert('Hata', 'Ek hesap silinemedi.');
    }
  };

  const handleAddTransaction = async (newTx: Transaction) => {
    try {
      await apiService.addTransaction(newTx);
      await loadFromPostgres();
    } catch (err) {
      console.error('Add transaction error:', err);
      Alert.alert('Hata', 'İşlem veritabanına kaydedilemedi.');
    }
  };

  const handleUpdateTransaction = async (updatedTx: Transaction) => {
    try {
      await apiService.updateTransaction(updatedTx);
      await loadFromPostgres();
    } catch (err) {
      console.error('Update transaction error:', err);
      Alert.alert('Hata', 'İşlem güncellenemedi.');
    }
  };

  const handleDeleteTransaction = async (id: string) => {
    try {
      await apiService.deleteTransaction(id);
      await loadFromPostgres();
    } catch (err) {
      console.error('Delete transaction error:', err);
      Alert.alert('Hata', 'İşlem silinemedi.');
    }
  };

  const handleImportOCRTransactions = async (newTxs: Transaction[]) => {
    await apiService.addTransactionsBatch(newTxs);
    await loadFromPostgres();

    // Auto-jump period selector to the imported statement's month so rows are immediately visible
    const dates = newTxs
      .map((t) => t.date)
      .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))
      .sort();
    if (dates.length > 0) {
      const latestDate = dates[dates.length - 1];
      const [ty, tm] = latestDate.split('-').map(Number);
      const now = new Date();
      const targetOffset = (ty - now.getFullYear()) * 12 + (tm - (now.getMonth() + 1));
      if (!Number.isNaN(targetOffset)) {
        setPeriodOffset(targetOffset);
      }
      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        window.alert(`${newTxs.length} işlem bütçeye aktarıldı (${ty}-${String(tm).padStart(2, '0')} dönemi açıldı).`);
      } else {
        Alert.alert(
          'Aktarım Tamamlandı',
          `${newTxs.length} işlem bütçeye aktarıldı (${ty}-${String(tm).padStart(2, '0')} dönemi açıldı).`
        );
      }
    }
  };

  const handleAddCard = async (newCard: CardItem) => {
    setCards((prev) => [...prev, newCard]);
    try {
      await apiService.addCard(newCard);
    } catch (err) {
      console.error('Add card error:', err);
      Alert.alert('Hata', 'Kart veritabanına kaydedilemedi.');
      loadFromPostgres();
    }
  };

  const handleAddSavingsContribution = async (
    goalId: string,
    amount: number,
    by: 'dudu' | 'bubu' | 'joint',
    note?: string
  ) => {
    try {
      await apiService.contributeGoal(goalId, amount, by, note);
      await loadFromPostgres();
    } catch (err) {
      console.error('Contribute goal error:', err);
      Alert.alert('Hata', 'Birikim kaydı veritabanına işlenemedi.');
    }
  };

  const handleAddNewGoal = async (newGoal: SavingsGoal) => {
    setGoals((prev) => [...prev, newGoal]);
    try {
      await apiService.addGoal(newGoal);
    } catch (err) {
      console.error('Add goal error:', err);
      Alert.alert('Hata', 'Hedef veritabanına kaydedilemedi.');
      loadFromPostgres();
    }
  };

  const handleUpsertCategoryBudget = async (category: ExpenseCategory, limit: number) => {
    try {
      await apiService.upsertCategoryBudget(category, limit);
      await loadFromPostgres();
    } catch (err) {
      Alert.alert('Hata', 'Kategori limiti kaydedilemedi.');
    }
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

    Alert.alert('Hesaplaşmayı Kaydet', text, [
      { text: 'İptal', style: 'cancel' },
      {
        text: 'Ödeşildi',
        onPress: async () => {
          try {
            await apiService.addSettlement(amount, fromPartner, toPartner, `${currentPeriod.label} hesaplaşması`);
            await loadFromPostgres();
          } catch {
            Alert.alert('Hata', 'Hesaplaşma kaydedilemedi.');
          }
        },
      },
    ]);
  };

  const handleUpdateProfile = async (updated: CoupleProfile) => {
    setProfile(updated);
    try {
      const res = await apiService.updateProfile(updated);
      setProfile(res.profile);
    } catch (err) {
      console.error('Update profile error:', err);
      Alert.alert('Hata', 'Profil ayarları güncellenemedi.');
    }
  };

  const handleResetData = () => {
    Alert.alert(
      'Verileri Temizle',
      'Veritabanındaki tüm işlemler, kartlar ve birikim hedefleri silinecek. Onaylıyor musunuz?',
      [
        { text: 'İptal', style: 'cancel' },
        {
          text: 'Temizle',
          style: 'destructive',
          onPress: async () => {
            try {
              await apiService.resetCoupleData();
              await loadFromPostgres();
              setIsSyncVisible(false);
            } catch (err) {
              Alert.alert('Hata', 'Veritabanı sıfırlanamadı.');
            }
          },
        },
      ]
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
          v1.2.4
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
