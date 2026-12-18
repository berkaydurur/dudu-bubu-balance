import React, { useState, useEffect, useCallback } from 'react';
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
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from './src/constants/theme';
import {
  CardItem,
  CategoryBudget,
  CoupleProfile,
  ExpenseCategory,
  PeriodMode,
  SavingsGoal,
  SettlementRecord,
  Transaction,
} from './src/types';
import { apiService } from './src/services/apiService';
import {
  calculateCoupleSummary,
  filterTransactionsByPeriod,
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
  const [profile, setProfile] = useState<CoupleProfile>(fallbackProfile);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [cards, setCards] = useState<CardItem[]>([]);
  const [goals, setGoals] = useState<SavingsGoal[]>([]);
  const [categoryBudgets, setCategoryBudgets] = useState<CategoryBudget[]>([]);
  const [settlements, setSettlements] = useState<SettlementRecord[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [dbError, setDbError] = useState<string | null>(null);

  // Period filtering state
  const [periodOffset, setPeriodOffset] = useState<number>(0);
  const [periodMode, setPeriodMode] = useState<PeriodMode>('calendar');

  const [activeTab, setActiveTab] = useState<'home' | 'cards' | 'savings' | 'analytics'>('home');

  const [isOCRVisible, setIsOCRVisible] = useState(false);
  const [isAddTxVisible, setIsAddTxVisible] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [isAddCardVisible, setIsAddCardVisible] = useState(false);
  const [isSyncVisible, setIsSyncVisible] = useState(false);
  const [isDepositVisible, setIsDepositVisible] = useState(false);
  const [isNewGoalVisible, setIsNewGoalVisible] = useState(false);
  const [selectedGoalForDeposit, setSelectedGoalForDeposit] = useState<SavingsGoal | null>(null);
  const [preselectedCardForOCR, setPreselectedCardForOCR] = useState<CardItem | null>(null);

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
    } catch (err: any) {
      console.error('PostgreSQL sync error:', err);
      setDbError('Veritabanı sunucusuna bağlanılamadı (localhost:3001).');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFromPostgres();
  }, [loadFromPostgres]);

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
    try {
      await apiService.addTransactionsBatch(newTxs);
      await loadFromPostgres();
    } catch (err) {
      console.error('Batch import error:', err);
      Alert.alert('Hata', 'Ekstre işlemleri veritabanına aktarılamadı.');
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

      <View style={styles.contentContainer}>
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
              onOpenAnalytics={() => setActiveTab('analytics')}
              onOpenSavings={() => setActiveTab('savings')}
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
            categoryBudgets={categoryBudgets}
            settlements={settlements}
            onUpsertCategoryBudget={handleUpsertCategoryBudget}
            onClose={() => setActiveTab('home')}
          />
        )}
      </View>

      <View style={styles.bottomTabBar}>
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
              onPress={() => setActiveTab(tab.key as any)}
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
      </View>

      <OCRScannerModal
        visible={isOCRVisible}
        cards={cards}
        preselectedCard={preselectedCardForOCR}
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
        onClose={() => setIsSyncVisible(false)}
        onUpdateProfile={handleUpdateProfile}
        onSwitchPairCode={(code) => loadFromPostgres(code)}
        onResetData={handleResetData}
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
});
