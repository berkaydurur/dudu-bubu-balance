import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, TextInput, Alert, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Shadows } from '../constants/theme';
import { CardItem, Transaction } from '../types';
import { exportTransactionsToCSV, formatCurrency } from '../services/budgetService';
import { DuduIcon, BubuIcon, PartnerVectorIcon, CoupleTrackIcon } from './CustomIcons';

interface Props {
  transactions: Transaction[];
  cards: CardItem[];
  onAddTransaction: () => void;
  onSelectTransaction?: (tx: Transaction) => void;
}

export const TransactionList: React.FC<Props> = ({
  transactions,
  cards,
  onAddTransaction,
  onSelectTransaction,
}) => {
  const [activeFilter, setActiveFilter] = useState<
    'all' | 'expense' | 'income' | 'interest' | 'recurring' | 'dudu' | 'bubu'
  >('all');
  const [searchQuery, setSearchQuery] = useState('');

  const getCardInfo = (cardId?: string) => {
    if (!cardId) return null;
    return cards.find((c) => c.id === cardId);
  };

  const filtered = transactions.filter((tx) => {
    if (activeFilter === 'expense' && tx.type !== 'expense') return false;
    if (activeFilter === 'income' && tx.type !== 'income') return false;
    if (activeFilter === 'interest' && !(tx.type === 'interest_fee' || tx.isInterestOrFee)) return false;
    if (activeFilter === 'recurring' && !tx.isRecurring) return false;
    if (activeFilter === 'dudu' && !(tx.paidBy === 'dudu' || tx.split.duduAmount > 0)) return false;
    if (activeFilter === 'bubu' && !(tx.paidBy === 'bubu' || tx.split.bubuAmount > 0)) return false;

    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      const inTitle = tx.title.toLowerCase().includes(q);
      const inNote = (tx.note || '').toLowerCase().includes(q);
      const inTags = (tx.tags || []).some((t) => t.toLowerCase().includes(q));
      if (!inTitle && !inNote && !inTags) return false;
    }

    return true;
  });

  const handleExportCSV = () => {
    if (filtered.length === 0) {
      Alert.alert('Bilgi', 'Dışa aktarılacak işlem bulunamadı.');
      return;
    }
    const csv = exportTransactionsToCSV(filtered);
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `dudu-bubu-harcamalar-${new Date().toISOString().split('T')[0]}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } else {
      Alert.alert('CSV Hazır', `${filtered.length} işlem CSV formatında hazırlandı.`);
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'market':
        return 'cart-outline';
      case 'dining':
        return 'restaurant-outline';
      case 'home_rent':
        return 'home-outline';
      case 'bills':
        return 'flash-outline';
      case 'transport':
        return 'car-outline';
      case 'shopping':
        return 'bag-handle-outline';
      case 'interest_fee':
        return 'alert-circle-outline';
      case 'savings':
        return 'sparkles-outline';
      case 'entertainment':
        return 'film-outline';
      case 'health':
        return 'medkit-outline';
      case 'travel':
        return 'airplane-outline';
      default:
        return 'wallet-outline';
    }
  };

  return (
    <View style={styles.container}>
      {/* Title & Action Buttons */}
      <View style={styles.headerRow}>
        <View style={styles.titleRow}>
          <Text style={styles.title}>İşlemler & Hareketler</Text>
          <View style={styles.countBadge}>
            <Text style={styles.countBadgeText}>{filtered.length}</Text>
          </View>
        </View>

        <View style={styles.headerActions}>
          <TouchableOpacity style={styles.csvBtn} onPress={handleExportCSV} activeOpacity={0.7}>
            <Ionicons name="download-outline" size={14} color={Colors.textSecondary} />
            <Text style={styles.csvBtnText}>CSV</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.addBtn} onPress={onAddTransaction} activeOpacity={0.7}>
            <Ionicons name="add-outline" size={16} color={Colors.textSecondary} />
            <Text style={styles.addBtnText}>Ekle</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Search / Tag Filter */}
      <View style={styles.searchBox}>
        <Ionicons name="search-outline" size={15} color={Colors.textMuted} />
        <TextInput
          style={styles.searchInput}
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="İşlem veya #etiket ara..."
          placeholderTextColor={Colors.textMuted}
        />
        {searchQuery ? (
          <TouchableOpacity onPress={() => setSearchQuery('')}>
            <Ionicons name="close-circle" size={15} color={Colors.textMuted} />
          </TouchableOpacity>
        ) : null}
      </View>

      {/* Filter Tabs Horizontal Scroll */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScroll}>
        <TouchableOpacity
          style={[styles.filterChip, activeFilter === 'all' && styles.filterChipActive]}
          onPress={() => setActiveFilter('all')}
        >
          <Text style={[styles.filterChipText, activeFilter === 'all' && styles.filterChipTextActive]}>
            Tümü
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.filterChip, activeFilter === 'recurring' && styles.filterChipActive]}
          onPress={() => setActiveFilter('recurring')}
        >
          <Ionicons
            name="repeat-outline"
            size={13}
            color={activeFilter === 'recurring' ? '#FFFFFF' : Colors.textSecondary}
          />
          <Text style={[styles.filterChipText, activeFilter === 'recurring' && styles.filterChipTextActive]}>
            Sabit
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.filterChip, activeFilter === 'interest' && styles.filterChipActiveRed]}
          onPress={() => setActiveFilter('interest')}
        >
          <Ionicons
            name="alert-circle-outline"
            size={13}
            color={activeFilter === 'interest' ? '#FFFFFF' : Colors.interest}
          />
          <Text style={[styles.filterChipText, activeFilter === 'interest' && styles.filterChipTextActive]}>
            Faiz & Masraf
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.filterChip, activeFilter === 'expense' && styles.filterChipActive]}
          onPress={() => setActiveFilter('expense')}
        >
          <Text style={[styles.filterChipText, activeFilter === 'expense' && styles.filterChipTextActive]}>
            Giderler
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.filterChip, activeFilter === 'income' && styles.filterChipActive]}
          onPress={() => setActiveFilter('income')}
        >
          <Text style={[styles.filterChipText, activeFilter === 'income' && styles.filterChipTextActive]}>
            Gelirler
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.filterChip, activeFilter === 'dudu' && styles.filterChipActive]}
          onPress={() => setActiveFilter('dudu')}
        >
          <DuduIcon size={14} />
          <Text style={[styles.filterChipText, activeFilter === 'dudu' && styles.filterChipTextActive]}>
            Berkay
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.filterChip, activeFilter === 'bubu' && styles.filterChipActive]}
          onPress={() => setActiveFilter('bubu')}
        >
          <BubuIcon size={14} />
          <Text style={[styles.filterChipText, activeFilter === 'bubu' && styles.filterChipTextActive]}>
            Sultan
          </Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Transactions List */}
      <View style={styles.listContainer}>
        {filtered.length === 0 ? (
          <View style={styles.emptyContainer}>
            <CoupleTrackIcon size={40} />
            <Text style={styles.emptyTitle}>Bu filtrede kayıt bulunmuyor</Text>
            <Text style={styles.emptySub}>Yeni işlem ekleyebilir veya banka ekstresi tarayabilirsiniz.</Text>
          </View>
        ) : (
          filtered.map((tx) => {
            const card = getCardInfo(tx.cardId);
            const isInterest = tx.type === 'interest_fee' || tx.isInterestOrFee;
            const isIncome = tx.type === 'income';
            const isSavings = tx.type === 'savings';
            const hasInstallments = (tx.installmentCount || 1) > 1;

            return (
              <TouchableOpacity
                key={tx.id}
                style={[styles.itemCard, Shadows.soft]}
                activeOpacity={0.78}
                onPress={() => onSelectTransaction?.(tx)}
              >
                <View style={styles.itemLeft}>
                  <View
                    style={[
                      styles.iconWrapper,
                      isInterest
                        ? styles.iconWrapperRed
                        : isIncome
                        ? styles.iconWrapperGreen
                        : isSavings
                        ? styles.iconWrapperGold
                        : styles.iconWrapperDefault,
                    ]}
                  >
                    <Ionicons
                      name={getCategoryIcon(tx.category) as any}
                      size={17}
                      color={
                        isInterest
                          ? Colors.interest
                          : isIncome
                          ? Colors.income
                          : isSavings
                          ? Colors.couple.gold
                          : Colors.textSecondary
                      }
                    />
                  </View>

                  <View style={styles.itemTextContainer}>
                    <View style={styles.titleRow}>
                      <Text style={styles.itemTitle} numberOfLines={1}>
                        {tx.title}
                      </Text>
                      {isInterest && (
                        <View style={styles.interestTag}>
                          <Text style={styles.interestTagText}>FAİZ</Text>
                        </View>
                      )}
                      {hasInstallments && (
                        <View style={styles.installmentTag}>
                          <Text style={styles.installmentTagText}>
                            {tx.installmentIndex}/{tx.installmentCount}
                          </Text>
                        </View>
                      )}
                      {tx.isRecurring && (
                        <View style={styles.recurringTag}>
                          <Ionicons name="repeat" size={9} color={Colors.textSecondary} />
                        </View>
                      )}
                    </View>

                    <View style={styles.metaRow}>
                      <Text style={styles.dateText}>{tx.date}</Text>
                      <Text style={styles.dotSeparator}>•</Text>

                      <View style={styles.payerBadge}>
                        <PartnerVectorIcon partner={tx.paidBy} size={12} />
                        <Text style={styles.payerBadgeText}>
                          {tx.paidBy === 'dudu'
                            ? 'Berkay'
                            : tx.paidBy === 'bubu'
                            ? 'Sultan'
                            : 'Ortak'}
                        </Text>
                      </View>

                      {card && (
                        <>
                          <Text style={styles.dotSeparator}>•</Text>
                          <View style={styles.cardMetaBadge}>
                            <Ionicons name="card-outline" size={11} color={Colors.textMuted} />
                            <Text style={styles.cardNameText} numberOfLines={1}>
                              {card.bankName.split(' ')[0]}
                            </Text>
                          </View>
                        </>
                      )}
                    </View>

                    {tx.tags && tx.tags.length > 0 && (
                      <View style={styles.tagsRow}>
                        {tx.tags.map((tg) => (
                          <Text key={tg} style={styles.tagMiniText}>
                            {tg}
                          </Text>
                        ))}
                      </View>
                    )}

                    {tx.note ? (
                      <Text style={styles.noteText} numberOfLines={1}>
                        {tx.note}
                      </Text>
                    ) : null}
                  </View>
                </View>

                {/* Amount & Split */}
                <View style={styles.itemRight}>
                  <Text
                    style={[
                      styles.amountText,
                      isIncome
                        ? { color: Colors.income }
                        : isInterest
                        ? { color: Colors.interest }
                        : { color: Colors.textPrimary },
                    ]}
                  >
                    {isIncome ? '+' : '-'} {formatCurrency(tx.amount)}
                  </Text>

                  {tx.split && tx.type === 'expense' && (
                    <Text style={styles.splitSubText}>
                      {tx.split.type === 'equal'
                        ? '50/50 Eşit'
                        : tx.split.type === 'dudu_100'
                        ? 'Berkay %100'
                        : tx.split.type === 'bubu_100'
                        ? 'Sultan %100'
                        : 'Özel Oran'}
                    </Text>
                  )}
                </View>
              </TouchableOpacity>
            );
          })
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginTop: 22,
    paddingHorizontal: 16,
    paddingBottom: 24,
    width: '100%',
    maxWidth: '100%',
    overflow: 'hidden',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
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
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  csvBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  csvBtnText: {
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
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 7,
    marginBottom: 10,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 12.5,
    color: Colors.textPrimary,
  },
  filterScroll: {
    gap: 8,
    paddingVertical: 2,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 5,
  },
  filterChipActive: {
    backgroundColor: Colors.textPrimary,
    borderColor: Colors.textPrimary,
  },
  filterChipActiveRed: {
    backgroundColor: Colors.interest,
    borderColor: Colors.interest,
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  filterChipTextActive: {
    color: '#FFFFFF',
  },
  listContainer: {
    marginTop: 12,
    gap: 8,
  },
  itemCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderRadius: 14,
    padding: 13,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  itemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 10,
  },
  iconWrapper: {
    width: 38,
    height: 38,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  iconWrapperDefault: {
    backgroundColor: Colors.cardSubtle,
  },
  iconWrapperRed: {
    backgroundColor: '#FEF2F2',
  },
  iconWrapperGreen: {
    backgroundColor: '#ECFDF5',
  },
  iconWrapperGold: {
    backgroundColor: '#FEF3C7',
  },
  itemTextContainer: {
    flex: 1,
  },
  itemTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  interestTag: {
    backgroundColor: '#FEF2F2',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  interestTagText: {
    fontSize: 9,
    fontWeight: '700',
    color: Colors.interest,
  },
  installmentTag: {
    backgroundColor: Colors.cardSubtle,
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  installmentTagText: {
    fontSize: 9,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  recurringTag: {
    backgroundColor: Colors.cardSubtle,
    padding: 3,
    borderRadius: 4,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  dateText: {
    fontSize: 10.5,
    color: Colors.textMuted,
    fontWeight: '500',
  },
  dotSeparator: {
    fontSize: 10,
    color: Colors.textMuted,
    marginHorizontal: 5,
  },
  payerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  payerBadgeText: {
    fontSize: 10.5,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  cardMetaBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  cardNameText: {
    fontSize: 10.5,
    color: Colors.textMuted,
    fontWeight: '500',
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 5,
    marginTop: 4,
  },
  tagMiniText: {
    fontSize: 10,
    fontWeight: '600',
    color: Colors.textSecondary,
    backgroundColor: Colors.cardMuted,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
  },
  noteText: {
    fontSize: 10.5,
    color: Colors.textMuted,
    marginTop: 3,
  },
  itemRight: {
    alignItems: 'flex-end',
  },
  amountText: {
    fontSize: 13,
    fontWeight: '700',
  },
  splitSubText: {
    fontSize: 10,
    color: Colors.textMuted,
    fontWeight: '500',
    marginTop: 2,
  },
  emptyContainer: {
    padding: 28,
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  emptyTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginTop: 10,
  },
  emptySub: {
    fontSize: 11.5,
    color: Colors.textMuted,
    marginTop: 4,
    textAlign: 'center',
  },
});
