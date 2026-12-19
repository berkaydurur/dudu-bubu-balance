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
  Image,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Shadows } from '../constants/theme';
import { CoupleProfile } from '../types';
import { MascotImages } from './DuduBubuMascots';
import { storageService } from '../services/storageService';
import { DuduIcon, BubuIcon } from './CustomIcons';

interface Props {
  visible: boolean;
  profile: CoupleProfile;
  userEmail?: string;
  userName?: string;
  onClose: () => void;
  onUpdateProfile: (profile: CoupleProfile) => void;
  onSwitchPairCode?: (code: string) => Promise<CoupleProfile | void> | void;
  onResetData: () => void;
  onLogout?: () => void;
}

export const CoupleSyncModal: React.FC<Props> = ({
  visible,
  profile,
  userEmail,
  userName,
  onClose,
  onUpdateProfile,
  onSwitchPairCode,
  onResetData,
  onLogout,
}) => {
  const [partnerCodeInput, setPartnerCodeInput] = useState('');
  const [partner1Name, setPartner1Name] = useState(profile.partner1.name);
  const [partner2Name, setPartner2Name] = useState(profile.partner2.name);
  const [monthlyBudget, setMonthlyBudget] = useState(profile.monthlyBudget.toString());
  const [salaryDay, setSalaryDay] = useState(String(profile.salaryDay || 1));
  const [copiedCode, setCopiedCode] = useState(false);
  const [isJoining, setIsJoining] = useState(false);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [profileFeedback, setProfileFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [backupFeedback, setBackupFeedback] = useState<string | null>(null);
  const [pairFeedback, setPairFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    setPartner1Name(profile.partner1.name);
    setPartner2Name(profile.partner2.name);
    setMonthlyBudget(profile.monthlyBudget.toString());
    setSalaryDay(String(profile.salaryDay || 1));
  }, [profile]);

  const handleCopyCode = async () => {
    const code = profile.pairCode;
    let copied = false;
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      try {
        if (navigator?.clipboard?.writeText) {
          await navigator.clipboard.writeText(code);
          copied = true;
        }
      } catch {
        copied = false;
      }
      if (!copied && typeof document !== 'undefined') {
        try {
          const el = document.createElement('textarea');
          el.value = code;
          el.setAttribute('readonly', '');
          el.style.position = 'fixed';
          el.style.opacity = '0';
          el.style.left = '-9999px';
          document.body.appendChild(el);
          el.focus();
          el.select();
          el.setSelectionRange(0, code.length);
          copied = document.execCommand('copy');
          document.body.removeChild(el);
        } catch {
          copied = false;
        }
      }
    }
    if (copied) {
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } else {
      Alert.alert('Bağlantı Kodu', `Kod: ${code}`);
    }
  };

  const handlePair = async () => {
    const code = partnerCodeInput.trim().toUpperCase();
    setPairFeedback(null);
    if (!code) {
      setPairFeedback({ type: 'error', text: 'Lütfen eşleştirme kodunu girin.' });
      return;
    }
    if (!onSwitchPairCode) return;

    setIsJoining(true);
    try {
      const joinedProfile = await onSwitchPairCode(code);
      setPartnerCodeInput('');
      if (joinedProfile) {
        setPairFeedback({
          type: 'success',
          text: `Bağlandı: ${joinedProfile.partner1.name} & ${joinedProfile.partner2.name} (${joinedProfile.pairCode})`,
        });
      } else {
        setPairFeedback({ type: 'success', text: 'Ortak bütçe senkronize edildi.' });
      }
    } catch (err: any) {
      setPairFeedback({
        type: 'error',
        text: err?.message || 'Eşleştirme kodu bulunamadı.',
      });
    } finally {
      setIsJoining(false);
    }
  };

  const handleSaveNames = async () => {
    setProfileFeedback(null);
    setIsSavingProfile(true);
    try {
      const parsedSalaryDay = Math.min(28, Math.max(1, parseInt(salaryDay, 10) || 1));
      const updated: CoupleProfile = {
        ...profile,
        partner1: { ...profile.partner1, name: partner1Name },
        partner2: { ...profile.partner2, name: partner2Name },
        monthlyBudget: parseFloat(monthlyBudget) || 50000,
        salaryDay: parsedSalaryDay,
      };
      await onUpdateProfile(updated);
      setProfileFeedback({ type: 'success', text: 'Profil ayarları kaydedildi.' });
    } catch (err: any) {
      setProfileFeedback({ type: 'error', text: err?.message || 'Ayarlar güncellenemedi.' });
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleExport = () => {
    storageService.exportBackup();
    setBackupFeedback('Yedek verileri dışa aktarıldı.');
    setTimeout(() => setBackupFeedback(null), 2500);
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Çift Eşleştirme & Ayarlar</Text>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <Ionicons name="close" size={20} color={Colors.textPrimary} />
          </TouchableOpacity>
        </View>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
          {/* Mascot Hero */}
          <View style={[styles.mascotCard, Shadows.soft]}>
            <Image source={MascotImages.couple} style={styles.mascotImg} />
            <Text style={styles.mascotTitle}>Capacious Ortak Bütçe</Text>
            <Text style={styles.mascotSub}>
              İki ayrı cihazdan anlık ortak harcamaları, kart limitlerini ve birikimleri takip edin.
            </Text>
          </View>

          {/* Pair Code Box */}
          <View style={[styles.cardBox, Shadows.soft]}>
            <Text style={styles.boxTitle}>Çift Bağlantı Kodu</Text>
            <Text style={styles.boxSub}>Diğer cihazdan bağlanmak için bu kodu paylaşın:</Text>

            <View style={styles.codeRow}>
              <Text style={styles.codeText}>{profile.pairCode}</Text>
              <TouchableOpacity
                style={styles.copyBtn}
                onPress={handleCopyCode}
                activeOpacity={0.7}
              >
                <Ionicons
                  name={copiedCode ? 'checkmark-outline' : 'copy-outline'}
                  size={14}
                  color={copiedCode ? Colors.income : Colors.textPrimary}
                />
                <Text style={[styles.copyBtnText, copiedCode && { color: Colors.income }]}>
                  {copiedCode ? 'Kopyalandı' : 'Kopyala'}
                </Text>
              </TouchableOpacity>
            </View>

            <View style={styles.syncStatusRow}>
              <View style={styles.onlineDot} />
              <Text style={styles.syncStatusText}>
                {profile.isSynced ? 'Canlı Eşzamanlı (Bağlı)' : 'Eşleştirme Bekleniyor'}
              </Text>
            </View>
          </View>

          {/* Connect Partner Code Box */}
          <View style={[styles.cardBox, Shadows.soft]}>
            <Text style={styles.boxTitle}>Partner Kodunu Girin</Text>
            <Text style={styles.boxSub}>Diğer ekrandaki kodu buraya yazarak cihazları eşleştirin:</Text>

            <View style={styles.inputRow}>
              <TextInput
                style={styles.codeInput}
                value={partnerCodeInput}
                onChangeText={setPartnerCodeInput}
                placeholder="Örn: BUBU-7429"
                placeholderTextColor={Colors.textMuted}
                autoCapitalize="characters"
              />
              <TouchableOpacity
                style={[styles.connectBtn, isJoining && { opacity: 0.7 }]}
                onPress={handlePair}
                disabled={isJoining}
              >
                {isJoining ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Ionicons name="link-outline" size={16} color="#FFFFFF" />
                )}
                <Text style={styles.connectBtnText}>Bağlan</Text>
              </TouchableOpacity>
            </View>
            {pairFeedback && (
              <View
                style={{
                  marginTop: 8,
                  paddingHorizontal: 10,
                  paddingVertical: 7,
                  borderRadius: 8,
                  backgroundColor: pairFeedback.type === 'success' ? '#ECFDF5' : '#FEF2F2',
                  borderWidth: 1,
                  borderColor: pairFeedback.type === 'success' ? '#A7F3D0' : '#FECACA',
                }}
              >
                <Text
                  style={{
                    fontSize: 11.5,
                    fontWeight: '600',
                    color: pairFeedback.type === 'success' ? Colors.income : Colors.expense,
                  }}
                >
                  {pairFeedback.text}
                </Text>
              </View>
            )}
          </View>

          {/* Couple Profiles & Budget Settings */}
          <View style={[styles.cardBox, Shadows.soft]}>
            <Text style={styles.boxTitle}>İsimler & Ortak Bütçe Hedefi</Text>

            <View style={styles.nameRow}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <View style={styles.labelWithIcon}>
                  <DuduIcon size={14} />
                  <Text style={styles.inputLabel} numberOfLines={1}>Berkay (Dudu)</Text>
                </View>
                <TextInput
                  style={styles.nameInput}
                  value={partner1Name}
                  onChangeText={setPartner1Name}
                />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <View style={styles.labelWithIcon}>
                  <BubuIcon size={14} />
                  <Text style={styles.inputLabel} numberOfLines={1}>Sultan (Bubu)</Text>
                </View>
                <TextInput
                  style={styles.nameInput}
                  value={partner2Name}
                  onChangeText={setPartner2Name}
                />
              </View>
            </View>

            <View style={styles.nameRow}>
              <View style={{ flex: 2, minWidth: 0 }}>
                <Text style={styles.inputLabel} numberOfLines={1}>Aylık Bütçe Limiti (₺)</Text>
                <TextInput
                  style={[styles.nameInput, { marginTop: 4 }]}
                  value={monthlyBudget}
                  onChangeText={setMonthlyBudget}
                  keyboardType="numeric"
                />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={styles.inputLabel} numberOfLines={1}>Maaş Günü</Text>
                <TextInput
                  style={[styles.nameInput, { marginTop: 4 }]}
                  value={salaryDay}
                  onChangeText={setSalaryDay}
                  keyboardType="number-pad"
                  maxLength={2}
                />
              </View>
            </View>

            <TouchableOpacity
              style={[styles.saveNamesBtn, isSavingProfile && { opacity: 0.7 }]}
              onPress={handleSaveNames}
              disabled={isSavingProfile}
            >
              {isSavingProfile ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.saveNamesBtnText}>Ayarları Güncelle</Text>
              )}
            </TouchableOpacity>
            {profileFeedback && (
              <Text
                style={{
                  marginTop: 6,
                  fontSize: 11.5,
                  fontWeight: '600',
                  color: profileFeedback.type === 'success' ? Colors.income : Colors.expense,
                  textAlign: 'center',
                }}
              >
                {profileFeedback.text}
              </Text>
            )}
          </View>

          {/* Backup / Restore */}
          <View style={[styles.cardBox, Shadows.soft]}>
            <Text style={styles.boxTitle}>Veri Yönetimi</Text>

            <View style={styles.backupBtnsRow}>
              <TouchableOpacity style={styles.backupBtn} onPress={handleExport}>
                <Ionicons name="cloud-download-outline" size={15} color={Colors.textPrimary} />
                <Text style={styles.backupBtnText}>Yedek Al</Text>
              </TouchableOpacity>

              <TouchableOpacity style={[styles.backupBtn, { borderColor: '#FECACA' }]} onPress={onResetData}>
                <Ionicons name="refresh-outline" size={15} color={Colors.expense} />
                <Text style={[styles.backupBtnText, { color: Colors.expense }]}>Sıfırla</Text>
              </TouchableOpacity>
            </View>
            {backupFeedback && (
              <Text style={{ marginTop: 6, fontSize: 11.5, fontWeight: '600', color: Colors.income, textAlign: 'center' }}>
                {backupFeedback}
              </Text>
            )}

            {onLogout && (
              <TouchableOpacity
                style={[styles.backupBtn, { marginTop: 10, borderColor: Colors.textPrimary }]}
                onPress={onLogout}
              >
                <Ionicons name="log-out-outline" size={15} color={Colors.textPrimary} />
                <Text style={styles.backupBtnText}>
                  Çıkış Yap{userName ? ` (${userName})` : userEmail ? ` (${userEmail})` : ''}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </ScrollView>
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
    paddingBottom: 40,
    width: '100%',
  },
  mascotCard: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 18,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  mascotImg: {
    width: 72,
    height: 72,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 10,
  },
  mascotTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  mascotSub: {
    fontSize: 11.5,
    color: Colors.textMuted,
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 16,
  },
  cardBox: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    width: '100%',
    overflow: 'hidden',
  },
  boxTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  boxSub: {
    fontSize: 11,
    color: Colors.textMuted,
    fontWeight: '500',
    marginTop: 2,
    marginBottom: 10,
  },
  codeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Colors.cardMuted,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  codeText: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.textPrimary,
    letterSpacing: 1.5,
  },
  copyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.card,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  copyBtnText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  syncStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 10,
  },
  onlineDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.income,
  },
  syncStatusText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  inputRow: {
    flexDirection: 'row',
    gap: 8,
    width: '100%',
    alignItems: 'stretch',
  },
  codeInput: {
    flex: 1,
    minWidth: 0,
    backgroundColor: Colors.cardMuted,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  connectBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.textPrimary,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
    gap: 5,
    flexShrink: 0,
  },
  connectBtnText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '600',
  },
  nameRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
    width: '100%',
  },
  labelWithIcon: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 4,
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  nameInput: {
    width: '100%',
    minWidth: 0,
    backgroundColor: Colors.cardMuted,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 13,
    color: Colors.textPrimary,
  },
  saveNamesBtn: {
    backgroundColor: Colors.textPrimary,
    paddingVertical: 11,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 14,
  },
  saveNamesBtnText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  backupBtnsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 10,
  },
  backupBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.cardMuted,
  },
  backupBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
});
