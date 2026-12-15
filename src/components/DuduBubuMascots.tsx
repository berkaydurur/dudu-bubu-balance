import React from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity, ImageSourcePropType } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../constants/theme';
import { DuduIcon, BubuIcon } from './CustomIcons';

export const MascotImages = {
  couple: require('../../assets/images/dudu_bubu_couple.jpg'),
  saving: require('../../assets/images/dudu_bubu_saving.jpg'),
  cards: require('../../assets/images/dudu_bubu_cards.jpg'),
};

interface MascotMoodProps {
  mood?: 'couple' | 'saving' | 'cards' | 'alert' | 'love';
  size?: number;
  speechText?: string;
  onPress?: () => void;
  badgeText?: string;
}

export const DuduBubuMascotBadge: React.FC<MascotMoodProps> = ({
  mood = 'couple',
  speechText,
  onPress,
  badgeText,
}) => {
  const getImageSource = (): ImageSourcePropType => {
    switch (mood) {
      case 'saving':
        return MascotImages.saving;
      case 'cards':
        return MascotImages.cards;
      case 'couple':
      case 'love':
      default:
        return MascotImages.couple;
    }
  };

  return (
    <TouchableOpacity
      activeOpacity={0.9}
      onPress={onPress}
      style={styles.bannerCard}
    >
      <View style={styles.mascotFrame}>
        <Image
          source={getImageSource()}
          style={styles.mascotImage}
          resizeMode="cover"
        />
      </View>

      <View style={styles.textColumn}>
        <View style={styles.topTagRow}>
          <View style={styles.labelPill}>
            <Ionicons name="sparkles-outline" size={11} color={Colors.dudu.primary} />
            <Text style={styles.labelPillText}>Dudu & Bubu Özeti</Text>
          </View>
          {badgeText ? (
            <View style={styles.statusBadge}>
              <Text style={styles.statusBadgeText}>{badgeText}</Text>
            </View>
          ) : null}
        </View>

        {speechText ? (
          <Text style={styles.speechText} numberOfLines={2}>
            {speechText}
          </Text>
        ) : null}
      </View>
    </TouchableOpacity>
  );
};

export const PartnerAvatar: React.FC<{
  partner: 'dudu' | 'bubu';
  size?: number;
}> = ({ partner, size = 38 }) => {
  const isDudu = partner === 'dudu';

  return (
    <View
      style={[
        styles.avatarContainer,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: isDudu ? Colors.dudu.light : Colors.bubu.light,
          borderColor: isDudu ? Colors.dudu.badge : Colors.bubu.badge,
        },
      ]}
    >
      {isDudu ? (
        <DuduIcon size={size * 0.68} />
      ) : (
        <BubuIcon size={size * 0.68} />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  bannerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 12,
  },
  mascotFrame: {
    width: 54,
    height: 54,
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: Colors.cardMuted,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  mascotImage: {
    width: '100%',
    height: '100%',
  },
  textColumn: {
    flex: 1,
    justifyContent: 'center',
  },
  topTagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  labelPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  labelPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textSecondary,
    letterSpacing: 0.2,
  },
  statusBadge: {
    backgroundColor: Colors.cardSubtle,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  statusBadgeText: {
    color: Colors.textPrimary,
    fontSize: 10,
    fontWeight: '700',
  },
  speechText: {
    color: Colors.textPrimary,
    fontSize: 12.5,
    fontWeight: '500',
    lineHeight: 17,
  },
  avatarContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
  },
});
