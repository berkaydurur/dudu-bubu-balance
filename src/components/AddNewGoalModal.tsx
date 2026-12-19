import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Modal,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../constants/theme';
import { SavingsGoal } from '../types';

interface Props {
  visible: boolean;
  onClose: () => void;
  onAddGoal: (goal: SavingsGoal) => void;
}

export const AddNewGoalModal: React.FC<Props> = ({ visible, onClose, onAddGoal }) => {
  const [title, setTitle] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [monthlyTarget, setMonthlyTarget] = useState('');
  const [targetDate, setTargetDate] = useState('2027-06');
  const [icon, setIcon] = useState('sparkles-outline');

  const icons = [
    { name: 'sparkles-outline', label: 'Genel' },
    { name: 'airplane-outline', label: 'Tatil' },
    { name: 'home-outline', label: 'Ev' },
    { name: 'car-outline', label: 'Araç' },
    { name: 'heart-outline', label: 'Düğün' },
    { name: 'shield-checkmark-outline', label: 'Güvence' },
    { name: 'laptop-outline', label: 'Teknoloji' },
  ];

  const handleSave = () => {
    const numTarget = parseFloat(targetAmount.replace(/,/g, '.'));
    const numMonthly = parseFloat(monthlyTarget.replace(/,/g, '.') || '0');

    if (!title.trim()) {
      Alert.alert('Eksik Bilgi', 'Lütfen hedef başlığını girin.');
      return;
    }
    if (isNaN(numTarget) || numTarget <= 0) {
      Alert.alert('Eksik Bilgi', 'Lütfen geçerli bir hedef tutar girin.');
      return;
    }

    const newGoal: SavingsGoal = {
      id: `goal-${Date.now()}`,
      title: title.trim(),
      targetAmount: numTarget,
      currentAmount: 0,
      monthlyTarget: numMonthly || numTarget / 12,
      targetDate,
      category: 'other',
      icon,
      duduContribution: 0,
      bubuContribution: 0,
      history: [],
    };

    onAddGoal(newGoal);
    onClose();
    setTitle('');
    setTargetAmount('');
    setMonthlyTarget('');
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Yeni Birikim Hedefi</Text>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <Ionicons name="close" size={20} color={Colors.textPrimary} />
          </TouchableOpacity>
        </View>

        <View style={styles.content}>
          <View style={styles.fieldBox}>
            <Text style={styles.fieldLabel}>Hedef Başlığı</Text>
            <TextInput
              style={styles.textInput}
              value={title}
              onChangeText={setTitle}
              placeholder="Örn: Roma Gezisi, Yeni Araba, Düğün Fonu"
              placeholderTextColor={Colors.textMuted}
            />
          </View>

          <View style={styles.fieldBox}>
            <Text style={styles.fieldLabel}>Hedef İkonu</Text>
            <View style={styles.iconsRow}>
              {icons.map((ic) => (
                <TouchableOpacity
                  key={ic.name}
                  style={[styles.iconBtn, icon === ic.name && styles.iconBtnActive]}
                  onPress={() => setIcon(ic.name)}
                >
                  <Ionicons
                    name={ic.name as any}
                    size={16}
                    color={icon === ic.name ? '#FFFFFF' : Colors.textPrimary}
                  />
                  <Text style={[styles.iconBtnLabel, icon === ic.name && styles.iconBtnLabelActive]}>
                    {ic.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={styles.rowTwo}>
            <View style={{ flex: 1 }}>
              <Text style={styles.fieldLabel}>Hedef Tutar (₺)</Text>
              <TextInput
                style={[styles.textInput, { marginTop: 4 }]}
                value={targetAmount}
                onChangeText={setTargetAmount}
                placeholder="Örn: 100000"
                keyboardType="numeric"
                placeholderTextColor={Colors.textMuted}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.fieldLabel}>Aylık Plan (₺)</Text>
              <TextInput
                style={[styles.textInput, { marginTop: 4 }]}
                value={monthlyTarget}
                onChangeText={setMonthlyTarget}
                placeholder="Örn: 10000"
                keyboardType="numeric"
                placeholderTextColor={Colors.textMuted}
              />
            </View>
          </View>

          <View style={styles.fieldBox}>
            <Text style={styles.fieldLabel}>Hedeflenen Bitiş Tarihi (YYYY-AA)</Text>
            <TextInput
              style={styles.textInput}
              value={targetDate}
              onChangeText={setTargetDate}
              placeholder="2027-06"
              placeholderTextColor={Colors.textMuted}
            />
          </View>

          <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
            <Ionicons name="checkmark" size={16} color="#FFFFFF" />
            <Text style={styles.saveBtnText}>Hedefi Oluştur</Text>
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
  fieldBox: {
    gap: 6,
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
  iconsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  iconBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 6,
  },
  iconBtnActive: {
    backgroundColor: Colors.textPrimary,
    borderColor: Colors.textPrimary,
  },
  iconBtnLabel: {
    fontSize: 11.5,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  iconBtnLabelActive: {
    color: '#FFFFFF',
  },
  rowTwo: {
    flexDirection: 'row',
    gap: 8,
    width: '100%',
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
