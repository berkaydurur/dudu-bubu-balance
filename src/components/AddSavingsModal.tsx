import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Modal,
  Alert,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../constants/theme';
import { PartnerId, SavingsGoal } from '../types';
import { MascotImages } from './DuduBubuMascots';
import { formatCurrency } from '../services/budgetService';
import { PartnerVectorIcon } from './CustomIcons';

interface Props {
  visible: boolean;
  goals: SavingsGoal[];
  selectedGoal?: SavingsGoal | null;
  onClose: () => void;
  onAddContribution: (goalId: string, amount: number, by: PartnerId | 'joint', note?: string) => void;
}

export const AddSavingsModal: React.FC<Props> = ({
  visible,
  goals,
  selectedGoal,
  onClose,
  onAddContribution,
}) => {
  const [goalId, setGoalId] = useState<string>(selectedGoal?.id || goals[0]?.id || '');
  const [amount, setAmount] = useState('');
  const [contributor, setContributor] = useState<PartnerId | 'joint'>('joint');
  const [note, setNote] = useState('');

  React.useEffect(() => {
    if (selectedGoal) {
      setGoalId(selectedGoal.id);
    }
  }, [selectedGoal]);

  const currentGoal = goals.find((g) => g.id === goalId) || goals[0];

  const handleSave = () => {
    const numAmount = parseFloat(amount.replace(/,/g, '.'));
    if (isNaN(numAmount) || numAmount <= 0) {
      Alert.alert('Eksik Bilgi', 'Lütfen geçerli bir birikim tutarı girin.');
      return;
    }
    if (!currentGoal) return;

    onAddContribution(currentGoal.id, numAmount, contributor, note.trim() || undefined);
    Alert.alert(
      'Birikim Eklendi',
      `${formatCurrency(numAmount)} "${currentGoal.title}" hedefine aktarıldı.`
    );
    onClose();
    setAmount('');
    setNote('');
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Kumbaraya Birikim Ekle</Text>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <Ionicons name="close" size={20} color={Colors.textPrimary} />
          </TouchableOpacity>
        </View>

        <View style={styles.content}>
          <View style={styles.mascotCelebration}>
            <Image source={MascotImages.saving} style={styles.mascotImg} />
            <Text style={styles.mascotText}>Düzenli birikim hedeflerinizi hızlandırır.</Text>
          </View>

          {/* Goal Selector */}
          <View style={styles.fieldBox}>
            <Text style={styles.fieldLabel}>Hedef Kumbara</Text>
            <View style={styles.goalsRow}>
              {goals.map((g) => (
                <TouchableOpacity
                  key={g.id}
                  style={[
                    styles.goalPill,
                    currentGoal?.id === g.id && styles.goalPillActive,
                  ]}
                  onPress={() => setGoalId(g.id)}
                >
                  <Ionicons
                    name={(g.icon as any) || 'sparkles-outline'}
                    size={15}
                    color={currentGoal?.id === g.id ? '#FFFFFF' : Colors.textSecondary}
                  />
                  <Text
                    style={[
                      styles.goalPillText,
                      currentGoal?.id === g.id && styles.goalPillTextActive,
                    ]}
                  >
                    {g.title}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Amount */}
          <View style={styles.amountBox}>
            <Text style={styles.amountCurrency}>₺</Text>
            <TextInput
              style={styles.amountInput}
              value={amount}
              onChangeText={setAmount}
              placeholder="0,00"
              keyboardType="decimal-pad"
              placeholderTextColor={Colors.textMuted}
            />
          </View>

          {/* Who contributed */}
          <View style={styles.fieldBox}>
            <Text style={styles.fieldLabel}>Katkıyı Yapan</Text>
            <View style={styles.whoRow}>
              {(
                [
                  { key: 'joint', label: 'Ortak (50/50)' },
                  { key: 'dudu', label: 'Berkay' },
                  { key: 'bubu', label: 'Sultan' },
                ] as { key: PartnerId | 'joint'; label: string }[]
              ).map((w) => (
                <TouchableOpacity
                  key={w.key}
                  style={[styles.whoBtn, contributor === w.key && styles.whoBtnActive]}
                  onPress={() => setContributor(w.key)}
                >
                  <PartnerVectorIcon partner={w.key} size={14} />
                  <Text style={[styles.whoBtnText, contributor === w.key && styles.whoBtnTextActive]}>
                    {w.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Note */}
          <View style={styles.fieldBox}>
            <Text style={styles.fieldLabel}>Not (Opsiyonel)</Text>
            <TextInput
              style={styles.textInput}
              value={note}
              onChangeText={setNote}
              placeholder="Örn: Ekim ayı düzenli birikim"
              placeholderTextColor={Colors.textMuted}
            />
          </View>

          <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
            <Ionicons name="checkmark" size={16} color="#FFFFFF" />
            <Text style={styles.saveBtnText}>Birikimi Aktar</Text>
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
  content: {
    padding: 20,
    gap: 14,
  },
  mascotCelebration: {
    alignItems: 'center',
    marginBottom: 4,
  },
  mascotImg: {
    width: 68,
    height: 68,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 8,
  },
  mascotText: {
    fontSize: 12,
    fontWeight: '500',
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  fieldBox: {
    gap: 6,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  goalsRow: {
    gap: 8,
  },
  goalPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  goalPillActive: {
    backgroundColor: Colors.textPrimary,
    borderColor: Colors.textPrimary,
  },
  goalPillText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  goalPillTextActive: {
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
    marginRight: 6,
  },
  amountInput: {
    fontSize: 32,
    fontWeight: '800',
    color: Colors.textPrimary,
    minWidth: 120,
  },
  whoRow: {
    flexDirection: 'row',
    gap: 8,
  },
  whoBtn: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  whoBtnActive: {
    backgroundColor: Colors.textPrimary,
    borderColor: Colors.textPrimary,
  },
  whoBtnText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  whoBtnTextActive: {
    color: '#FFFFFF',
  },
  textInput: {
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 13,
    color: Colors.textPrimary,
  },
  saveBtn: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.textPrimary,
    paddingVertical: 13,
    borderRadius: 12,
    gap: 6,
    marginTop: 8,
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
});
