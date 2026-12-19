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
import { LoanItem, LoanType, PartnerId } from '../types';
import { PartnerVectorIcon } from './CustomIcons';
import { apiService } from '../services/apiService';

interface Props {
  visible: boolean;
  editingLoan?: LoanItem | null;
  onClose: () => void;
  onSaveLoan: (loan: LoanItem, isEditing: boolean) => void;
  onDeleteLoan?: (id: string) => void;
}

const PRESET_BANKS = ['Garanti BBVA', 'Akbank', 'Yapı Kredi', 'İş Bankası', 'Ziraat', 'QNB', 'Enpara'];
const LOAN_TYPES: { key: LoanType; label: string }[] = [
  { key: 'ihtiyac', label: 'İhtiyaç' },
  { key: 'konut', label: 'Konut' },
  { key: 'tasit', label: 'Taşıt' },
  { key: 'egitim', label: 'Eğitim' },
  { key: 'diger', label: 'Diğer' },
];

export const AddLoanModal: React.FC<Props> = ({
  visible,
  editingLoan,
  onClose,
  onSaveLoan,
  onDeleteLoan,
}) => {
  const isEditing = Boolean(editingLoan);

  const [bankName, setBankName] = useState('Garanti BBVA');
  const [loanName, setLoanName] = useState('');
  const [loanType, setLoanType] = useState<LoanType>('ihtiyac');
  const [owner, setOwner] = useState<PartnerId | 'joint'>('joint');
  const [principalAmount, setPrincipalAmount] = useState('');
  const [monthlyPayment, setMonthlyPayment] = useState('');
  const [totalInstallments, setTotalInstallments] = useState('12');
  const [paidInstallments, setPaidInstallments] = useState('0');
  const [interestRate, setInterestRate] = useState('3.50');
  const [dueDay, setDueDay] = useState('15');
  const [note, setNote] = useState('');
  const [ratesLoading, setRatesLoading] = useState(false);
  const [ratesNote, setRatesNote] = useState<string | null>(null);

  const handleFetchRates = async () => {
    setRatesLoading(true);
    setRatesNote(null);
    try {
      const data = await apiService.getInterestRates();
      setInterestRate(data.referenceRate.toFixed(2));
      setRatesNote(
        `${data.source === 'tcmb' ? 'TCMB' : 'Son bilinen'} referans oran (${data.effectiveDate}) · Düzenlenebilir`
      );
    } catch {
      setRatesNote('Oran alınamadı, elle girebilirsiniz.');
    } finally {
      setRatesLoading(false);
    }
  };

  useEffect(() => {
    if (visible && editingLoan) {
      setBankName(editingLoan.bankName);
      setLoanName(editingLoan.loanName);
      setLoanType(editingLoan.loanType);
      setOwner(editingLoan.owner);
      setPrincipalAmount(String(editingLoan.principalAmount || ''));
      setMonthlyPayment(String(editingLoan.monthlyPayment));
      setTotalInstallments(String(editingLoan.totalInstallments));
      setPaidInstallments(String(editingLoan.paidInstallments));
      setInterestRate(String(editingLoan.interestRateMonthly || ''));
      setDueDay(String(editingLoan.dueDay || 15));
      setNote(editingLoan.note || '');
    } else if (visible && !editingLoan) {
      setBankName('Garanti BBVA');
      setLoanName('');
      setLoanType('ihtiyac');
      setOwner('joint');
      setPrincipalAmount('');
      setMonthlyPayment('');
      setTotalInstallments('12');
      setPaidInstallments('0');
      setInterestRate('3.50');
      setDueDay('15');
      setNote('');
    }
  }, [visible, editingLoan]);

  const handleSave = () => {
    const numMonthly = parseFloat(monthlyPayment.replace(/,/g, '.'));
    const numPrincipal = parseFloat((principalAmount || '0').replace(/,/g, '.'));
    const numTotal = Math.max(1, parseInt(totalInstallments, 10) || 12);
    const numPaid = Math.min(numTotal, Math.max(0, parseInt(paidInstallments, 10) || 0));
    const numRate = parseFloat((interestRate || '0').replace(/,/g, '.'));
    const numDue = Math.min(31, Math.max(1, parseInt(dueDay, 10) || 15));

    if (!bankName.trim()) {
      Alert.alert('Eksik Bilgi', 'Lütfen banka adını girin.');
      return;
    }
    if (isNaN(numMonthly) || numMonthly <= 0) {
      Alert.alert('Eksik Bilgi', 'Lütfen geçerli bir aylık taksit tutarı girin.');
      return;
    }

    const remainingInstallments = Math.max(0, numTotal - numPaid);

    const payload: LoanItem = {
      id: editingLoan ? editingLoan.id : `loan-${Date.now()}`,
      bankName: bankName.trim(),
      loanName: loanName.trim() || `${LOAN_TYPES.find((t) => t.key === loanType)?.label || 'İhtiyaç'} Kredisi`,
      loanType,
      owner,
      principalAmount: isNaN(numPrincipal) ? 0 : numPrincipal,
      monthlyPayment: numMonthly,
      totalInstallments: numTotal,
      paidInstallments: numPaid,
      remainingInstallments,
      remainingTotal: remainingInstallments * numMonthly,
      interestRateMonthly: isNaN(numRate) ? 0 : numRate,
      dueDay: numDue,
      startDate: editingLoan ? editingLoan.startDate : new Date().toISOString().split('T')[0],
      note: note.trim() || undefined,
    };

    onSaveLoan(payload, isEditing);
    onClose();
  };

  const handleDelete = () => {
    if (!editingLoan || !onDeleteLoan) return;
    Alert.alert('Krediyi Sil', `"${editingLoan.bankName} - ${editingLoan.loanName}" silinecek.`, [
      { text: 'İptal', style: 'cancel' },
      {
        text: 'Sil',
        style: 'destructive',
        onPress: () => {
          onDeleteLoan(editingLoan.id);
          onClose();
        },
      },
    ]);
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>{isEditing ? 'Krediyi Düzenle' : 'Yeni Kredi Ekle'}</Text>
          <View style={styles.headerRight}>
            {isEditing && onDeleteLoan && (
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
            <Text style={styles.fieldLabel}>Kredi Türü</Text>
            <View style={styles.pillsRow}>
              {LOAN_TYPES.map((t) => (
                <TouchableOpacity
                  key={t.key}
                  style={[styles.pill, loanType === t.key && styles.pillActive]}
                  onPress={() => setLoanType(t.key)}
                >
                  <Text style={[styles.pillText, loanType === t.key && styles.pillTextActive]}>{t.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={styles.fieldBox}>
            <Text style={styles.fieldLabel}>Kredi Adı / Açıklama</Text>
            <TextInput
              style={styles.textInput}
              value={loanName}
              onChangeText={setLoanName}
              placeholder="Örn: Ev Tadilat Kredisi, Araç Kredisi"
              placeholderTextColor={Colors.textMuted}
            />
          </View>

          <View style={styles.fieldBox}>
            <Text style={styles.fieldLabel}>Kredi Sahibi</Text>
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
              <Text style={styles.fieldLabel}>Aylık Taksit (₺)</Text>
              <TextInput
                style={[styles.textInput, { marginTop: 4 }]}
                value={monthlyPayment}
                onChangeText={setMonthlyPayment}
                placeholder="Örn: 8500"
                keyboardType="decimal-pad"
                placeholderTextColor={Colors.textMuted}
              />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.fieldLabel}>Toplam Anapara (₺)</Text>
              <TextInput
                style={[styles.textInput, { marginTop: 4 }]}
                value={principalAmount}
                onChangeText={setPrincipalAmount}
                placeholder="Opsiyonel"
                keyboardType="decimal-pad"
                placeholderTextColor={Colors.textMuted}
              />
            </View>
          </View>

          <View style={styles.rowTwo}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.fieldLabel}>Toplam Vade (Ay)</Text>
              <TextInput
                style={[styles.textInput, { marginTop: 4 }]}
                value={totalInstallments}
                onChangeText={setTotalInstallments}
                placeholder="12"
                keyboardType="number-pad"
                placeholderTextColor={Colors.textMuted}
              />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.fieldLabel}>Ödenen Taksit</Text>
              <TextInput
                style={[styles.textInput, { marginTop: 4 }]}
                value={paidInstallments}
                onChangeText={setPaidInstallments}
                placeholder="0"
                keyboardType="number-pad"
                placeholderTextColor={Colors.textMuted}
              />
            </View>
          </View>

          <View style={styles.rowTwo}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <View style={styles.rateLabelRow}>
                <Text style={styles.fieldLabel}>Aylık Faiz (%)</Text>
                <TouchableOpacity
                  style={styles.fetchRateBtn}
                  onPress={handleFetchRates}
                  disabled={ratesLoading}
                  activeOpacity={0.7}
                >
                  {ratesLoading ? (
                    <ActivityIndicator size="small" color={Colors.textPrimary} />
                  ) : (
                    <Ionicons name="refresh-outline" size={12} color={Colors.textPrimary} />
                  )}
                  <Text style={styles.fetchRateBtnText}>TCMB</Text>
                </TouchableOpacity>
              </View>
              <TextInput
                style={[styles.textInput, { marginTop: 4 }]}
                value={interestRate}
                onChangeText={setInterestRate}
                placeholder="2.94"
                keyboardType="decimal-pad"
                placeholderTextColor={Colors.textMuted}
              />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.fieldLabel}>Ödeme Günü (1-31)</Text>
              <TextInput
                style={[styles.textInput, { marginTop: 4 }]}
                value={dueDay}
                onChangeText={setDueDay}
                placeholder="15"
                keyboardType="number-pad"
                maxLength={2}
                placeholderTextColor={Colors.textMuted}
              />
            </View>
          </View>
          {ratesNote && <Text style={styles.rateHintText}>{ratesNote}</Text>}

          <View style={styles.fieldBox}>
            <Text style={styles.fieldLabel}>Not (Opsiyonel)</Text>
            <TextInput
              style={styles.textInput}
              value={note}
              onChangeText={setNote}
              placeholder="İsteğe bağlı açıklama..."
              placeholderTextColor={Colors.textMuted}
            />
          </View>
        </ScrollView>

        <View style={styles.bottomBar}>
          <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
            <Ionicons name="checkmark" size={16} color="#FFFFFF" />
            <Text style={styles.saveBtnText}>{isEditing ? 'Krediyi Güncelle' : 'Krediyi Kaydet'}</Text>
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
    gap: 4,
  },
  fetchRateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 7,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  fetchRateBtnText: {
    fontSize: 10.5,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  rateHintText: {
    fontSize: 10.5,
    color: Colors.textSecondary,
    marginTop: -6,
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
