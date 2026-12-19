import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Modal,
  Alert,
  Switch,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../constants/theme';
import { CardItem, ExpenseCategory, PartnerId, SplitType, Transaction, TransactionType } from '../types';
import { PartnerVectorIcon } from './CustomIcons';

interface Props {
  visible: boolean;
  cards: CardItem[];
  editingTransaction?: Transaction | null;
  onClose: () => void;
  onAddTransaction: (transaction: Transaction) => void;
  onUpdateTransaction?: (transaction: Transaction) => void;
  onDeleteTransaction?: (id: string) => void;
}

const QUICK_TEMPLATES: {
  label: string;
  title: string;
  category: ExpenseCategory;
  icon: string;
  tag?: string;
}[] = [
  { label: 'Market', title: 'Market Alışverişi', category: 'market', icon: 'cart-outline' },
  { label: 'Kahve', title: 'Kahve Molası', category: 'dining', icon: 'cafe-outline' },
  { label: 'Akaryakıt', title: 'Akaryakıt', category: 'transport', icon: 'car-outline', tag: '#araba' },
  { label: 'Yemek', title: 'Dışarıda Yemek', category: 'dining', icon: 'restaurant-outline' },
  { label: 'Fatura', title: 'Fatura Ödemesi', category: 'bills', icon: 'flash-outline', tag: '#sabit' },
];

const SUGGESTED_TAGS = ['#tatil', '#ev', '#araba', '#hediye', '#sabit', '#acil'];
const INSTALLMENT_OPTIONS = [1, 2, 3, 6, 9, 12];

