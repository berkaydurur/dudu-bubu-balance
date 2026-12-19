import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../constants/theme';
import { PartnerId } from '../types';
import { apiService, AuthResponse } from '../services/apiService';
import { PartnerVectorIcon } from './CustomIcons';

interface Props {
  onAuthenticated: (auth: AuthResponse) => void;
}

export const AuthScreen: React.FC<Props> = ({ onAuthenticated }) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [partnerId, setPartnerId] = useState<PartnerId>('dudu');
  const [pairCode, setPairCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async () => {
    setErrorMsg(null);
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMsg('Lütfen geçerli bir e-posta adresi girin.');
      return;
    }
    if (password.length < 6) {
      setErrorMsg('Şifre en az 6 karakter olmalıdır.');
      return;
    }
    if (mode === 'register' && displayName.trim().length < 2) {
      setErrorMsg('Lütfen adınızı girin.');
      return;
    }

    setLoading(true);
    try {
      let auth: AuthResponse;
      if (mode === 'login') {
        auth = await apiService.login(cleanEmail, password);
      } else {
        auth = await apiService.register({
          email: cleanEmail,
          password,
          displayName: displayName.trim(),
          partnerId,
          pairCode: pairCode.trim().toUpperCase() || undefined,
        });
      }
      onAuthenticated(auth);
    } catch (err: any) {
      setErrorMsg(err?.message || 'İşlem başarısız. Lütfen tekrar deneyin.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.card}>
          {/* Brand Header */}
          <View style={styles.brandBox}>
            <Image
              source={require('../../assets/images/capacious_logo.png')}
              style={styles.logo}
            />
            <Text style={styles.brandName}>Capacious</Text>
            <Text style={styles.brandTagline}>Güvenli ortak & kişisel bütçe takibi</Text>
          </View>

          {/* Mode Toggle */}
          <View style={styles.toggleRow}>
            <TouchableOpacity
              style={[styles.toggleBtn, mode === 'login' && styles.toggleBtnActive]}
              onPress={() => {
                setMode('login');
                setErrorMsg(null);
              }}
              activeOpacity={0.75}
            >
              <Text style={[styles.toggleText, mode === 'login' && styles.toggleTextActive]}>
                Giriş Yap
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.toggleBtn, mode === 'register' && styles.toggleBtnActive]}
              onPress={() => {
                setMode('register');
                setErrorMsg(null);
              }}
              activeOpacity={0.75}
            >
              <Text style={[styles.toggleText, mode === 'register' && styles.toggleTextActive]}>
                Kayıt Ol
              </Text>
            </TouchableOpacity>
          </View>

          {errorMsg && (
            <View style={styles.errorBox}>
              <Ionicons name="alert-circle-outline" size={16} color={Colors.expense} />
              <Text style={styles.errorText}>{errorMsg}</Text>
            </View>
          )}

          {/* Fields */}
          <View style={styles.form}>
            {mode === 'register' && (
              <>
                <View style={styles.field}>
                  <Text style={styles.label}>Adınız</Text>
                  <TextInput
                    style={styles.input}
                    value={displayName}
                    onChangeText={setDisplayName}
                    placeholder="Örn: Berkay veya Sultan"
                    placeholderTextColor={Colors.textMuted}
                    autoCapitalize="words"
                  />
                </View>

                <View style={styles.field}>
                  <Text style={styles.label}>Profil Seçimi</Text>
                  <View style={styles.partnerRow}>
                    <TouchableOpacity
                      style={[styles.partnerBtn, partnerId === 'dudu' && styles.partnerBtnActive]}
                      onPress={() => setPartnerId('dudu')}
                    >
                      <PartnerVectorIcon partner="dudu" size={14} />
                      <Text
                        style={[
                          styles.partnerText,
                          partnerId === 'dudu' && styles.partnerTextActive,
                        ]}
                      >
                        Berkay (1)
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.partnerBtn, partnerId === 'bubu' && styles.partnerBtnActive]}
                      onPress={() => setPartnerId('bubu')}
                    >
                      <PartnerVectorIcon partner="bubu" size={14} />
                      <Text
                        style={[
                          styles.partnerText,
                          partnerId === 'bubu' && styles.partnerTextActive,
                        ]}
                      >
                        Sultan (2)
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </>
            )}

            <View style={styles.field}>
              <Text style={styles.label}>E-posta</Text>
              <TextInput
                style={styles.input}
                value={email}
                onChangeText={setEmail}
                placeholder="ornek@mail.com"
                placeholderTextColor={Colors.textMuted}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Şifre</Text>
              <View style={styles.passwordWrap}>
                <TextInput
                  style={[styles.input, { flex: 1, paddingRight: 40 }]}
                  value={password}
                  onChangeText={setPassword}
                  placeholder="En az 6 karakter"
                  placeholderTextColor={Colors.textMuted}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                />
                <TouchableOpacity
                  style={styles.eyeBtn}
                  onPress={() => setShowPassword((p) => !p)}
                >
                  <Ionicons
                    name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                    size={18}
                    color={Colors.textMuted}
                  />
                </TouchableOpacity>
              </View>
            </View>

            {mode === 'register' && (
              <View style={styles.field}>
                <Text style={styles.label}>Eşleştirme Kodu (Opsiyonel)</Text>
                <TextInput
                  style={styles.input}
                  value={pairCode}
                  onChangeText={setPairCode}
                  placeholder="Örn: BUBU-7429"
                  placeholderTextColor={Colors.textMuted}
                  autoCapitalize="characters"
                  autoCorrect={false}
                />
                <Text style={styles.helperText}>
                  Mevcut ortak bütçeye katılmak için kodu girin. Boş bırakırsanız size özel yeni
                  bir bütçe oluşturulur.
                </Text>
              </View>
            )}
          </View>

          <TouchableOpacity
            style={[styles.submitBtn, loading && { opacity: 0.7 }]}
            onPress={handleSubmit}
            disabled={loading}
            activeOpacity={0.82}
          >
            {loading ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <>
                <Ionicons
                  name={mode === 'login' ? 'log-in-outline' : 'person-add-outline'}
                  size={17}
                  color="#FFFFFF"
                />
                <Text style={styles.submitText}>
                  {mode === 'login' ? 'Giriş Yap' : 'Hesap Oluştur'}
                </Text>
              </>
            )}
          </TouchableOpacity>

          <View style={styles.securityNote}>
            <Ionicons name="shield-checkmark-outline" size={13} color={Colors.textMuted} />
            <Text style={styles.securityNoteText}>
              Şifreleriniz scrypt ile hash'lenir, oturumlar güvenli token ile korunur.
            </Text>
          </View>
        </View>

        <Text style={styles.version}>v1.3.4</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    width: '100%',
    backgroundColor: Colors.background,
  },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    gap: 14,
  },
  card: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: Colors.card,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 22,
    gap: 16,
  },
  brandBox: {
    alignItems: 'center',
    gap: 5,
  },
  logo: {
    width: 56,
    height: 56,
    borderRadius: 15,
    marginBottom: 4,
  },
  brandName: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.textPrimary,
    letterSpacing: -0.5,
  },
  brandTagline: {
    fontSize: 12,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  toggleRow: {
    flexDirection: 'row',
    backgroundColor: Colors.cardSubtle,
    borderRadius: 12,
    padding: 3,
    gap: 4,
  },
  toggleBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 9,
    alignItems: 'center',
  },
  toggleBtnActive: {
    backgroundColor: Colors.textPrimary,
  },
  toggleText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  toggleTextActive: {
    color: '#FFFFFF',
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: '#FEF2F2',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  errorText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '500',
    color: Colors.expense,
  },
  form: {
    gap: 12,
    width: '100%',
  },
  field: {
    gap: 5,
    width: '100%',
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  input: {
    width: '100%',
    minWidth: 0,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 11,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 14,
    color: Colors.textPrimary,
  },
  passwordWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    position: 'relative',
  },
  eyeBtn: {
    position: 'absolute',
    right: 10,
    padding: 4,
  },
  partnerRow: {
    flexDirection: 'row',
    gap: 8,
    width: '100%',
  },
  partnerBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  partnerBtnActive: {
    backgroundColor: Colors.textPrimary,
    borderColor: Colors.textPrimary,
  },
  partnerText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  partnerTextActive: {
    color: '#FFFFFF',
  },
  helperText: {
    fontSize: 10.5,
    color: Colors.textMuted,
    lineHeight: 15,
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: Colors.textPrimary,
    borderRadius: 12,
    paddingVertical: 13,
    marginTop: 2,
  },
  submitText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  securityNote: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    marginTop: 2,
  },
  securityNoteText: {
    fontSize: 10.5,
    color: Colors.textMuted,
    textAlign: 'center',
    flexShrink: 1,
  },
  version: {
    fontSize: 10,
    color: Colors.textMuted,
    fontWeight: '500',
    letterSpacing: 0.3,
  },
});
