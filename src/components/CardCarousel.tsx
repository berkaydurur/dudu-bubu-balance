import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Shadows } from '../constants/theme';
import { CardItem } from '../types';
import { formatCurrency } from '../services/budgetService';
import { PartnerVectorIcon } from './CustomIcons';

interface Props {
  cards: CardItem[];
  onSelectCard?: (card: CardItem) => void;
  onAddCard: () => void;
  onScanStatementForCard: (card: CardItem) => void;
}

export const CardCarousel: React.FC<Props> = ({
  cards,
  onSelectCard,
  onAddCard,
  onScanStatementForCard,
}) => {
  const getDueDaysRemaining = (dueDay: number): { text: string; isUrgent: boolean } => {
    const today = new Date();
    const currentDay = today.getDate();
    let days = dueDay - currentDay;
    if (days < 0) {
      days += 30;
    }
    if (days === 0) return { text: 'Bugün Son Gün', isUrgent: true };
    if (days <= 3) return { text: `${days} gün kaldı`, isUrgent: true };
    return { text: `${days} gün kaldı`, isUrgent: false };
  };

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <View style={styles.titleRow}>
          <Text style={styles.title}>Kartlar & Limitler</Text>
          <View style={styles.countBadge}>
            <Text style={styles.countBadgeText}>{cards.length}</Text>
          </View>
        </View>
        <TouchableOpacity style={styles.addBtn} onPress={onAddCard} activeOpacity={0.7}>
          <Ionicons name="add-outline" size={16} color={Colors.textSecondary} />
          <Text style={styles.addBtnText}>Kart Ekle</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {cards.map((card) => {
          const usedPercent = card.totalLimit > 0
            ? Math.min(100, Math.round((card.currentDebt / card.totalLimit) * 100))
            : 0;
          const dueStatus = getDueDaysRemaining(card.dueDay);
          const minPayment = (card.currentDebt * (card.minimumPaymentRate || 20)) / 100;

          return (
            <TouchableOpacity
              key={card.id}
              style={[
                styles.cardContainer,
                { backgroundColor: card.color || '#27272A' },
                Shadows.card,
              ]}
              activeOpacity={0.92}
              onPress={() => onSelectCard?.(card)}
            >
              {/* Top Row: Bank Name & Owner Badge */}
              <View style={styles.cardTopRow}>
                <View>
                  <Text style={styles.bankName}>{card.bankName}</Text>
                  <Text style={styles.cardName}>{card.cardName}</Text>
                </View>
                <View style={styles.ownerBadge}>
                  <PartnerVectorIcon partner={card.owner} size={14} />
                  <Text style={styles.ownerBadgeText}>
                    {card.owner === 'dudu' ? 'Berkay' : card.owner === 'bubu' ? 'Sultan' : 'Ortak'}
                  </Text>
                </View>
              </View>

              {/* Card Chip & Number */}
              <View style={styles.cardMiddleRow}>
                <View style={styles.chipGraphic}>
                  <View style={styles.chipLine} />
                  <View style={[styles.chipLine, { top: 9 }]} />
                </View>
                <Text style={styles.cardNumber}>•••• {card.cardNumberLast4}</Text>
                <Ionicons name="wifi-outline" size={16} color="rgba(255,255,255,0.6)" style={{ transform: [{ rotate: '90deg' }] }} />
              </View>

              {/* Limit & Debt Overview */}
              <View style={styles.limitsBlock}>
                <View style={styles.limitNumbersRow}>
                  <View>
                    <Text style={styles.limitLabel}>Dönem Borcu</Text>
                    <Text style={styles.debtAmount}>{formatCurrency(card.currentDebt)}</Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={styles.limitLabel}>Kalan Limit</Text>
                    <Text style={styles.availableAmount}>{formatCurrency(card.availableLimit)}</Text>
                  </View>
                </View>

                <View style={styles.utilizationBarBg}>
                  <View
                    style={[
                      styles.utilizationBarFill,
                      {
                        width: `${usedPercent}%`,
                        backgroundColor:
                          usedPercent > 80 ? '#F87171' : usedPercent > 50 ? '#FBBF24' : '#34D399',
                      },
                    ]}
                  />
                </View>
                <View style={styles.utilizationLabels}>
                  <Text style={styles.utilizationText}>Limit: {formatCurrency(card.totalLimit)}</Text>
                  <Text style={styles.utilizationText}>%{usedPercent} Kullanım</Text>
                </View>
              </View>

              {/* Bottom Details: Due Date & Scan Action */}
              <View style={styles.cardBottomRow}>
                <View style={styles.dueDateBadge}>
                  <Ionicons
                    name={dueStatus.isUrgent ? 'alert-circle-outline' : 'calendar-outline'}
                    size={13}
                    color={dueStatus.isUrgent ? '#FCA5A5' : 'rgba(255,255,255,0.85)'}
                  />
                  <Text
                    style={[
                      styles.dueDateText,
                      dueStatus.isUrgent && { color: '#FCA5A5', fontWeight: '700' },
                    ]}
                  >
                    Son Ödeme: Ayın {card.dueDay}'i ({dueStatus.text})
                  </Text>
                </View>

                <TouchableOpacity
                  style={styles.scanEkstreBtn}
                  onPress={() => onScanStatementForCard(card)}
                  activeOpacity={0.8}
                >
                  <Ionicons name="scan-outline" size={12} color="#FFFFFF" />
                  <Text style={styles.scanEkstreBtnText}>Ekstre</Text>
                </TouchableOpacity>
              </View>

              {/* Extra Financial Details Subtitle */}
              <View style={styles.interestFooter}>
                <Text style={styles.interestFooterText}>
                  Asgari: {formatCurrency(minPayment)} • Akdi Faiz: %{card.interestRateMonthly || 4.25}
                </Text>
              </View>
            </TouchableOpacity>
          );
        })}

        {/* Add Card Slot */}
        <TouchableOpacity
          style={styles.newCardSlot}
          onPress={onAddCard}
          activeOpacity={0.8}
        >
          <View style={styles.plusCircle}>
            <Ionicons name="add-outline" size={22} color={Colors.textPrimary} />
          </View>
          <Text style={styles.newCardSlotTitle}>Yeni Kart</Text>
          <Text style={styles.newCardSlotSub}>Limit tanımla</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginTop: 20,
    width: '100%',
    maxWidth: '100%',
    overflow: 'hidden',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  titleRow: {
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
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  addBtnText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  scrollContent: {
    paddingLeft: 20,
    paddingRight: 12,
    gap: 12,
  },
  cardContainer: {
    width: 280,
    borderRadius: 18,
    padding: 16,
    justifyContent: 'space-between',
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  bankName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.1,
  },
  cardName: {
    fontSize: 11,
    fontWeight: '500',
    color: 'rgba(255,255,255,0.7)',
    marginTop: 2,
  },
  ownerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.16)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
  },
  ownerBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  cardMiddleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 12,
    gap: 10,
  },
  chipGraphic: {
    width: 26,
    height: 18,
    backgroundColor: '#E5C158',
    borderRadius: 4,
    position: 'relative',
    overflow: 'hidden',
  },
  chipLine: {
    position: 'absolute',
    top: 5,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: 'rgba(0,0,0,0.2)',
  },
  cardNumber: {
    fontSize: 13,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.9)',
    letterSpacing: 1.5,
    flex: 1,
  },
  limitsBlock: {
    backgroundColor: 'rgba(0,0,0,0.2)',
    borderRadius: 12,
    padding: 10,
  },
  limitNumbersRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  limitLabel: {
    fontSize: 9.5,
    fontWeight: '500',
    color: 'rgba(255,255,255,0.65)',
  },
  debtAmount: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#FFFFFF',
    marginTop: 1,
  },
  availableAmount: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#A7F3D0',
    marginTop: 1,
  },
  utilizationBarBg: {
    height: 4,
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderRadius: 2,
    overflow: 'hidden',
  },
  utilizationBarFill: {
    height: '100%',
    borderRadius: 2,
  },
  utilizationLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 5,
  },
  utilizationText: {
    fontSize: 9.5,
    fontWeight: '500',
    color: 'rgba(255,255,255,0.65)',
  },
  cardBottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
  },
  dueDateBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  dueDateText: {
    fontSize: 10,
    fontWeight: '500',
    color: 'rgba(255,255,255,0.85)',
  },
  scanEkstreBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    gap: 4,
  },
  scanEkstreBtnText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  interestFooter: {
    marginTop: 6,
    paddingTop: 5,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.1)',
  },
  interestFooterText: {
    fontSize: 9.5,
    color: 'rgba(255,255,255,0.65)',
    fontWeight: '500',
  },
  newCardSlot: {
    width: 120,
    borderRadius: 18,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 14,
    marginRight: 10,
  },
  plusCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Colors.cardSubtle,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  newCardSlotTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textPrimary,
    textAlign: 'center',
  },
  newCardSlotSub: {
    fontSize: 10,
    color: Colors.textMuted,
    textAlign: 'center',
    marginTop: 2,
  },
});
