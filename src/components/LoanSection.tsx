import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Shadows } from '../constants/theme';
import { LoanItem, LoanType } from '../types';
import { formatCurrency } from '../services/budgetService';
import { PartnerVectorIcon } from './CustomIcons';

interface Props {
  loans: LoanItem[];
  onAddLoan: () => void;
  onSelectLoan: (loan: LoanItem) => void;
  onPayInstallment: (loan: LoanItem) => void;
}

const LOAN_TYPE_LABELS: Record<LoanType, string> = {
  ihtiyac: 'İhtiyaç',
  konut: 'Konut',
  tasit: 'Taşıt',
  egitim: 'Eğitim',
  diger: 'Diğer',
};

export const LoanSection: React.FC<Props> = ({
  loans,
  onAddLoan,
  onSelectLoan,
  onPayInstallment,
}) => {
  const activeLoans = loans.filter((l) => l.paidInstallments < l.totalInstallments);
  const totalMonthly = activeLoans.reduce((acc, l) => acc + l.monthlyPayment, 0);
  const totalRemaining = activeLoans.reduce((acc, l) => acc + l.remainingTotal, 0);

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <View style={styles.titleRow}>
            <Text style={styles.title}>Krediler & Taksitler</Text>
            <View style={styles.countBadge}>
              <Text style={styles.countBadgeText}>{loans.length}</Text>
            </View>
          </View>
          {activeLoans.length > 0 && (
            <Text style={styles.subTitle}>
              Aylık: {formatCurrency(totalMonthly)} • Kalan toplam: {formatCurrency(totalRemaining)}
            </Text>
          )}
        </View>

        <TouchableOpacity style={styles.addBtn} onPress={onAddLoan} activeOpacity={0.7}>
          <Ionicons name="add-outline" size={16} color={Colors.textSecondary} />
          <Text style={styles.addBtnText}>Kredi Ekle</Text>
        </TouchableOpacity>
      </View>

      {loans.length === 0 ? (
        <TouchableOpacity style={styles.emptyCard} onPress={onAddLoan} activeOpacity={0.8}>
          <Ionicons name="business-outline" size={20} color={Colors.textMuted} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={styles.emptyTitle}>Henüz kredi eklenmedi</Text>
            <Text style={styles.emptySub}>İhtiyaç, konut veya taşıt kredilerinin taksitlerini takip edin.</Text>
          </View>
        </TouchableOpacity>
      ) : (
        <View style={styles.list}>
          {loans.map((loan) => {
            const progress = loan.totalInstallments > 0
              ? Math.min(100, Math.round((loan.paidInstallments / loan.totalInstallments) * 100))
              : 0;
            const isFinished = loan.paidInstallments >= loan.totalInstallments;

            return (
              <TouchableOpacity
                key={loan.id}
                style={[styles.card, Shadows.soft, isFinished && styles.cardFinished]}
                activeOpacity={0.82}
                onPress={() => onSelectLoan(loan)}
              >
                <View style={styles.topRow}>
                  <View style={{ flex: 1, minWidth: 0, marginRight: 8 }}>
                    <View style={styles.bankTypeRow}>
                      <Text style={styles.bankName} numberOfLines={1}>{loan.bankName}</Text>
                      <View style={styles.typeBadge}>
                        <Text style={styles.typeBadgeText}>{LOAN_TYPE_LABELS[loan.loanType] || 'Kredi'}</Text>
                      </View>
                    </View>
                    <Text style={styles.loanName} numberOfLines={1}>{loan.loanName}</Text>
                  </View>

                  <View style={styles.ownerBadge}>
                    <PartnerVectorIcon partner={loan.owner} size={13} />
                    <Text style={styles.ownerText}>
                      {loan.owner === 'dudu' ? 'Berkay' : loan.owner === 'bubu' ? 'Sultan' : 'Ortak'}
                    </Text>
                  </View>
                </View>

                {/* Progress Bar */}
                <View style={styles.progressMeta}>
                  <Text style={styles.progressLabel}>
                    {isFinished
                      ? 'Tamamlandı'
                      : `${loan.paidInstallments} / ${loan.totalInstallments} Taksit Ödendi`}
                  </Text>
                  <Text style={styles.progressPct}>%{progress}</Text>
                </View>

                <View style={styles.barBg}>
                  <View
                    style={[
                      styles.barFill,
                      {
                        width: `${progress}%`,
                        backgroundColor: isFinished ? Colors.income : Colors.dudu.primary,
                      },
                    ]}
                  />
                </View>

                {/* Bottom Numbers & Pay Button */}
                <View style={styles.bottomRow}>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={styles.monthlyText}>
                      {formatCurrency(loan.monthlyPayment)} / ay
                    </Text>
                    <Text style={styles.dueText}>
                      {isFinished
                        ? 'Kalan borç yok'
                        : `Kalan ${loan.remainingInstallments} taksit (${formatCurrency(loan.remainingTotal)}) • Ayın ${loan.dueDay}'i`}
                    </Text>
                  </View>

                  {!isFinished && (
                    <TouchableOpacity
                      style={styles.payBtn}
                      onPress={(e) => {
                        e.stopPropagation?.();
                        onPayInstallment(loan);
                      }}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="checkmark" size={13} color="#FFFFFF" />
                      <Text style={styles.payBtnText}>Taksit Öde</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      )}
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
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.textPrimary,
    letterSpacing: -0.2,
  },
  countBadge: {
    backgroundColor: Colors.cardSubtle,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 8,
  },
  countBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  subTitle: {
    fontSize: 11,
    color: Colors.textMuted,
    fontWeight: '500',
    marginTop: 2,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    flexShrink: 0,
  },
  addBtnText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  emptyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: Colors.card,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  emptyTitle: {
    fontSize: 12.5,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  emptySub: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 2,
  },
  list: {
    gap: 10,
  },
  card: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
  },
  cardFinished: {
    opacity: 0.72,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  bankTypeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  bankName: {
    fontSize: 13.5,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  typeBadge: {
    backgroundColor: Colors.cardSubtle,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  typeBadgeText: {
    fontSize: 9.5,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  loanName: {
    fontSize: 11.5,
    color: Colors.textMuted,
    marginTop: 2,
  },
  ownerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.cardSubtle,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    flexShrink: 0,
  },
  ownerText: {
    fontSize: 10.5,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  progressMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 5,
  },
  progressLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  progressPct: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  barBg: {
    height: 6,
    backgroundColor: Colors.cardSubtle,
    borderRadius: 3,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 3,
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 11,
    gap: 8,
  },
  monthlyText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  dueText: {
    fontSize: 10.5,
    color: Colors.textMuted,
    marginTop: 1,
  },
  payBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.textPrimary,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 9,
    flexShrink: 0,
  },
  payBtnText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '600',
  },
});
