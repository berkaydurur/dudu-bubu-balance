import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Shadows } from '../constants/theme';
import { OverdraftAccount } from '../types';
import { formatCurrency } from '../services/budgetService';
import { PartnerVectorIcon } from './CustomIcons';

interface Props {
  accounts: OverdraftAccount[];
  onAddAccount: () => void;
  onSelectAccount: (account: OverdraftAccount) => void;
}

export const OverdraftSection: React.FC<Props> = ({
  accounts,
  onAddAccount,
  onSelectAccount,
}) => {
  const totalUsed = accounts.reduce((acc, a) => acc + a.usedAmount, 0);
  const totalInterestEst = accounts.reduce(
    (acc, a) => acc + a.usedAmount * ((a.interestRateMonthly || 4.25) / 100) * 1.3,
    0
  );

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <View style={styles.titleRow}>
            <Text style={styles.title}>Ek Hesaplar (KMH)</Text>
            <View style={styles.countBadge}>
              <Text style={styles.countBadgeText}>{accounts.length}</Text>
            </View>
          </View>
          {accounts.length > 0 && (
            <Text style={styles.subTitle}>
              Kullanılan: {formatCurrency(totalUsed)} • Aylık faiz tahmini: {formatCurrency(totalInterestEst)}
            </Text>
          )}
        </View>

        <TouchableOpacity style={styles.addBtn} onPress={onAddAccount} activeOpacity={0.7}>
          <Ionicons name="add-outline" size={16} color={Colors.textSecondary} />
          <Text style={styles.addBtnText}>Ek Hesap</Text>
        </TouchableOpacity>
      </View>

      {accounts.length === 0 ? (
        <TouchableOpacity style={styles.emptyCard} onPress={onAddAccount} activeOpacity={0.8}>
          <Ionicons name="wallet-outline" size={20} color={Colors.textMuted} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={styles.emptyTitle}>Henüz ek hesap eklenmedi</Text>
            <Text style={styles.emptySub}>Avans Hesap, Artı Para veya Ek Para limit ve faizlerini takip edin.</Text>
          </View>
        </TouchableOpacity>
      ) : (
        <View style={styles.list}>
          {accounts.map((acc) => {
            const pct = acc.totalLimit > 0
              ? Math.min(100, Math.round((acc.usedAmount / acc.totalLimit) * 100))
              : 0;
            const monthlyInterest =
              acc.usedAmount > 0
                ? acc.usedAmount * ((acc.interestRateMonthly || 4.25) / 100) * 1.3
                : 0;

            return (
              <TouchableOpacity
                key={acc.id}
                style={[styles.card, Shadows.soft]}
                activeOpacity={0.82}
                onPress={() => onSelectAccount(acc)}
              >
                <View style={styles.cardTopRow}>
                  <View style={{ flex: 1, minWidth: 0, marginRight: 8 }}>
                    <Text style={styles.bankName} numberOfLines={1}>{acc.bankName}</Text>
                    <Text style={styles.accName} numberOfLines={1}>{acc.accountName}</Text>
                  </View>

                  <View style={styles.ownerBadge}>
                    <PartnerVectorIcon partner={acc.owner} size={13} />
                    <Text style={styles.ownerText}>
                      {acc.owner === 'dudu' ? 'Berkay' : acc.owner === 'bubu' ? 'Sultan' : 'Ortak'}
                    </Text>
                  </View>
                </View>

                <View style={styles.amountsRow}>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={styles.metaLabel}>Kullanılan (Eksi)</Text>
                    <Text style={[styles.amountVal, acc.usedAmount > 0 && { color: Colors.interest }]}>
                      {formatCurrency(acc.usedAmount)}
                    </Text>
                  </View>
                  <View style={{ flex: 1, minWidth: 0, alignItems: 'flex-end' }}>
                    <Text style={styles.metaLabel}>Kalan Limit</Text>
                    <Text style={[styles.amountVal, { color: Colors.income }]}>
                      {formatCurrency(acc.availableLimit)}
                    </Text>
                  </View>
                </View>

                <View style={styles.barBg}>
                  <View
                    style={[
                      styles.barFill,
                      {
                        width: `${pct}%`,
                        backgroundColor: pct > 75 ? Colors.expense : pct > 40 ? Colors.interest : Colors.dudu.primary,
                      },
                    ]}
                  />
                </View>

                <View style={styles.footerRow}>
                  <Text style={styles.footerText}>
                    Limit: {formatCurrency(acc.totalLimit)} (%{pct})
                  </Text>
                  <Text style={styles.interestText}>
                    Tahmini Faiz: {formatCurrency(monthlyInterest)}/ay
                  </Text>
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
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  bankName: {
    fontSize: 13.5,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  accName: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 1,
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
  amountsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
    gap: 8,
  },
  metaLabel: {
    fontSize: 10,
    fontWeight: '500',
    color: Colors.textMuted,
  },
  amountVal: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginTop: 1,
  },
  barBg: {
    height: 5,
    backgroundColor: Colors.cardSubtle,
    borderRadius: 3,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 3,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
  },
  footerText: {
    fontSize: 10.5,
    color: Colors.textMuted,
    fontWeight: '500',
  },
  interestText: {
    fontSize: 10.5,
    color: Colors.interest,
    fontWeight: '600',
  },
});
