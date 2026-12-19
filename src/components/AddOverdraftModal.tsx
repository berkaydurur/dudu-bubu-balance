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
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../constants/theme';
import { OverdraftAccount, PartnerId } from '../types';
import { PartnerVectorIcon } from './CustomIcons';
import { apiService } from '../services/apiService';

interface Props {
  visible: boolean;
  editingAccount?: OverdraftAccount | null;
  onClose: () => void;
  onSaveAccount: (account: OverdraftAccount, isEditing: boolean) => void;
  onDeleteAccount?: (id: string) => void;
}

const PRESET_BANKS = ['Garanti BBVA', 'Akbank', 'Yapı Kredi', 'İş Bankası', 'Enpara.com', 'QNB Finansbank', 'Ziraat'];

export const AddOverdraftModal: React.FC<Props> = ({
  visible,
  editingAccount,
  onClose,
  onSaveAccount,
  onDeleteAccount,
}) => {
  const isEditing = Boolean(editingAccount);

  const [bankName, setBankName] = useState('Garanti BBVA');
  const [accountName, setAccountName] = useState('Avans Hesap');
  const [owner, setOwner] = useState<PartnerId | 'joint'>('dudu');
  const [totalLimit, setTotalLimit] = useState('');
  const [usedAmount, setUsedAmount] = useState('');
  const [interestRate, setInterestRate] = useState('5.00');
  const [note, setNote] = useState('');
  const [ratesLoading, setRatesLoading] = useState(false);
  const [ratesNote, setRatesNote] = useState<string | null>(null);

  const handleFetchRates = async () => {
    setRatesLoading(true);
    setRatesNote(null);
    try {
      const data = await apiService.getInterestRates();
      setInterestRate(data.cashAdvance.contractual.toFixed(2));
      setRatesNote(
        `${data.source === 'tcmb' ? 'TCMB' : 'Son bilinen'} KMH tavanı (${data.effectiveDate}) · Düzenlenebilir`
      );
    } catch {
      setRatesNote('Oran alınamadı, elle girebilirsiniz.');
    } finally {
      setRatesLoading(false);
    }
  };

  useEffect(() => {
    if (visible && editingAccount) {
      setBankName(editingAccount.bankName);
      setAccountName(editingAccount.accountName);
      setOwner(editingAccount.owner);
      setTotalLimit(String(editingAccount.totalLimit));
      setUsedAmount(String(editingAccount.usedAmount));
      setInterestRate(String(editingAccount.interestRateMonthly || 5));
      setNote(editingAccount.note || '');
    } else if (visible && !editingAccount) {
      setBankName('Garanti BBVA');
      setAccountName('Avans Hesap');
      setOwner('dudu');
      setTotalLimit('');
      setUsedAmount('');
      setInterestRate('5.00');
      setNote('');
    }
  }, [visible, editingAccount]);

  const handleSave = () => {
    const numLimit = parseFloat(totalLimit.replace(/,/g, '.'));
    const numUsed = parseFloat((usedAmount || '0').replace(/,/g, '.'));
    const numRate = parseFloat((interestRate || '4.25').replace(/,/g, '.'));

    if (!bankName.trim()) {
      Alert.alert('Eksik Bilgi', 'Lütfen banka adını girin.');
      return;
    }
    if (isNaN(numLimit) || numLimit <= 0) {
      Alert.alert('Eksik Bilgi', 'Lütfen geçerli bir ek hesap limiti girin.');
      return;
    }

    const payload: OverdraftAccount = {
      id: editingAccount ? editingAccount.id : `kmh-${Date.now()}`,
      bankName: bankName.trim(),
      accountName: accountName.trim() || 'Ek Hesap (KMH)',
      owner,
      totalLimit: numLimit,
      usedAmount: isNaN(numUsed) ? 0 : Math.max(0, numUsed),
      availableLimit: Math.max(0, numLimit - (isNaN(numUsed) ? 0 : Math.max(0, numUsed))),
      interestRateMonthly: isNaN(numRate) ? 4.25 : numRate,
      note: note.trim() || undefined,
    };

    onSaveAccount(payload, isEditing);
    onClose();
  };

  const handleDelete = () => {
    if (!editingAccount || !onDeleteAccount) return;
    Alert.alert('Ek Hesabı Sil', `"${editingAccount.bankName} - ${editingAccount.accountName}" silinecek.`, [
      { text: 'İptal', style: 'cancel' },
      {
        text: 'Sil',
        style: 'destructive',
        onPress: () => {
          onDeleteAccount(editingAccount.id);
          onClose();
        },
      },
    ]);
  };

  const previewUsed = parseFloat((usedAmount || '0').replace(/,/g, '.')) || 0;
  const previewRate = parseFloat((interestRate || '4.25').replace(/,/g, '.')) || 4.25;
  const previewMonthlyInterest = previewUsed * (previewRate / 100) * 1.3;

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>{isEditing ? 'Ek Hesabı Düzenle' : 'Yeni Ek Hesap (KMH)'}</Text>
          <View style={styles.headerRight}>
            {isEditing && onDeleteAccount && (
              <TouchableOpacity onPress={handleDelete} style={styles.deleteBtn}>
                <Ionicons name="trash-outline" size={18} color={Colors.expense} />
              </TouchableOpacity>
            )}
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={20} color={Colors.textPrimary} />
            </TouchableOpacity>
          </View>
        </View>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
          <View style={styles.fieldBox}>
            <Text style={styles.fieldLabel}>Banka</Text>
            <View style={styles.pillsRow}>
              {PRESET_BANKS.map((b) => (
                <TouchableOpacity
                  key={b}
                  style={[styles.pill, bankName === b && styles.pillActive]}
                  onPress={() => setBankName(b)}
                >
                  <Text style={[styles.pillText, bankName === b && styles.pillTextActive]}>{b}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <TextInput
              style={styles.textInput}
              value={bankName}
              onChangeText={setBankName}
              placeholder="Banka adı"
              placeholderTextColor={Colors.textMuted}
            />
          </View>

          <View style={styles.fieldBox}>
            <Text style={styles.fieldLabel}>Hesap Adı</Text>
            <TextInput
              style={styles.textInput}
              value={accountName}
              onChangeText={setAccountName}
              placeholder="Örn: Avans Hesap, Artı Para, Ek Para"
              placeholderTextColor={Colors.textMuted}
            />
          </View>

          <View style={styles.fieldBox}>
            <Text style={styles.fieldLabel}>Hesap Sahibi</Text>
            <View style={styles.ownerRow}>
              {(
                [
                  { key: 'dudu', label: 'Berkay' },
                  { key: 'bubu', label: 'Sultan' },
                  { key: 'joint', label: 'Ortak' },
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

          <View style={styles.rowTwo}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.fieldLabel}>Toplam Limit (₺)</Text>
              <TextInput
                style={[styles.textInput, { marginTop: 4 }]}
                value={totalLimit}
                onChangeText={setTotalLimit}
                placeholder="Örn: 50000"
                keyboardType="decimal-pad"
                placeholderTextColor={Colors.textMuted}
              />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.fieldLabel}>Kullanılan Eksi (₺)</Text>
              <TextInput
                style={[styles.textInput, { marginTop: 4 }]}
                value={usedAmount}
                onChangeText={setUsedAmount}
                placeholder="Örn: 12000"
                keyboardType="decimal-pad"
                placeholderTextColor={Colors.textMuted}
              />
            </View>
          </View>

          <View style={styles.fieldBox}>
            <View style={styles.rateLabelRow}>
              <Text style={styles.fieldLabel}>Aylık Akdi Faiz Oranı (%)</Text>
              <TouchableOpacity
                style={styles.fetchRateBtn}
                onPress={handleFetchRates}
                disabled={ratesLoading}
                activeOpacity={0.7}
              >
                {ratesLoading ? (
                  <ActivityIndicator size="small" color={Colors.textPrimary} />
                ) : (
                  <Ionicons name="refresh-outline" size={13} color={Colors.textPrimary} />
                )}
                <Text style={styles.fetchRateBtnText}>Güncel Oranı Getir</Text>
              </TouchableOpacity>
            </View>
            <TextInput
              style={styles.textInput}
              value={interestRate}
              onChangeText={setInterestRate}
              placeholder="Örn: 4.08"
              keyboardType="decimal-pad"
              placeholderTextColor={Colors.textMuted}
            />
            {ratesNote && <Text style={styles.rateHintText}>{ratesNote}</Text>}
            {previewUsed > 0 && (
              <View style={styles.interestHintBox}>
                <Ionicons name="alert-circle-outline" size={14} color={Colors.interest} />
                <Text style={styles.interestHintText}>
                  KKDF (%15) + BSMV (%15) dahil tahmini aylık faiz:{' '}
                  {previewMonthlyInterest.toLocaleString('tr-TR', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}{' '}
                  ₺
                </Text>
              </View>
            )}
          </View>

          <View style={styles.fieldBox}>
            <Text style={styles.fieldLabel}>Not (Opsiyonel)</Text>
            <TextInput
              style={styles.textInput}
              value={note}
              onChangeText={setNote}
              placeholder="Örn: Maaş hesabı ek limiti"
              placeholderTextColor={Colors.textMuted}
            />
          </View>
        </ScrollView>

        <View style={styles.bottomBar}>
          <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
            <Ionicons name="checkmark" size={16} color="#FFFFFF" />
            <Text style={styles.saveBtnText}>{isEditing ? 'Güncelle' : 'Ek Hesabı Kaydet'}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: '100%',
    backgroundColor: Colors.background,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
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
  deleteBtn: {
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
    padding: 16,
    gap: 14,
    paddingBottom: 100,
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
  pillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  pill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  pillActive: {
    backgroundColor: Colors.textPrimary,
    borderColor: Colors.textPrimary,
  },
  pillText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  pillTextActive: {
    color: '#FFFFFF',
  },
  ownerRow: {
    flexDirection: 'row',
    gap: 8,
    width: '100%',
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
  },
  rowTwo: {
    flexDirection: 'row',
    gap: 8,
    width: '100%',
  },
  rateLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  fetchRateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  fetchRateBtnText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  rateHintText: {
    fontSize: 10.5,
    color: Colors.textSecondary,
  },
  interestHintBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FEF2F2',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  interestHintText: {
    fontSize: 11,
    color: Colors.interest,
    fontWeight: '600',
    flex: 1,
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: Colors.card,
    paddingHorizontal: 16,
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