export const AddTransactionModal: React.FC<Props> = ({
  visible,
  cards,
  editingTransaction,
  onClose,
  onAddTransaction,
  onUpdateTransaction,
  onDeleteTransaction,
}) => {
  const isEditing = Boolean(editingTransaction);

  const [type, setType] = useState<TransactionType>('expense');
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [category, setCategory] = useState<ExpenseCategory>('market');
  const [paidBy, setPaidBy] = useState<PartnerId | 'joint'>('dudu');
  const [splitType, setSplitType] = useState<SplitType>('equal');
  const [cardId, setCardId] = useState<string>(cards[0]?.id || '');
  const [note, setNote] = useState('');
  const [interestType, setInterestType] = useState<string>('akdi_faiz');
  const [installmentCount, setInstallmentCount] = useState<number>(1);
  const [isRecurring, setIsRecurring] = useState<boolean>(false);
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState<string>('');

  useEffect(() => {
    if (visible && editingTransaction) {
      setType(editingTransaction.type);
      setTitle(editingTransaction.title);
      setAmount(String(editingTransaction.amount));
      setDate(editingTransaction.date);
      setCategory(editingTransaction.category);
      setPaidBy(editingTransaction.paidBy);
      setSplitType(editingTransaction.split?.type || 'equal');
      setCardId(editingTransaction.cardId || '');
      setNote(editingTransaction.note || '');
      setInstallmentCount(editingTransaction.installmentCount || 1);
      setIsRecurring(Boolean(editingTransaction.isRecurring));
      setTags(editingTransaction.tags || []);
    } else if (visible && !editingTransaction) {
      setType('expense');
      setTitle('');
      setAmount('');
      setDate(new Date().toISOString().split('T')[0]);
      setCategory('market');
      setPaidBy('dudu');
      setSplitType('equal');
      setCardId(cards[0]?.id || '');
      setNote('');
      setInstallmentCount(1);
      setIsRecurring(false);
      setTags([]);
      setTagInput('');
    }
  }, [visible, editingTransaction, cards]);

  const categories: { key: ExpenseCategory; label: string; icon: string }[] = [
    { key: 'market', label: 'Market', icon: 'cart-outline' },
    { key: 'dining', label: 'Yeme - İçme', icon: 'restaurant-outline' },
    { key: 'home_rent', label: 'Kira & Ev', icon: 'home-outline' },
    { key: 'bills', label: 'Faturalar', icon: 'flash-outline' },
    { key: 'transport', label: 'Ulaşım', icon: 'car-outline' },
    { key: 'shopping', label: 'Alışveriş', icon: 'bag-handle-outline' },
    { key: 'interest_fee', label: 'Faiz & Masraf', icon: 'alert-circle-outline' },
    { key: 'savings', label: 'Birikim', icon: 'sparkles-outline' },
    { key: 'entertainment', label: 'Eğlence', icon: 'film-outline' },
    { key: 'health', label: 'Sağlık', icon: 'medkit-outline' },
    { key: 'travel', label: 'Seyahat', icon: 'airplane-outline' },
  ];

  const handleToggleTag = (tag: string) => {
    const formatted = tag.startsWith('#') ? tag.toLowerCase() : `#${tag.toLowerCase()}`;
    setTags((prev) =>
      prev.includes(formatted) ? prev.filter((t) => t !== formatted) : [...prev, formatted]
    );
  };

  const handleAddCustomTag = () => {
    const clean = tagInput.trim().replace(/\s+/g, '-');
    if (!clean) return;
    handleToggleTag(clean);
    setTagInput('');
  };

  const handleSave = () => {
    const numAmount = parseFloat(amount.replace(/,/g, '.'));
    if (!title.trim()) {
      Alert.alert('Eksik Bilgi', 'Lütfen işlem başlığını girin.');
      return;
    }
    if (isNaN(numAmount) || numAmount <= 0) {
      Alert.alert('Eksik Bilgi', 'Lütfen geçerli bir tutar girin.');
      return;
    }

    let duduAmount = numAmount / 2;
    let bubuAmount = numAmount / 2;

    if (splitType === 'dudu_100') {
      duduAmount = numAmount;
      bubuAmount = 0;
    } else if (splitType === 'bubu_100') {
      duduAmount = 0;
      bubuAmount = numAmount;
    }

    const isInterest = type === 'interest_fee' || category === 'interest_fee';

    const txPayload: Transaction = {
      id: editingTransaction ? editingTransaction.id : `manual-${Date.now()}`,
      title: title.trim(),
      amount: numAmount,
      type: isInterest ? 'interest_fee' : type,
      category: isInterest ? 'interest_fee' : category,
      categoryLabel: isInterest ? 'Faiz & Finansal Masraf' : category,
      paidBy,
      split: {
        type: splitType,
        duduAmount,
        bubuAmount,
      },
      cardId: cardId || undefined,
      date: date.trim() || new Date().toISOString().split('T')[0],
      note: note.trim() || undefined,
      isRecurring,
      isInterestOrFee: isInterest,
      installmentCount: isEditing ? (editingTransaction?.installmentCount || 1) : installmentCount,
      installmentIndex: editingTransaction?.installmentIndex || 1,
      installmentGroupId: editingTransaction?.installmentGroupId,
      tags,
    };

    if (isEditing && onUpdateTransaction) {
      onUpdateTransaction(txPayload);
    } else {
      onAddTransaction(txPayload);
    }
    onClose();
  };

  const handleDelete = () => {
    if (!editingTransaction || !onDeleteTransaction) return;
    Alert.alert(
      'İşlemi Sil',
      `"${editingTransaction.title}" kaydı kalıcı olarak silinecek ve kart borcundan düşülecektir.`,
      [
        { text: 'İptal', style: 'cancel' },
        {
          text: 'Sil',
          style: 'destructive',
          onPress: () => {
            onDeleteTransaction(editingTransaction.id);
            onClose();
          },
        },
      ]
    );
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>
            {isEditing ? 'İşlemi Düzenle' : 'Yeni İşlem Ekle'}
          </Text>
          <View style={styles.headerRight}>
            {isEditing && onDeleteTransaction && (
              <TouchableOpacity onPress={handleDelete} style={styles.deleteIconBtn}>
                <Ionicons name="trash-outline" size={18} color={Colors.expense} />
              </TouchableOpacity>
            )}
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={20} color={Colors.textPrimary} />
            </TouchableOpacity>
          </View>
        </View>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
          {/* Quick Templates (only when adding) */}
          {!isEditing && (
            <View style={styles.fieldBox}>
              <Text style={styles.fieldLabel}>Hızlı Şablonlar</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.templateScroll}>
                {QUICK_TEMPLATES.map((tpl) => (
                  <TouchableOpacity
                    key={tpl.label}
                    style={styles.templateChip}
                    onPress={() => {
                      setType('expense');
                      setTitle(tpl.title);
                      setCategory(tpl.category);
                      if (tpl.tag && !tags.includes(tpl.tag)) {
                        setTags((prev) => [...prev, tpl.tag!]);
                      }
                      if (tpl.label === 'Fatura') setIsRecurring(true);
                    }}
                  >
                    <Ionicons name={tpl.icon as any} size={13} color={Colors.textPrimary} />
                    <Text style={styles.templateChipText}>{tpl.label}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}

          {/* Transaction Type Tabs */}
          <View style={styles.typeTabs}>
            {[
              { key: 'expense', label: 'Gider', icon: 'arrow-up-outline' },
              { key: 'income', label: 'Gelir', icon: 'arrow-down-outline' },
              { key: 'interest_fee', label: 'Faiz & Ek Gider', icon: 'alert-circle-outline' },
              { key: 'savings', label: 'Birikim', icon: 'sparkles-outline' },
            ].map((t) => {
              const isSelected = type === t.key;
              return (
                <TouchableOpacity
                  key={t.key}
                  style={[
                    styles.typeTab,
                    isSelected && styles.typeTabActive,
                    isSelected && t.key === 'interest_fee' && styles.typeTabActiveRed,
                  ]}
                  onPress={() => {
                    setType(t.key as TransactionType);
                    if (t.key === 'interest_fee') setCategory('interest_fee');
                    if (t.key === 'savings') setCategory('savings');
                  }}
                >
                  <Ionicons
                    name={t.icon as any}
                    size={13}
                    color={isSelected ? '#FFFFFF' : Colors.textSecondary}
                  />
                  <Text style={[styles.typeTabText, isSelected && styles.typeTabTextActive]}>
                    {t.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Amount Input */}
          <View style={styles.amountBox}>
            <Text style={styles.amountCurrency}>₺</Text>
            <TextInput
              style={styles.amountInput}
              value={amount}
              onChangeText={setAmount}
              placeholder="0,00"
              placeholderTextColor={Colors.textMuted}
              keyboardType="decimal-pad"
            />
          </View>

          {/* Title & Date Row */}
          <View style={styles.rowTwo}>
            <View style={{ flex: 2 }}>
              <Text style={styles.fieldLabel}>İşlem Başlığı</Text>
              <TextInput
                style={[styles.textInput, { marginTop: 4 }]}
                value={title}
                onChangeText={setTitle}
                placeholder={
                  type === 'interest_fee'
                    ? 'Örn: Akbank Akdi Faizi'
                    : 'Örn: Migros Market...'
                }
                placeholderTextColor={Colors.textMuted}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.fieldLabel}>Tarih</Text>
              <TextInput
                style={[styles.textInput, { marginTop: 4 }]}
                value={date}
                onChangeText={setDate}
                placeholder="YYYY-AA-GG"
                placeholderTextColor={Colors.textMuted}
              />
            </View>
          </View>

          {/* Special Interest Subtype */}
          {type === 'interest_fee' && (
            <View style={styles.fieldBox}>
              <Text style={styles.fieldLabel}>Faiz / Kesinti Türü</Text>
              <View style={styles.interestPills}>
                {[
                  { key: 'akdi_faiz', label: 'Akdi Faiz (%4.25)' },
                  { key: 'gecikme_faizi', label: 'Gecikme Faizi' },
                  { key: 'bsmv_kkdf', label: 'BSMV & KKDF Vergisi' },
                  { key: 'kart_aidati', label: 'Yıllık Kart Aidatı' },
                  { key: 'nakit_avans', label: 'Nakit Avans Masrafı' },
                ].map((item) => (
                  <TouchableOpacity
                    key={item.key}
                    style={[
                      styles.interestPill,
                      interestType === item.key && styles.interestPillActive,
                    ]}
                    onPress={() => {
                      setInterestType(item.key);
                      if (!title) setTitle(item.label);
                    }}
                  >
                    <Text
                      style={[
                        styles.interestPillText,
                        interestType === item.key && styles.interestPillTextActive,
                      ]}
                    >
                      {item.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}

          {/* Categories */}
          {type !== 'interest_fee' && (
            <View style={styles.fieldBox}>
              <Text style={styles.fieldLabel}>Kategori</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryScroll}>
                {categories.map((c) => (
                  <TouchableOpacity
                    key={c.key}
                    style={[
                      styles.categoryChip,
                      category === c.key && styles.categoryChipActive,
                    ]}
                    onPress={() => setCategory(c.key)}
                  >
                    <Ionicons
                      name={c.icon as any}
                      size={14}
                      color={category === c.key ? '#FFFFFF' : Colors.textPrimary}
                    />
                    <Text
                      style={[
                        styles.categoryChipText,
                        category === c.key && styles.categoryChipTextActive,
                      ]}
                    >
                      {c.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}

          {/* Installment Selector (for new expenses) */}
          {!isEditing && type === 'expense' && (
            <View style={styles.fieldBox}>
              <Text style={styles.fieldLabel}>Taksit Seçeneği</Text>
              <View style={styles.installmentRow}>
                {INSTALLMENT_OPTIONS.map((cnt) => (
                  <TouchableOpacity
                    key={cnt}
                    style={[
                      styles.installmentChip,
                      installmentCount === cnt && styles.installmentChipActive,
                    ]}
                    onPress={() => setInstallmentCount(cnt)}
                  >
                    <Text
                      style={[
                        styles.installmentChipText,
                        installmentCount === cnt && styles.installmentChipTextActive,
                      ]}
                    >
                      {cnt === 1 ? 'Tek Çekim' : `${cnt} Taksit`}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              {installmentCount > 1 && Number(amount) > 0 && (
                <Text style={styles.installmentInfo}>
                  Her ay {(parseFloat(amount.replace(/,/g, '.')) / installmentCount).toFixed(2)} ₺ olarak {installmentCount} aya bölünür.
                </Text>
              )}
            </View>
          )}

          {/* Recurring Expense Toggle */}
          <View style={styles.switchRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.fieldLabel}>Sabit / Tekrarlayan İşlem</Text>
              <Text style={styles.switchSub}>Kira, aidat, abonelik gibi düzenli giderler için</Text>
            </View>
            <Switch
              value={isRecurring}
              onValueChange={setIsRecurring}
              trackColor={{ false: Colors.border, true: Colors.textPrimary }}
              thumbColor="#FFFFFF"
            />
          </View>

          {/* Who Paid? */}
          <View style={styles.fieldBox}>
            <Text style={styles.fieldLabel}>Ödeyen</Text>
            <View style={styles.splitOptionsRow}>
              {(
                [
                  { key: 'dudu', label: 'Berkay' },
                  { key: 'bubu', label: 'Sultan' },
                  { key: 'joint', label: 'Ortak' },
                ] as { key: PartnerId | 'joint'; label: string }[]
              ).map((p) => (
                <TouchableOpacity
                  key={p.key}
                  style={[
                    styles.splitBtn,
                    paidBy === p.key && styles.splitBtnActive,
                  ]}
                  onPress={() => setPaidBy(p.key)}
                >
                  <PartnerVectorIcon partner={p.key} size={14} />
                  <Text
                    style={[
                      styles.splitBtnText,
                      paidBy === p.key && styles.splitBtnTextActive,
                    ]}
                  >
                    {p.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Split Ratio */}
          {type === 'expense' && (
            <View style={styles.fieldBox}>
              <Text style={styles.fieldLabel}>Paylaşım Oranı</Text>
              <View style={styles.splitOptionsRow}>
                {[
                  { key: 'equal', label: '50 / 50 Eşit' },
                  { key: 'dudu_100', label: '%100 Berkay' },
                  { key: 'bubu_100', label: '%100 Sultan' },
                ].map((s) => (
                  <TouchableOpacity
                    key={s.key}
                    style={[
                      styles.splitBtn,
                      splitType === s.key && styles.splitBtnActive,
                    ]}
                    onPress={() => setSplitType(s.key as SplitType)}
                  >
                    <Text
                      style={[
                        styles.splitBtnText,
                        splitType === s.key && styles.splitBtnTextActive,
                      ]}
                    >
                      {s.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}

          {/* Linked Card */}
          {cards.length > 0 && (
            <View style={styles.fieldBox}>
              <Text style={styles.fieldLabel}>Kart Seçimi (Opsiyonel)</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.cardsRow}>
                <TouchableOpacity
                  style={[
                    styles.cardPickerItem,
                    !cardId && styles.cardPickerItemActive,
                  ]}
                  onPress={() => setCardId('')}
                >
                  <Ionicons name="cash-outline" size={14} color={Colors.textSecondary} />
                  <Text style={styles.cardPickerText}>Nakit / Hesap</Text>
                </TouchableOpacity>
                {cards.map((c) => (
                  <TouchableOpacity
                    key={c.id}
                    style={[
                      styles.cardPickerItem,
                      cardId === c.id && styles.cardPickerItemActive,
                    ]}
                    onPress={() => setCardId(c.id)}
                  >
                    <View style={[styles.cardDot, { backgroundColor: c.color }]} />
                    <Text style={styles.cardPickerText}>{c.bankName.split(' ')[0]}</Text>
                    <Text style={styles.cardPickerLast4}>•••• {c.cardNumberLast4}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}

          {/* Tags */}
          <View style={styles.fieldBox}>
            <Text style={styles.fieldLabel}>Etiketler</Text>
            <View style={styles.tagsWrap}>
              {SUGGESTED_TAGS.map((tg) => {
                const active = tags.includes(tg);
                return (
                  <TouchableOpacity
                    key={tg}
                    style={[styles.tagChip, active && styles.tagChipActive]}
                    onPress={() => handleToggleTag(tg)}
                  >
                    <Text style={[styles.tagChipText, active && styles.tagChipTextActive]}>
                      {tg}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <View style={styles.tagInputRow}>
              <TextInput
                style={[styles.textInput, { flex: 1 }]}
                value={tagInput}
                onChangeText={setTagInput}
                placeholder="Özel etiket ekle (ör. tadilat)"
                placeholderTextColor={Colors.textMuted}
                onSubmitEditing={handleAddCustomTag}
              />
              <TouchableOpacity style={styles.tagAddBtn} onPress={handleAddCustomTag}>
                <Ionicons name="add" size={16} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
          </View>

          {/* Note Input */}
          <View style={styles.fieldBox}>
            <Text style={styles.fieldLabel}>Not / Açıklama</Text>
            <TextInput
              style={styles.textInput}
              value={note}
              onChangeText={setNote}
              placeholder="İsteğe bağlı açıklama..."
              placeholderTextColor={Colors.textMuted}
            />
          </View>
        </ScrollView>

        {/* Bottom Save Button */}
        <View style={styles.bottomBar}>
          <TouchableOpacity style={styles.saveBtn} onPress={handleSave} activeOpacity={0.85}>
            <Ionicons name="checkmark" size={16} color="#FFFFFF" />
            <Text style={styles.saveBtnText}>
              {isEditing ? 'Değişiklikleri Kaydet' : 'İşlemi Kaydet'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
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
  headerTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  deleteIconBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: '#FEF2F2',
    justifyContent: 'center',
    alignItems: 'center',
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
    paddingBottom: 100,
  },
  templateScroll: {
    gap: 8,
    paddingVertical: 2,
  },
  templateChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.cardSubtle,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 10,
  },
  templateChipText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  typeTabs: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  typeTab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  typeTabActive: {
    backgroundColor: Colors.textPrimary,
    borderColor: Colors.textPrimary,
  },
  typeTabActiveRed: {
    backgroundColor: Colors.interest,
    borderColor: Colors.interest,
  },
  typeTabText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  typeTabTextActive: {
    color: '#FFFFFF',
  },
  amountBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  amountCurrency: {
    fontSize: 28,
    fontWeight: '700',
    color: Colors.textSecondary,
    marginRight: 8,
  },
  amountInput: {
    fontSize: 32,
    fontWeight: '800',
    color: Colors.textPrimary,
    minWidth: 80,
    flexShrink: 1,
  },
  rowTwo: {
    flexDirection: 'row',
    gap: 8,
    width: '100%',
  },
  fieldBox: {
    gap: 6,
    width: '100%',
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  textInput: {
    width: '100%',
    minWidth: 0,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 13,
    color: Colors.textPrimary,
  },
  interestPills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  interestPill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  interestPillActive: {
    backgroundColor: Colors.interest,
    borderColor: Colors.interest,
  },
  interestPillText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.interest,
  },
  interestPillTextActive: {
    color: '#FFFFFF',
  },
  categoryScroll: {
    gap: 8,
    paddingVertical: 2,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    gap: 6,
  },
  categoryChipActive: {
    backgroundColor: Colors.textPrimary,
    borderColor: Colors.textPrimary,
  },
  categoryChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  categoryChipTextActive: {
    color: '#FFFFFF',
  },
  installmentRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  installmentChip: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  installmentChipActive: {
    backgroundColor: Colors.textPrimary,
    borderColor: Colors.textPrimary,
  },
  installmentChipText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  installmentChipTextActive: {
    color: '#FFFFFF',
  },
  installmentInfo: {
    fontSize: 11,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.card,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  switchSub: {
    fontSize: 10.5,
    color: Colors.textMuted,
    marginTop: 2,
  },
  splitOptionsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  splitBtn: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingVertical: 10,
    borderRadius: 10,
  },
  splitBtnActive: {
    backgroundColor: Colors.textPrimary,
    borderColor: Colors.textPrimary,
  },
  splitBtnText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  splitBtnTextActive: {
    color: '#FFFFFF',
  },
  cardsRow: {
    gap: 8,
    paddingVertical: 2,
  },
  cardPickerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    gap: 6,
  },
  cardPickerItemActive: {
    borderColor: Colors.textPrimary,
    backgroundColor: Colors.cardSubtle,
  },
  cardDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  cardPickerText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  cardPickerLast4: {
    fontSize: 11,
    color: Colors.textMuted,
  },
  tagsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  tagChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  tagChipActive: {
    backgroundColor: Colors.textPrimary,
    borderColor: Colors.textPrimary,
  },
  tagChipText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  tagChipTextActive: {
    color: '#FFFFFF',
  },
  tagInputRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
    width: '100%',
  },
  tagAddBtn: {
    width: 42,
    flexShrink: 0,
    borderRadius: 12,
    backgroundColor: Colors.textPrimary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: Colors.card,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 24,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  saveBtn: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.textPrimary,
    paddingVertical: 13,
    borderRadius: 12,
    gap: 6,
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
});
