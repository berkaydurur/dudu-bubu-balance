import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Shadows } from '../constants/theme';
import {
  CardItem,
  CategoryBudget,
  CoupleSummary,
  ExpenseCategory,
  LoanItem,
  OverdraftAccount,
  SettlementRecord,
  Transaction,
} from '../types';
import {
  calculateNextMonthForecast,
  CATEGORY_META,
  formatCurrency,
  getCategoryBreakdown,
  getFutureInstallmentsSummary,
  getMonthlyTrend,
  getMonthOverMonthChange,
} from '../services/budgetService';
import { DuduIcon, BubuIcon } from './CustomIcons';

interface Props {
  summary: CoupleSummary;
  periodTransactions: Transaction[];
  previousPeriodTransactions: Transaction[];
  allTransactions: Transaction[];
  cards: CardItem[];
  overdraftAccounts?: OverdraftAccount[];
  loans?: LoanItem[];
  categoryBudgets: CategoryBudget[];
  settlements: SettlementRecord[];
  onUpsertCategoryBudget: (category: ExpenseCategory, limit: number) => void;
  onClose: () => void;
}

export const AnalyticsCharts: React.FC<Props> = ({
  summary,
  periodTransactions,
  previousPeriodTransactions,
  allTransactions,
  cards,
  overdraftAccounts = [],
  loans = [],
  categoryBudgets,
  settlements,
  onUpsertCategoryBudget,
  onClose,
}) => {
  const [editingCat, setEditingCat] = useState<ExpenseCategory | null>(null);
  const [limitInput, setLimitInput] = useState('');

  const categories = getCategoryBreakdown(periodTransactions, categoryBudgets);
  const maxCashflow = Math.max(summary.totalIncome, summary.totalExpense, summary.totalSavings, 1);

  const totalPartner = summary.duduSpent + summary.bubuSpent || 1;
  const duduPercent = Math.round((summary.duduSpent / totalPartner) * 100);
  const bubuPercent = 100 - duduPercent;

  const interestTransactions = periodTransactions.filter(
    (tx) => tx.type === 'interest_fee' || tx.isInterestOrFee
  );

  const futureInstallments = getFutureInstallmentsSummary(allTransactions);
  const monthlyTrend = getMonthlyTrend(allTransactions, 6);
  const maxTrendVal = Math.max(...monthlyTrend.map((m) => Math.max(m.expense, m.income)), 1);
  const mom = getMonthOverMonthChange(periodTransactions, previousPeriodTransactions);
  const forecast = calculateNextMonthForecast(allTransactions, overdraftAccounts, loans);

  const handleSaveCategoryLimit = () => {
    if (!editingCat) return;
    const num = parseFloat(limitInput.replace(/,/g, '.'));
    if (isNaN(num) || num < 0) {
      Alert.alert('Hata', 'Geçerli bir limit tutarı girin.');
      return;
    }
    onUpsertCategoryBudget(editingCat, num);
    setEditingCat(null);
    setLimitInput('');
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Finansal Analiz & Raporlar</Text>
          <Text style={styles.subTitle}>Berkay & Sultan Gider Takip Analitiği</Text>
        </View>
        <TouchableOpacity style={styles.closeBtn} onPress={onClose} activeOpacity={0.7}>
          <Ionicons name="close" size={18} color={Colors.textPrimary} />
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {/* 0. Next Month Projected Average Expense */}
        <View style={[styles.sectionCard, Shadows.soft]}>
          <View style={styles.sectionHeaderRow}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.sectionTitle}>Gelecek Ay Ortalama Gider Tahmini</Text>
              <Text style={styles.sectionSubtitle}>
                {forecast.nextMonthLabel} • {forecast.activeMonthsCount > 0 ? `Son ${forecast.activeMonthsCount} ay verisi + sabit + taksit` : 'Sabit + taksit + KMH'}
              </Text>
            </View>
          </View>

          <Text style={styles.forecastHero}>{formatCurrency(forecast.projectedTotal)}</Text>

          <View style={styles.forecastBreakdown}>
            <View style={styles.futureRow}>
              <Text style={styles.forecastRowLabel}>Sabit / Tekrarlayan Giderler</Text>
              <Text style={styles.forecastRowVal}>{formatCurrency(forecast.recurringEstimate)}</Text>
            </View>
            <View style={styles.futureRow}>
              <Text style={styles.forecastRowLabel}>Gelecek Ay Kart Taksitleri</Text>
              <Text style={styles.forecastRowVal}>{formatCurrency(forecast.nextMonthInstallments)}</Text>
            </View>
            <View style={styles.futureRow}>
              <Text style={styles.forecastRowLabel}>Aktif Kredi Taksitleri</Text>
              <Text style={styles.forecastRowVal}>{formatCurrency(forecast.nextMonthLoans)}</Text>
            </View>
            <View style={styles.futureRow}>
              <Text style={styles.forecastRowLabel}>Değişken Harcama Ortalaması</Text>
              <Text style={styles.forecastRowVal}>{formatCurrency(forecast.variableAverage)}</Text>
            </View>
            <View style={[styles.futureRow, { borderBottomWidth: 0 }]}>
              <Text style={styles.forecastRowLabel}>Ek Hesap (KMH) Tahmini Faizi</Text>
              <Text style={[styles.forecastRowVal, forecast.overdraftInterestEstimate > 0 && { color: Colors.interest }]}>
                {formatCurrency(forecast.overdraftInterestEstimate)}
              </Text>
            </View>
          </View>
        </View>

        {/* 1. Cashflow & Month-over-Month Change */}
        <View style={[styles.sectionCard, Shadows.soft]}>
          <View style={styles.sectionHeaderRow}>
            <View>
              <Text style={styles.sectionTitle}>Dönem Nakit Akışı</Text>
              <Text style={styles.sectionSubtitle}>Gelir, gider ve birikim hacmi</Text>
            </View>
            {mom.percentChange !== null && (
              <View
                style={[
                  styles.momBadge,
                  { backgroundColor: mom.percentChange > 0 ? '#FEF2F2' : '#ECFDF5' },
                ]}
              >
                <Ionicons
                  name={mom.percentChange > 0 ? 'trending-up' : 'trending-down'}
                  size={13}
                  color={mom.percentChange > 0 ? Colors.expense : Colors.income}
                />
                <Text
                  style={[
                    styles.momText,
                    { color: mom.percentChange > 0 ? Colors.expense : Colors.income },
                  ]}
                >
                  Önceki aya göre {mom.percentChange > 0 ? '+' : ''}%{mom.percentChange}
                </Text>
              </View>
            )}
          </View>

          <View style={styles.cashflowContainer}>
            <View style={styles.flowRow}>
              <View style={styles.flowLabelCol}>
                <Ionicons name="arrow-down-outline" size={14} color={Colors.income} />
                <Text style={styles.flowLabelText}>Gelir</Text>
              </View>
              <View style={styles.flowBarTrack}>
                <View
                  style={[
                    styles.flowBarFill,
                    {
                      width: `${(summary.totalIncome / maxCashflow) * 100}%`,
                      backgroundColor: Colors.income,
                    },
                  ]}
                />
              </View>
              <Text style={[styles.flowAmount, { color: Colors.income }]}>
                {formatCurrency(summary.totalIncome)}
              </Text>
            </View>

            <View style={styles.flowRow}>
              <View style={styles.flowLabelCol}>
                <Ionicons name="arrow-up-outline" size={14} color={Colors.expense} />
                <Text style={styles.flowLabelText}>Gider</Text>
              </View>
              <View style={styles.flowBarTrack}>
                <View
                  style={[
                    styles.flowBarFill,
                    {
                      width: `${(summary.totalExpense / maxCashflow) * 100}%`,
                      backgroundColor: Colors.expense,
                    },
                  ]}
                />
              </View>
              <Text style={[styles.flowAmount, { color: Colors.expense }]}>
                {formatCurrency(summary.totalExpense)}
              </Text>
            </View>

            <View style={styles.flowRow}>
              <View style={styles.flowLabelCol}>
                <Ionicons name="sparkles-outline" size={14} color={Colors.couple.gold} />
                <Text style={styles.flowLabelText}>Birikim</Text>
              </View>
              <View style={styles.flowBarTrack}>
                <View
                  style={[
                    styles.flowBarFill,
                    {
                      width: `${(summary.totalSavings / maxCashflow) * 100}%`,
                      backgroundColor: Colors.couple.gold,
                    },
                  ]}
                />
              </View>
              <Text style={[styles.flowAmount, { color: Colors.couple.gold }]}>
                {formatCurrency(summary.totalSavings)}
              </Text>
            </View>
          </View>
        </View>

        {/* 2. 6-Month Expense Trend Chart */}
        <View style={[styles.sectionCard, Shadows.soft]}>
          <Text style={styles.sectionTitle}>Son 6 Ay Gider Trendi</Text>
          <Text style={styles.sectionSubtitle}>Aylık harcama gelişimi</Text>

          <View style={styles.trendChartRow}>
            {monthlyTrend.map((pt) => {
              const barH = Math.max(4, Math.round((pt.expense / maxTrendVal) * 76));
              return (
                <View key={pt.monthKey} style={styles.trendCol}>
                  <Text style={styles.trendAmt}>
                    {pt.expense > 0 ? `${Math.round(pt.expense / 1000)}k` : '0'}
                  </Text>
                  <View style={styles.trendBarTrack}>
                    <View
                      style={[
                        styles.trendBarFill,
                        { height: barH, backgroundColor: Colors.dudu.primary },
                      ]}
                    />
                  </View>
                  <Text style={styles.trendLabel}>{pt.label}</Text>
                </View>
              );
            })}
          </View>
        </View>

        {/* 3. Future Installments Load */}
        <View style={[styles.sectionCard, Shadows.soft]}>
          <Text style={styles.sectionTitle}>Gelecek Aylar Taksit Yükü</Text>
          <Text style={styles.sectionSubtitle}>Taksitli harcamalardan gelecek dönemlere yansıyan tutarlar</Text>

          {futureInstallments.length === 0 ? (
            <Text style={styles.emptySmallText}>Gelecek aylara sarkan taksitli harcama bulunmuyor.</Text>
          ) : (
            <View style={styles.futureList}>
              {futureInstallments.map((f) => (
                <View key={f.monthKey} style={styles.futureRow}>
                  <View>
                    <Text style={styles.futureMonth}>{f.label}</Text>
                    <Text style={styles.futureCount}>{f.count} adet taksit</Text>
                  </View>
                  <Text style={styles.futureAmount}>{formatCurrency(f.installmentsAmount)}</Text>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* 4. Category Breakdown & Sub-Limits */}
        <View style={[styles.sectionCard, Shadows.soft]}>
          <View style={styles.sectionHeaderRow}>
            <View>
              <Text style={styles.sectionTitle}>Kategori Giderleri & Alt Limitler</Text>
              <Text style={styles.sectionSubtitle}>Limit belirlemek için kategoriye dokunun</Text>
            </View>
          </View>

          {/* Inline Limit Editor */}
          {editingCat && (
            <View style={styles.limitEditorBox}>
              <Text style={styles.limitEditorTitle}>
                {CATEGORY_META[editingCat]?.label || editingCat} Aylık Limit (₺)
              </Text>
              <View style={styles.limitEditorRow}>
                <TextInput
                  style={styles.limitInput}
                  value={limitInput}
                  onChangeText={setLimitInput}
                  placeholder="Örn: 8000 (0 = limitsiz)"
                  keyboardType="numeric"
                />
                <TouchableOpacity style={styles.limitSaveBtn} onPress={handleSaveCategoryLimit}>
                  <Text style={styles.limitSaveBtnText}>Kaydet</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.limitCancelBtn} onPress={() => setEditingCat(null)}>
                  <Ionicons name="close" size={16} color={Colors.textSecondary} />
                </TouchableOpacity>
              </View>
            </View>
          )}

          <View style={styles.categoryList}>
            {categories.length === 0 ? (
              <Text style={styles.emptySmallText}>Bu dönemde kategori gideri yok.</Text>
            ) : (
              categories.map((cat) => {
                const overLimit = (cat.budgetRatio || 0) >= 80;
                return (
                  <TouchableOpacity
                    key={cat.category}
                    style={styles.catRow}
                    activeOpacity={0.7}
                    onPress={() => {
                      setEditingCat(cat.category);
                      setLimitInput(cat.budgetLimit ? String(cat.budgetLimit) : '');
                    }}
                  >
                    <View style={styles.catLeft}>
                      <View style={[styles.catIconWrap, { backgroundColor: `${cat.color}15` }]}>
                        <Ionicons name={cat.icon as any} size={15} color={cat.color} />
                      </View>
                      <View>
                        <Text style={styles.catLabel}>{cat.label}</Text>
                        <Text style={[styles.catPercent, overLimit && { color: Colors.expense }]}>
                          {cat.budgetLimit
                            ? `Limit: ${formatCurrency(cat.budgetLimit)} (%${cat.budgetRatio})`
                            : `%${cat.percentage} pay • Limit ekle`}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.catRight}>
                      <Text style={styles.catAmount}>{formatCurrency(cat.amount)}</Text>
                      <View style={styles.catMiniTrack}>
                        <View
                          style={[
                            styles.catMiniFill,
                            {
                              width: `${Math.min(100, cat.budgetRatio ?? cat.percentage)}%`,
                              backgroundColor: overLimit ? Colors.expense : cat.color,
                            },
                          ]}
                        />
                      </View>
                    </View>
                  </TouchableOpacity>
                );
              })
            )}
          </View>
        </View>

        {/* 5. Partner Spending Breakdown */}
        <View style={[styles.sectionCard, Shadows.soft]}>
          <Text style={styles.sectionTitle}>Harcama Dağılımı</Text>
          <Text style={styles.sectionSubtitle}>Berkay ve Sultan tüketim karşılaştırması</Text>

          <View style={styles.partnerCompareBox}>
            <View style={styles.partnerRatioTrack}>
              <View
                style={[
                  styles.partnerRatioPart,
                  { width: `${duduPercent}%`, backgroundColor: Colors.dudu.primary },
                ]}
              />
              <View
                style={[
                  styles.partnerRatioPart,
                  { width: `${bubuPercent}%`, backgroundColor: Colors.bubu.primary },
                ]}
              />
            </View>

            <View style={styles.partnerLegendRow}>
              <View style={styles.legendCol}>
                <View style={styles.legendHead}>
                  <DuduIcon size={18} />
                  <Text style={styles.legendName}>Berkay ({duduPercent}%)</Text>
                </View>
                <Text style={styles.legendValue}>{formatCurrency(summary.duduSpent)}</Text>
                <Text style={styles.legendSub}>Ödenen: {formatCurrency(summary.duduPaid)}</Text>
              </View>

              <View style={styles.dividerVertical} />

              <View style={styles.legendCol}>
                <View style={styles.legendHead}>
                  <BubuIcon size={18} />
                  <Text style={styles.legendName}>Sultan ({bubuPercent}%)</Text>
                </View>
                <Text style={styles.legendValue}>{formatCurrency(summary.bubuSpent)}</Text>
                <Text style={styles.legendSub}>Ödenen: {formatCurrency(summary.bubuPaid)}</Text>
              </View>
            </View>
          </View>
        </View>

        {/* 6. Interest & Fees Panel */}
        <View style={[styles.sectionCard, Shadows.soft]}>
          <View style={styles.alertHeader}>
            <View style={styles.alertIconCircle}>
              <Ionicons name="alert-circle-outline" size={18} color={Colors.interest} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.alertTitle}>Faiz & Finansal Ek Giderler</Text>
              <Text style={styles.alertSub}>Kredi kartı faizleri, aidat ve vergi kesintileri</Text>
            </View>
            <Text style={styles.alertTotalBadge}>{formatCurrency(summary.totalInterestAndFees)}</Text>
          </View>

          {interestTransactions.length === 0 ? (
            <Text style={styles.noInterestText}>
              Bu dönem kredi kartı faizi veya gecikme masrafı bulunmuyor.
            </Text>
          ) : (
            <View style={styles.interestItemsList}>
              {interestTransactions.map((item) => (
                <View key={item.id} style={styles.interestRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.interestItemTitle}>{item.title}</Text>
                    <View style={styles.interestMetaRow}>
                      <Text style={styles.interestItemDate}>{item.date} • </Text>
                      {item.paidBy === 'dudu' ? <DuduIcon size={12} /> : <BubuIcon size={12} />}
                      <Text style={styles.interestItemDate}>
                        {item.paidBy === 'dudu' ? ' Berkay' : ' Sultan'}
                      </Text>
                    </View>
                  </View>
                  <Text style={styles.interestItemAmount}>{formatCurrency(item.amount)}</Text>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* 7. Settlement History */}
        {settlements.length > 0 && (
          <View style={[styles.sectionCard, Shadows.soft]}>
            <Text style={styles.sectionTitle}>Hesaplaşma Geçmişi</Text>
            <Text style={styles.sectionSubtitle}>Kaydedilen ödeşme işlemleri</Text>
            <View style={styles.futureList}>
              {settlements.map((s) => (
                <View key={s.id} style={styles.futureRow}>
                  <View>
                    <Text style={styles.futureMonth}>
                      {s.fromPartner === 'bubu' ? 'Sultan → Berkay' : 'Berkay → Sultan'}
                    </Text>
                    <Text style={styles.futureCount}>{s.settledAt} • {s.note || 'Ödeşildi'}</Text>
                  </View>
                  <Text style={[styles.futureAmount, { color: Colors.income }]}>
                    {formatCurrency(s.amount)}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* 8. Card Limits Utilization */}
        <View style={[styles.sectionCard, Shadows.soft]}>
          <Text style={styles.sectionTitle}>Kart Limit Kullanımı</Text>
          <Text style={styles.sectionSubtitle}>Tanımlı kartların doluluk oranları</Text>

          <View style={styles.cardUsageList}>
            {cards.length === 0 ? (
              <Text style={styles.emptySmallText}>Henüz tanımlı kart bulunmuyor.</Text>
            ) : (
              cards.map((card) => {
                const pct = card.totalLimit > 0
                  ? Math.min(100, Math.round((card.currentDebt / card.totalLimit) * 100))
                  : 0;

                return (
                  <View key={card.id} style={styles.cardUsageItem}>
                    <View style={styles.cardUsageHeader}>
                      <Text style={styles.cardUsageName}>{card.bankName}</Text>
                      <Text style={styles.cardUsageRate}>%{pct} Kullanım</Text>
                    </View>

                    <View style={styles.cardUsageTrack}>
                      <View
                        style={[
                          styles.cardUsageFill,
                          {
                            width: `${pct}%`,
                            backgroundColor:
                              pct > 80 ? Colors.expense : pct > 50 ? Colors.couple.gold : Colors.income,
                          },
                        ]}
                      />
                    </View>

                    <View style={styles.cardUsageFooter}>
                      <Text style={styles.cardUsageDebt}>Borç: {formatCurrency(card.currentDebt)}</Text>
                      <Text style={styles.cardUsageAvail}>Kalan: {formatCurrency(card.availableLimit)}</Text>
                    </View>
                  </View>
                );
              })
            )}
          </View>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
    backgroundColor: Colors.card,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  subTitle: {
    fontSize: 11.5,
    fontWeight: '500',
    color: Colors.textSecondary,
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: Colors.cardSubtle,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scroll: {
    padding: 20,
    gap: 14,
    paddingBottom: 40,
  },
  sectionCard: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  forecastHero: {
    fontSize: 26,
    fontWeight: '800',
    color: Colors.textPrimary,
    letterSpacing: -0.5,
    marginBottom: 8,
  },
  forecastBreakdown: {
    backgroundColor: Colors.cardMuted,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  forecastRowLabel: {
    fontSize: 11.5,
    fontWeight: '500',
    color: Colors.textSecondary,
    flex: 1,
    marginRight: 8,
  },
  forecastRowVal: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textPrimary,
    flexShrink: 0,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  sectionSubtitle: {
    fontSize: 11,
    fontWeight: '500',
    color: Colors.textMuted,
    marginTop: 2,
    marginBottom: 12,
  },
  momBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  momText: {
    fontSize: 10.5,
    fontWeight: '600',
  },
  cashflowContainer: {
    gap: 12,
  },
  flowRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  flowLabelCol: {
    width: 62,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flexShrink: 0,
  },
  flowLabelText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  flowBarTrack: {
    flex: 1,
    height: 6,
    backgroundColor: Colors.cardSubtle,
    borderRadius: 3,
    overflow: 'hidden',
    marginHorizontal: 8,
  },
  flowBarFill: {
    height: '100%',
    borderRadius: 3,
  },
  flowAmount: {
    width: 88,
    textAlign: 'right',
    fontSize: 11.5,
    fontWeight: '700',
    flexShrink: 0,
  },
  trendChartRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    height: 112,
    paddingTop: 8,
  },
  trendCol: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  trendAmt: {
    fontSize: 10,
    fontWeight: '600',
    color: Colors.textSecondary,
    marginBottom: 4,
  },
  trendBarTrack: {
    width: 18,
    height: 76,
    backgroundColor: Colors.cardSubtle,
    borderRadius: 6,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  trendBarFill: {
    width: '100%',
    borderRadius: 6,
  },
  trendLabel: {
    fontSize: 10.5,
    fontWeight: '600',
    color: Colors.textMuted,
    marginTop: 5,
  },
  futureList: {
    gap: 8,
  },
  futureRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  futureMonth: {
    fontSize: 12.5,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  futureCount: {
    fontSize: 10.5,
    color: Colors.textMuted,
    marginTop: 1,
  },
  futureAmount: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  limitEditorBox: {
    backgroundColor: Colors.cardMuted,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  limitEditorTitle: {
    fontSize: 11.5,
    fontWeight: '600',
    color: Colors.textPrimary,
    marginBottom: 8,
  },
  limitEditorRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  limitInput: {
    flex: 1,
    minWidth: 0,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
    fontSize: 12.5,
    color: Colors.textPrimary,
  },
  limitSaveBtn: {
    backgroundColor: Colors.textPrimary,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  limitSaveBtnText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  limitCancelBtn: {
    padding: 6,
  },
  emptySmallText: {
    fontSize: 12,
    color: Colors.textMuted,
  },
  partnerCompareBox: {
    marginTop: 2,
  },
  partnerRatioTrack: {
    height: 8,
    borderRadius: 4,
    flexDirection: 'row',
    overflow: 'hidden',
    marginBottom: 14,
    gap: 2,
  },
  partnerRatioPart: {
    height: '100%',
    borderRadius: 4,
  },
  partnerLegendRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  legendCol: {
    flex: 1,
    alignItems: 'center',
  },
  legendHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendName: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  legendValue: {
    fontSize: 14.5,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginTop: 4,
  },
  legendSub: {
    fontSize: 10.5,
    fontWeight: '500',
    color: Colors.textMuted,
    marginTop: 2,
  },
  dividerVertical: {
    width: 1,
    backgroundColor: Colors.borderLight,
    height: '80%',
    alignSelf: 'center',
  },
  alertHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 10,
  },
  alertIconCircle: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#FEF2F2',
    justifyContent: 'center',
    alignItems: 'center',
  },
  alertTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  alertSub: {
    fontSize: 10.5,
    fontWeight: '500',
    color: Colors.textMuted,
  },
  alertTotalBadge: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.interest,
    backgroundColor: '#FEF2F2',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  noInterestText: {
    fontSize: 12,
    fontWeight: '500',
    color: Colors.income,
    marginTop: 4,
  },
  interestItemsList: {
    gap: 8,
  },
  interestRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  interestItemTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  interestMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  interestItemDate: {
    fontSize: 10.5,
    color: Colors.textMuted,
  },
  interestItemAmount: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.interest,
  },
  categoryList: {
    gap: 12,
  },
  catRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  catLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    minWidth: 0,
    marginRight: 8,
  },
  catIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  catLabel: {
    fontSize: 12.5,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  catPercent: {
    fontSize: 10.5,
    color: Colors.textMuted,
    fontWeight: '500',
  },
  catRight: {
    alignItems: 'flex-end',
    width: 98,
    flexShrink: 0,
  },
  catAmount: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  catMiniTrack: {
    width: 80,
    height: 4,
    backgroundColor: Colors.cardSubtle,
    borderRadius: 2,
    overflow: 'hidden',
    marginTop: 4,
  },
  catMiniFill: {
    height: '100%',
    borderRadius: 2,
  },
  cardUsageList: {
    gap: 12,
  },
  cardUsageItem: {
    gap: 5,
  },
  cardUsageHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  cardUsageName: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  cardUsageRate: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  cardUsageTrack: {
    height: 5,
    backgroundColor: Colors.cardSubtle,
    borderRadius: 3,
    overflow: 'hidden',
  },
  cardUsageFill: {
    height: '100%',
    borderRadius: 3,
  },
  cardUsageFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  cardUsageDebt: {
    fontSize: 10.5,
    color: Colors.textMuted,
    fontWeight: '500',
  },
  cardUsageAvail: {
    fontSize: 10.5,
    color: Colors.income,
    fontWeight: '600',
  },
});
