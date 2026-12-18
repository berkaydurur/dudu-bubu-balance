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
        <View style={styles.leftGroup}>
          <View style={styles.logoFrame}>
            <Image source={CapaciousLogo} style={styles.logoImage} resizeMode="cover" />
          </View>

          <View style={styles.titlesCol}>
            <Text style={styles.brandText} numberOfLines={1}>Capacious</Text>
            <View style={styles.subRow}>
              <Text style={styles.namesText} numberOfLines={1}>
                {name1} & {name2}
              </Text>
              <Text style={styles.dot}>•</Text>
              <SparkleVectorIcon size={9} color={Colors.couple.gold} />
              <Text style={styles.daysText} numberOfLines={1}>{diffDays}g</Text>
            </View>
          </View>
        </View>

        <View style={styles.rightActions}>
          <TouchableOpacity
            style={styles.iconActionBtn}
            onPress={onOpenOCR}
            activeOpacity={0.75}
            accessibilityLabel="Ekstre Tara"
          >
            <Ionicons name="scan-outline" size={16} color={Colors.textPrimary} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.iconActionBtn}
            onPress={onOpenSync}
            activeOpacity={0.75}
            accessibilityLabel="Ayarlar"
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
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: Colors.card,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    width: '100%',
    maxWidth: '100%',
    overflow: 'hidden',
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    width: '100%',
  },
  leftGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    minWidth: 0,
  },
  logoFrame: {
    width: 32,
    height: 32,
    borderRadius: 9,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.background,
    flexShrink: 0,
  },
  logoImage: {
    width: '100%',
    height: '100%',
  },
  titlesCol: {
    marginLeft: 9,
    flex: 1,
    minWidth: 0,
  },
  brandText: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.textPrimary,
    letterSpacing: -0.3,
    lineHeight: 17,
  },
  subRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  namesText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textSecondary,
    flexShrink: 1,
  },
  dot: {
    fontSize: 10,
    color: Colors.textMuted,
  },
  daysText: {
    fontSize: 10.5,
    fontWeight: '500',
    color: Colors.textMuted,
  },
  rightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 0,
  },
  iconActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.cardSubtle,
    height: 34,
    minWidth: 34,
    paddingHorizontal: 9,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 5,
  },
  onlineDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.income,
  },
});
