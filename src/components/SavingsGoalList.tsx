import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Shadows } from '../constants/theme';
import { SavingsGoal } from '../types';
import { formatCurrency } from '../services/budgetService';
import { CoupleTrackIcon, GoalFlagIcon, DuduIcon, BubuIcon, SparkleVectorIcon } from './CustomIcons';

interface Props {
  goals: SavingsGoal[];
  onAddContribution: (goal: SavingsGoal) => void;
  onAddNewGoal: () => void;
}

export const SavingsGoalList: React.FC<Props> = ({
  goals,
  onAddContribution,
  onAddNewGoal,
}) => {
  const totalSaved = goals.reduce((acc, g) => acc + g.currentAmount, 0);
  const totalTarget = goals.reduce((acc, g) => acc + g.targetAmount, 0);
  const overallPercent = totalTarget > 0 ? Math.round((totalSaved / totalTarget) * 100) : 0;

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <View>
          <View style={styles.titleBadgeRow}>
            <Text style={styles.title}>Düzenli Birikim & Hedefler</Text>
            <View style={styles.badgeGold}>
              <SparkleVectorIcon size={10} color={Colors.couple.gold} />
              <Text style={styles.badgeGoldText}>%{overallPercent}</Text>
            </View>
          </View>
          <Text style={styles.subTitle}>
            Toplam {formatCurrency(totalSaved)} birikti • Hedef: {formatCurrency(totalTarget)}
          </Text>
        </View>

        <TouchableOpacity style={styles.addGoalBtn} onPress={onAddNewGoal} activeOpacity={0.7}>
          <Ionicons name="add-outline" size={16} color={Colors.textSecondary} />
          <Text style={styles.addGoalBtnText}>Yeni Hedef</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.goalsList}>
        {goals.map((goal) => {
          const percent = goal.targetAmount > 0
            ? Math.min(100, Math.round((goal.currentAmount / goal.targetAmount) * 100))
            : 0;
          const remaining = Math.max(0, goal.targetAmount - goal.currentAmount);

          return (
            <View key={goal.id} style={[styles.goalCard, Shadows.soft]}>
              <View style={styles.goalTopRow}>
                <View style={styles.goalIconTitle}>
                  <View style={styles.iconCircle}>
                    <Ionicons name={(goal.icon as any) || 'sparkles-outline'} size={18} color={Colors.dudu.primary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.goalTitle}>{goal.title}</Text>
                    <Text style={styles.goalTargetDate}>
                      Hedef: {goal.targetDate} • Aylık Plan: {formatCurrency(goal.monthlyTarget)}
                    </Text>
                  </View>
                </View>

                <TouchableOpacity
                  style={styles.addMoneyBtn}
                  onPress={() => onAddContribution(goal)}
                  activeOpacity={0.75}
                >
                  <Ionicons name="add" size={14} color={Colors.textPrimary} />
                  <Text style={styles.addMoneyBtnText}>Biriktir</Text>
                </TouchableOpacity>
              </View>

              {/* Progress & Custom SVG Mascot Track */}
              <View style={styles.trackContainer}>
                <View style={styles.walkingRow}>
                  <View
                    style={[
                      styles.mascotWalker,
                      { left: `${Math.max(0, Math.min(86, percent - 5))}%` },
                    ]}
                  >
                    <CoupleTrackIcon size={28} />
                  </View>
                  <View style={styles.finishFlag}>
                    <GoalFlagIcon size={14} color={Colors.couple.gold} />
                  </View>
                </View>

                <View style={styles.progressBarBg}>
                  <View
                    style={[
                      styles.progressBarFill,
                      { width: `${percent}%`, backgroundColor: Colors.couple.gold },
                    ]}
                  />
                </View>
              </View>

              {/* Numbers Row */}
              <View style={styles.numbersRow}>
                <View>
                  <Text style={styles.numberLabel}>Biriken</Text>
                  <Text style={styles.numberValue}>{formatCurrency(goal.currentAmount)}</Text>
                </View>
                <View style={{ alignItems: 'center' }}>
                  <Text style={styles.numberLabel}>Oran</Text>
                  <Text style={[styles.numberValue, { color: Colors.couple.gold }]}>%{percent}</Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={styles.numberLabel}>Kalan</Text>
                  <Text style={styles.numberValueMuted}>{formatCurrency(remaining)}</Text>
                </View>
              </View>

              {/* Partner Contribution Breakdown */}
              <View style={styles.partnerContrRow}>
                <View style={styles.partnerContrItem}>
                  <DuduIcon size={14} />
                  <Text style={styles.partnerContrText}>Berkay: {formatCurrency(goal.duduContribution)}</Text>
                </View>
                <View style={styles.partnerContrItem}>
                  <BubuIcon size={14} />
                  <Text style={styles.partnerContrText}>Sultan: {formatCurrency(goal.bubuContribution)}</Text>
                </View>
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginTop: 22,
    paddingHorizontal: 16,
    width: '100%',
    maxWidth: '100%',
    overflow: 'hidden',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
    gap: 8,
  },
  titleBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.textPrimary,
    letterSpacing: -0.2,
  },
  badgeGold: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.couple.goldLight,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    gap: 3,
  },
  badgeGoldText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: Colors.couple.gold,
  },
  subTitle: {
    fontSize: 11.5,
    color: Colors.textMuted,
    fontWeight: '500',
    marginTop: 2,
  },
  addGoalBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  addGoalBtnText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  goalsList: {
    gap: 12,
  },
  goalCard: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  goalTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  goalIconTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    marginRight: 10,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: Colors.cardSubtle,
    justifyContent: 'center',
    alignItems: 'center',
  },
  goalTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  goalTargetDate: {
    fontSize: 11,
    fontWeight: '500',
    color: Colors.textMuted,
    marginTop: 2,
  },
  addMoneyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.cardSubtle,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 4,
  },
  addMoneyBtnText: {
    color: Colors.textPrimary,
    fontSize: 11.5,
    fontWeight: '600',
  },
  trackContainer: {
    marginTop: 12,
    marginBottom: 8,
  },
  walkingRow: {
    height: 20,
    position: 'relative',
    justifyContent: 'center',
    marginBottom: 2,
  },
  mascotWalker: {
    position: 'absolute',
    top: 0,
  },
  finishFlag: {
    position: 'absolute',
    right: 0,
    top: 2,
  },
  progressBarBg: {
    height: 5,
    backgroundColor: Colors.cardSubtle,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 3,
  },
  numbersRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  numberLabel: {
    fontSize: 10.5,
    fontWeight: '500',
    color: Colors.textMuted,
  },
  numberValue: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginTop: 1,
  },
  numberValueMuted: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textSecondary,
    marginTop: 1,
  },
  partnerContrRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: Colors.cardMuted,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    marginTop: 12,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  partnerContrItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  partnerContrText: {
    fontSize: 11,
    fontWeight: '500',
    color: Colors.textSecondary,
  },
});
