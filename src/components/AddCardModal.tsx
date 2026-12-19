import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Modal,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../constants/theme';
import { BankType, CardItem, PartnerId } from '../types';
import { BankVectorIcon, PartnerVectorIcon } from './CustomIcons';

interface Props {
  visible: boolean;
  onClose: () => void;
  onAddCard: (card: CardItem) => void;
}

export const AddCardModal: React.FC<Props> = ({ visible, onClose, onAddCard }) => {
  const [bank, setBank] = useState<BankType>('garanti');
  const [cardName, setCardName] = useState('');
  const [owner, setOwner] = useState<PartnerId | 'joint'>('dudu');
  const [last4, setLast4] = useState('');
  const [limit, setLimit] = useState('');
  const [debt, setDebt] = useState('');
  const [statementDay, setStatementDay] = useState('15');
  const [dueDay, setDueDay] = useState('25');
  const [interestRate, setInterestRate] = useState('4.25');

  const banksList: { key: BankType; name: string; color: string; accent: string }[] = [
    { key: 'garanti', name: 'Garanti BBVA', color: '#065F46', accent: '#059669' },
    { key: 'akbank', name: 'Akbank', color: '#991B1B', accent: '#DC2626' },
    { key: 'yapikredi', name: 'Yapı Kredi', color: '#1E3A8A', accent: '#2563EB' },
    { key: 'isbank', name: 'İş Bankası', color: '#0F172A', accent: '#1E293B' },
    { key: 'enpara', name: 'Enpara.com', color: '#4C1D95', accent: '#7C3AED' },
    { key: 'qnb', name: 'QNB Finansbank', color: '#3B0764', accent: '#6D28D9' },
    { key: 'ziraat', name: 'Ziraat Bankası', color: '#7F1D1D', accent: '#991B1B' },
  ];

  const handleSave = () => {
    const numLimit = parseFloat(limit.replace(/,/g, '.'));
    const numDebt = parseFloat(debt.replace(/,/g, '.') || '0');
    if (!last4 || last4.length < 4) {
      Alert.alert('Eksik Bilgi', 'Lütfen kartın son 4 hanesini girin.');
      return;
    }
    if (isNaN(numLimit) || numLimit <= 0) {
      Alert.alert('Eksik Bilgi', 'Lütfen geçerli bir limit girin.');
      return;
    }

    const selectedBankInfo = banksList.find((b) => b.key === bank) || banksList[0];

    const newCard: CardItem = {
      id: `card-${Date.now()}`,
      bank,
      bankName: selectedBankInfo.name,
      cardName: cardName.trim() || `${selectedBankInfo.name} Kart`,
      cardType: 'credit',
      owner,
      cardNumberLast4: last4.slice(-4),
      totalLimit: numLimit,
      currentDebt: numDebt,
      availableLimit: Math.max(0, numLimit - numDebt),
      statementDay: parseInt(statementDay, 10) || 15,
      dueDay: parseInt(dueDay, 10) || 25,
      interestRateMonthly: parseFloat(interestRate) || 4.25,
      minimumPaymentRate: 20,
      color: selectedBankInfo.color,
      accentColor: selectedBankInfo.accent,
    };

    onAddCard(newCard);
    onClose();
    setCardName('');
    setLast4('');
    setLimit('');
    setDebt('');
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Yeni Kart Tanımla</Text>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <Ionicons name="close" size={20} color={Colors.textPrimary} />
          </TouchableOpacity>
        </View>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
          {/* Bank Selection */}
          <View style={styles.fieldBox}>
            <Text style={styles.fieldLabel}>Banka Seçimi</Text>
            <View style={styles.banksGrid}>
              {banksList.map((b) => (
                <TouchableOpacity
                  key={b.key}
                  style={[
                    styles.bankCardItem,
                    bank === b.key && styles.bankCardItemActive,
                  ]}
                  onPress={() => setBank(b.key)}
                >
                  <BankVectorIcon bank={b.key} size={15} />
                  <Text
                    style={[
                      styles.bankItemText,
                      bank === b.key && styles.bankItemTextActive,
                    ]}
                  >
                    {b.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Card Owner */}
          <View style={styles.fieldBox}>
            <Text style={styles.fieldLabel}>Kart Sahibi</Text>
            <View style={styles.ownerRow}>
              {(
                [
                  { key: 'dudu', label: 'Berkay' },
                  { key: 'bubu', label: 'Sultan' },
                  { key: 'joint', label: 'Ortak Kart' },
                ] as { key: PartnerId | 'joint'; label: string }[]
              ).map((o) => (
                <TouchableOpacity
                  key={o.key}
                  style={[styles.ownerBtn, owner === o.key && styles.ownerBtnActive]}
                  onPress={() => setOwner(o.key)}
                >
                  <PartnerVectorIcon partner={o.key} size={14} />
                  <Text style={[styles.ownerBtnText, owner === o.key && styles.ownerBtnTextActive]}>
                    {o.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Card Name */}
          <View style={styles.fieldBox}>
            <Text style={styles.fieldLabel}>Kart Adı / Modeli</Text>
            <TextInput
              style={styles.textInput}
              value={cardName}
              onChangeText={setCardName}
              placeholder="Örn: Bonus Platinum, Axess, World Gold"
              placeholderTextColor={Colors.textMuted}
            />
          </View>

          {/* Last 4 digits */}
          <View style={styles.fieldBox}>
            <Text style={styles.fieldLabel}>Kartın Son 4 Hanesi</Text>
            <TextInput
              style={styles.textInput}
              value={last4}
              onChangeText={setLast4}
              placeholder="Örn: 4192"
              keyboardType="number-pad"
              maxLength={4}
              placeholderTextColor={Colors.textMuted}
            />
          </View>

          {/* Limits Row */}
          <View style={styles.rowTwo}>
            <View style={{ flex: 1 }}>
              <Text style={styles.fieldLabel}>Toplam Limit (₺)</Text>
              <TextInput
                style={styles.textInput}
                value={limit}
                onChangeText={setLimit}
                placeholder="Örn: 80000"
                keyboardType="decimal-pad"
                placeholderTextColor={Colors.textMuted}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.fieldLabel}>Güncel Borç (₺)</Text>
              <TextInput
                style={styles.textInput}
                value={debt}
                onChangeText={setDebt}
                placeholder="Örn: 15400"
                keyboardType="decimal-pad"
                placeholderTextColor={Colors.textMuted}
              />
            </View>
          </View>

          {/* Dates Row */}
          <View style={styles.rowTwo}>
            <View style={{ flex: 1 }}>
              <Text style={styles.fieldLabel}>Hesap Kesim Günü</Text>
              <TextInput
                style={styles.textInput}
                value={statementDay}
                onChangeText={setStatementDay}
                placeholder="Örn: 15"
                keyboardType="number-pad"
                placeholderTextColor={Colors.textMuted}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.fieldLabel}>Son Ödeme Günü</Text>
              <TextInput
                style={styles.textInput}
                value={dueDay}
                onChangeText={setDueDay}
                placeholder="Örn: 25"
                keyboardType="number-pad"
                placeholderTextColor={Colors.textMuted}
              />
            </View>
          </View>

          {/* Monthly Interest Rate */}
          <View style={styles.fieldBox}>
            <Text style={styles.fieldLabel}>Aylık Akdi Faiz Oranı (%)</Text>
            <TextInput
              style={styles.textInput}
              value={interestRate}
              onChangeText={setInterestRate}
              placeholder="Örn: 4.25"
              keyboardType="decimal-pad"
              placeholderTextColor={Colors.textMuted}
            />
          </View>
        </ScrollView>

        <View style={styles.bottomBar}>
          <TouchableOpacity style={styles.saveBtn} onPress={handleSave} activeOpacity={0.85}>
            <Ionicons name="checkmark" size={16} color="#FFFFFF" />
            <Text style={styles.saveBtnText}>Kartı Kaydet</Text>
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
  fieldBox: {
    gap: 6,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  banksGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  bankCardItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    paddingHorizontal: 11,
    paddingVertical: 8,
    gap: 6,
  },
  bankCardItemActive: {
    backgroundColor: Colors.textPrimary,
    borderColor: Colors.textPrimary,
  },
  bankItemText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  bankItemTextActive: {
    color: '#FFFFFF',
  },
  ownerRow: {
    flexDirection: 'row',
    gap: 8,
  },
  ownerBtn: {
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
  ownerBtnActive: {
    backgroundColor: Colors.textPrimary,
    borderColor: Colors.textPrimary,
  },
  ownerBtnText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  ownerBtnTextActive: {
    color: '#FFFFFF',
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
    marginTop: 4,
  },
  rowTwo: {
    flexDirection: 'row',
    gap: 8,
    width: '100%',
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
