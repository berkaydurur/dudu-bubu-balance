import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../constants/theme';
import { CoupleProfile } from '../types';
import { SparkleVectorIcon } from './CustomIcons';

const CapaciousLogo = require('../../assets/images/capacious_logo.png');

interface Props {
  profile: CoupleProfile;
  onOpenSync: () => void;
  onOpenOCR: () => void;
}

export const CoupleHeader: React.FC<Props> = ({ profile, onOpenSync, onOpenOCR }) => {
  const startDate = new Date(profile.coupleSince);
  const today = new Date();
  const diffTime = Math.abs(today.getTime() - startDate.getTime());
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  const name1 = profile.partner1.name.split(' ')[0];
  const name2 = profile.partner2.name.split(' ')[0];

  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        <View style={styles.coupleAvatarsRow}>
          <View style={styles.logoFrame}>
            <Image source={CapaciousLogo} style={styles.logoImage} resizeMode="cover" />
          </View>

          <View style={styles.coupleNamesCol}>
            <View style={styles.brandRow}>
              <Text style={styles.brandText}>Capacious</Text>
              <Text style={styles.brandDot}>•</Text>
              <Text style={styles.namesText}>
                {name1} & {name2}
              </Text>
            </View>
            <View style={styles.daysRow}>
              <SparkleVectorIcon size={11} color={Colors.couple.gold} />
              <Text style={styles.daysText}>Birlikte {diffDays}. gün</Text>
            </View>
          </View>
        </View>

        <View style={styles.actionButtons}>
          <TouchableOpacity
            style={styles.ocrQuickBtn}
            onPress={onOpenOCR}
            activeOpacity={0.75}
          >
            <Ionicons name="scan-outline" size={15} color={Colors.textPrimary} />
            <Text style={styles.ocrQuickBtnText}>Ekstre</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.syncStatusPill}
            onPress={onOpenSync}
            activeOpacity={0.75}
          >
            <View style={styles.onlineDot} />
            <Ionicons name="options-outline" size={16} color={Colors.textPrimary} />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: Colors.card,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  coupleAvatarsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  logoFrame: {
    width: 40,
    height: 40,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.background,
  },
  logoImage: {
    width: '100%',
    height: '100%',
  },
  coupleNamesCol: {
    marginLeft: 11,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  brandText: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.textPrimary,
    letterSpacing: -0.3,
  },
  brandDot: {
    fontSize: 12,
    color: Colors.textMuted,
  },
  namesText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  daysRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  daysText: {
    fontSize: 11.5,
    fontWeight: '500',
    color: Colors.textSecondary,
  },
  actionButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  ocrQuickBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.cardSubtle,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 5,
  },
  ocrQuickBtnText: {
    color: Colors.textPrimary,
    fontSize: 12,
    fontWeight: '600',
  },
  syncStatusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.cardSubtle,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 6,
  },
  onlineDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.income,
  },
});
