import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Shadows } from '../constants/theme';
import { CoupleProfile, CoupleSummary, PeriodMode } from '../types';
import { CategoryBreakdownItem, formatCurrency } from '../services/budgetService';
import { DuduBubuMascotBadge } from './DuduBubuMascots';
import { DuduIcon, BubuIcon } from './CustomIcons';

interface Props {
  summary: CoupleSummary;
  profile: CoupleProfile;
  periodLabel: string;
  periodMode: PeriodMode;
  categoryAlerts?: CategoryBreakdownItem[];
  onPrevPeriod: () => void;
  onNextPeriod: () => void;
  onTogglePeriodMode: () => void;
  onSettleDebt: () => void;
  onOpenAnalytics: () => void;
  onOpenSavings: () => void;
}

export const SummaryCard: React.FC<Props> = ({
  summary,
  profile,
  periodLabel,
  periodMode,
  categoryAlerts = [],
  onPrevPeriod,
  onNextPeriod,
  onTogglePeriodMode,
  onSettleDebt,
  onOpenAnalytics,
  onOpenSavings,
}) => {
  const budgetRatio = profile.monthlyBudget > 0
    ? Math.min(100, Math.round((summary.totalExpense / profile.monthlyBudget) * 100))
    : 0;

  const totalPartnerSpent = summary.duduSpent + summary.bubuSpent;
  const duduSharePercent = totalPartnerSpent > 0 ? Math.round((summary.duduSpent / totalPartnerSpent) * 100) : 50;
  const bubuSharePercent = totalPartnerSpent > 0 ? 100 - duduSharePercent : 50;

  let mascotMood: 'couple' | 'saving' | 'cards' = 'couple';
  let speechBubbleText = 'Ortak bütçe planınız dengeli ilerliyor.';

  const highAlert = categoryAlerts.find((c) => (c.budgetRatio || 0) >= 80);

  if (highAlert) {
    mascotMood = 'cards';
    speechBubbleText = `Uyarı: ${highAlert.label} kategorisi aylık limitinin %${highAlert.budgetRatio}'ine ulaştı.`;
  } else if (summary.totalInterestAndFees > 0) {
    mascotMood = 'cards';
    speechBubbleText = `Bu dönem ${formatCurrency(summary.totalInterestAndFees)} faiz ve kesinti yansıdı.`;
  } else if (summary.totalSavings > 15000) {
    mascotMood = 'saving';
    speechBubbleText = `Bu ay ortak hedeflerinize ${formatCurrency(summary.totalSavings)} birikim aktardınız.`;
  } else if (budgetRatio > 85) {
    mascotMood = 'cards';
    speechBubbleText = `Aylık bütçe limitinizin %${budgetRatio} kadarı kullanıldı.`;
  }

  return (
    <View style={styles.wrapper}>
      {/* Period Selector Bar */}
      <View style={styles.periodBar}>
        <View style={styles.periodNav}>
          <TouchableOpacity onPress={onPrevPeriod} style={styles.periodArrowBtn}>
            <Ionicons name="chevron-back" size={16} color={Colors.textPrimary} />
          </TouchableOpacity>
          <Text style={styles.periodLabel}>{periodLabel}</Text>
          <TouchableOpacity onPress={onNextPeriod} style={styles.periodArrowBtn}>
            <Ionicons name="chevron-forward" size={16} color={Colors.textPrimary} />
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={styles.modeToggleBtn} onPress={onTogglePeriodMode}>
          <Ionicons name="calendar-outline" size={13} color={Colors.textSecondary} />
          <Text style={styles.modeToggleText}>
            {periodMode === 'calendar'
              ? 'Takvim Ayı'
              : `Maaş (${profile.salaryDay || 1}'i)`}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Main Balance Card */}
      <View style={[styles.mainCard, Shadows.card]}>
        <View style={styles.cardHeader}>
          <View>
            <Text style={styles.cardSubTitle}>ORTAK KALAN BÜTÇE</Text>
            <Text style={styles.cardMainBalance}>{formatCurrency(summary.remainingBudget)}</Text>
          </View>
          <TouchableOpacity
            style={styles.detailsBtn}
            onPress={onOpenAnalytics}
            activeOpacity={0.75}
          >
            <Ionicons name="stats-chart-outline" size={14} color={Colors.textPrimary} />
            <Text style={styles.detailsBtnText}>Analiz</Text>
          </TouchableOpacity>
        </View>

        {/* Budget Progress Bar */}
        <View style={styles.progressContainer}>
          <View style={styles.progressBarBg}>
            <View
              style={[
                styles.progressBarFill,
                {
                  width: `${budgetRatio}%`,
                  backgroundColor:
                    budgetRatio > 90 ? Colors.expense : budgetRatio > 70 ? Colors.interest : Colors.dudu.primary,
                },
              ]}
            />
          </View>
          <View style={styles.progressLabels}>
            <Text style={styles.progressLabelLeft}>
              Harcanan: {formatCurrency(summary.totalExpense)}
            </Text>
            <Text style={styles.progressLabelRight}>
              Limit: {formatCurrency(profile.monthlyBudget)}
            </Text>
          </View>
        </View>

        {/* Three Stat Columns */}
        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <View style={styles.statHeaderRow}>
              <View style={[styles.statDot, { backgroundColor: Colors.income }]} />
              <Text style={styles.statLabel}>Gelir</Text>
            </View>
            <Text style={styles.statValue}>{formatCurrency(summary.totalIncome)}</Text>
          </View>

          <View style={styles.verticalDivider} />

          <TouchableOpacity style={styles.statBox} onPress={onOpenSavings} activeOpacity={0.7}>
            <View style={styles.statHeaderRow}>
              <View style={[styles.statDot, { backgroundColor: Colors.couple.gold }]} />
              <Text style={styles.statLabel}>Birikim</Text>
            </View>
            <Text style={styles.statValue}>{formatCurrency(summary.totalSavings)}</Text>
          </TouchableOpacity>

          <View style={styles.verticalDivider} />

          <View style={styles.statBox}>
            <View style={styles.statHeaderRow}>
              <View style={[styles.statDot, { backgroundColor: Colors.interest }]} />
              <Text style={styles.statLabel}>Faiz & Ek</Text>
            </View>
            <Text style={[styles.statValue, { color: Colors.interest }]}>
              {formatCurrency(summary.totalInterestAndFees)}
            </Text>
          </View>
        </View>

        {/* Fixed + Installment Load Pill Row */}
        {(summary.recurringTotal > 0 || summary.installmentTotal > 0) && (
          <View style={styles.committedRow}>
            <View style={styles.committedItem}>
              <Ionicons name="repeat-outline" size={13} color={Colors.textSecondary} />
              <Text style={styles.committedText}>
                Sabit: {formatCurrency(summary.recurringTotal)}
              </Text>
            </View>
            <View style={styles.committedItem}>
              <Ionicons name="layers-outline" size={13} color={Colors.textSecondary} />
              <Text style={styles.committedText}>
                Taksit: {formatCurrency(summary.installmentTotal)}
              </Text>
            </View>
          </View>
        )}

        {/* Partner Spending Split Comparison Bar */}
        <View style={styles.partnerSplitContainer}>
          <View style={styles.partnerSplitHeader}>
            <Text style={styles.partnerSplitTitle}>Harcama Dağılımı</Text>
            <View style={styles.settlementRight}>
              <Text style={styles.partnerSplitDiff}>
                {summary.settlementDifference === 0
                  ? 'Hesaplar Dengede'
                  : summary.settlementDifference > 0
                  ? `Sultan → Berkay: ${formatCurrency(summary.settlementDifference)}`
                  : `Berkay → Sultan: ${formatCurrency(Math.abs(summary.settlementDifference))}`}
              </Text>
              {summary.settlementDifference !== 0 && (
                <TouchableOpacity style={styles.settleBtn} onPress={onSettleDebt}>
                  <Text style={styles.settleBtnText}>Ödeşildi</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>

          <View style={styles.splitBar}>
            <View
              style={[
                styles.duduBar,
                { width: `${duduSharePercent}%`, backgroundColor: Colors.dudu.primary },
              ]}
            />
            <View
              style={[
                styles.bubuBar,
                { width: `${bubuSharePercent}%`, backgroundColor: Colors.bubu.primary },
              ]}
            />
          </View>

          <View style={styles.splitLabelsRow}>
            <View style={styles.partnerCol}>
              <View style={styles.partnerTag}>
                <DuduIcon size={16} />
                <Text style={styles.partnerTagName} numberOfLines={1}>Berkay (%{duduSharePercent})</Text>
              </View>
              <Text style={styles.partnerTagAmount} numberOfLines={1}>{formatCurrency(summary.duduSpent)}</Text>
            </View>

            <View style={[styles.partnerCol, { alignItems: 'flex-end' }]}>
              <View style={styles.partnerTag}>
                <BubuIcon size={16} />
                <Text style={styles.partnerTagName} numberOfLines={1}>Sultan (%{bubuSharePercent})</Text>
              </View>
              <Text style={styles.partnerTagAmount} numberOfLines={1}>{formatCurrency(summary.bubuSpent)}</Text>
            </View>
          </View>
        </View>
      </View>

      {/* Compact Mascot Insight Banner */}
      <View style={styles.mascotBannerWrap}>
        <DuduBubuMascotBadge
          mood={mascotMood}
          speechText={speechBubbleText}
          badgeText={`%${budgetRatio} Kullanım`}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    paddingHorizontal: 16,
    paddingTop: 12,
    width: '100%',
    overflow: 'hidden',
  },
  periodBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
    flexWrap: 'wrap',
    gap: 8,
  },
  periodNav: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  periodArrowBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  periodLabel: {
    fontSize: 13.5,
    fontWeight: '700',
    color: Colors.textPrimary,
    minWidth: 105,
    textAlign: 'center',
  },
  modeToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  modeToggleText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  mainCard: {
    backgroundColor: Colors.card,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  cardSubTitle: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textSecondary,
    letterSpacing: 0.6,
  },
  cardMainBalance: {
    fontSize: 28,
    fontWeight: '800',
    color: Colors.textPrimary,
    marginTop: 4,
    letterSpacing: -0.5,
  },
  detailsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.cardSubtle,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  detailsBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  progressContainer: {
    marginTop: 16,
  },
  progressBarBg: {
    height: 6,
    backgroundColor: Colors.cardSubtle,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 3,
  },
  progressLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  progressLabelLeft: {
    fontSize: 11.5,
    fontWeight: '500',
    color: Colors.textSecondary,
  },
  progressLabelRight: {
    fontSize: 11.5,
    fontWeight: '500',
    color: Colors.textMuted,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 18,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
  },
  statBox: {
    flex: 1,
  },
  verticalDivider: {
    width: 1,
    height: 28,
    backgroundColor: Colors.borderLight,
    marginHorizontal: 6,
  },
  statHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  statDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statLabel: {
    fontSize: 11,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  statValue: {
    fontSize: 12.5,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginTop: 4,
  },
  committedRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
  },
  committedItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  committedText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  partnerSplitContainer: {
    marginTop: 16,
    backgroundColor: Colors.cardMuted,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  partnerSplitHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    marginBottom: 8,
    gap: 6,
  },
  partnerSplitTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  settlementRight: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  partnerSplitDiff: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  settleBtn: {
    backgroundColor: Colors.textPrimary,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  settleBtnText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  splitBar: {
    height: 6,
    borderRadius: 3,
    flexDirection: 'row',
    overflow: 'hidden',
    gap: 2,
  },
  duduBar: {
    height: '100%',
    borderRadius: 3,
  },
  bubuBar: {
    height: '100%',
    borderRadius: 3,
  },
  splitLabelsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
    gap: 8,
  },
  partnerCol: {
    flex: 1,
    minWidth: 0,
  },
  partnerTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  partnerTagName: {
    fontSize: 11.5,
    fontWeight: '500',
    color: Colors.textSecondary,
    flexShrink: 1,
  },
  partnerTagAmount: {
    fontSize: 12.5,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginTop: 2,
  },
  mascotBannerWrap: {
    marginTop: 12,
  },
});
