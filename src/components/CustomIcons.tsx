import React from 'react';
import Svg, { Circle, Path, Rect, G } from 'react-native-svg';
import { BankType, PartnerId } from '../types';
import { Colors } from '../constants/theme';

interface IconProps {
  size?: number;
  color?: string;
}

/**
 * Custom Vector Mascot Icon for Dudu (Berkay) - Minimalist Mocha Panda/Bear
 */
export const DuduIcon: React.FC<IconProps> = ({ size = 24 }) => (
  <Svg width={size} height={size} viewBox="0 0 32 32" fill="none">
    {/* Ears */}
    <Circle cx="7.5" cy="8.5" r="4.5" fill="#4E342E" />
    <Circle cx="24.5" cy="8.5" r="4.5" fill="#4E342E" />
    <Circle cx="7.5" cy="8.5" r="2.2" fill="#8D6E63" />
    <Circle cx="24.5" cy="8.5" r="2.2" fill="#8D6E63" />
    {/* Head */}
    <Circle cx="16" cy="17.5" r="11" fill="#795548" stroke="#4E342E" strokeWidth="1.5" />
    {/* Snout area */}
    <Circle cx="16" cy="19.8" r="4.2" fill="#EFEBE9" />
    {/* Eyes */}
    <Circle cx="12" cy="15.8" r="1.6" fill="#2D231E" />
    <Circle cx="20" cy="15.8" r="1.6" fill="#2D231E" />
    <Circle cx="12.5" cy="15.3" r="0.5" fill="#FFFFFF" />
    <Circle cx="20.5" cy="15.3" r="0.5" fill="#FFFFFF" />
    {/* Blush */}
    <Circle cx="9.2" cy="18.5" r="1.6" fill="#E57373" opacity="0.55" />
    <Circle cx="22.8" cy="18.5" r="1.6" fill="#E57373" opacity="0.55" />
    {/* Nose & Smile */}
    <Path
      d="M14.8 18.4C14.8 17.9 15.3 17.6 16 17.6C16.7 17.6 17.2 17.9 17.2 18.4C17.2 19 16.5 19.5 16 19.5C15.5 19.5 14.8 19 14.8 18.4Z"
      fill="#3E2723"
    />
    <Path
      d="M14.5 20.6C15 21.3 15.5 21.5 16 21.5C16.5 21.5 17 21.3 17.5 20.6"
      stroke="#3E2723"
      strokeWidth="1.3"
      strokeLinecap="round"
    />
  </Svg>
);

/**
 * Custom Vector Mascot Icon for Bubu (Sultan) - Minimalist Cream Bear with Rose Ribbon
 */
export const BubuIcon: React.FC<IconProps> = ({ size = 24 }) => (
  <Svg width={size} height={size} viewBox="0 0 32 32" fill="none">
    {/* Ears */}
    <Circle cx="7.5" cy="8.5" r="4.5" fill="#FFFDF9" stroke="#6D4C41" strokeWidth="1.5" />
    <Circle cx="24.5" cy="8.5" r="4.5" fill="#FFFDF9" stroke="#6D4C41" strokeWidth="1.5" />
    <Circle cx="7.5" cy="8.5" r="2.2" fill="#F8BBD0" />
    <Circle cx="24.5" cy="8.5" r="2.2" fill="#F8BBD0" />
    {/* Head */}
    <Circle cx="16" cy="17.5" r="11" fill="#FFFDF9" stroke="#6D4C41" strokeWidth="1.5" />
    {/* Cute Bow on top right ear */}
    <Path
      d="M21 6.5C19.5 5 18 6.2 19 7.8C18 9 19.8 10 21 8.5L22 7.5L21 6.5Z"
      fill="#DB2777"
    />
    <Path
      d="M23 6.5C24.5 5 26 6.2 25 7.8C26 9 24.2 10 23 8.5L22 7.5L23 6.5Z"
      fill="#DB2777"
    />
    <Circle cx="22" cy="7.5" r="1.2" fill="#9D174D" />
    {/* Eyes */}
    <Circle cx="12" cy="16" r="1.6" fill="#3E2723" />
    <Circle cx="20" cy="16" r="1.6" fill="#3E2723" />
    <Circle cx="12.5" cy="15.5" r="0.5" fill="#FFFFFF" />
    <Circle cx="20.5" cy="15.5" r="0.5" fill="#FFFFFF" />
    {/* Rosy Cheeks */}
    <Circle cx="9" cy="18.5" r="2" fill="#F48FB1" opacity="0.65" />
    <Circle cx="23" cy="18.5" r="2" fill="#F48FB1" opacity="0.65" />
    {/* Nose & Smile */}
    <Path
      d="M14.9 18.2C14.9 17.7 15.4 17.4 16 17.4C16.6 17.4 17.1 17.7 17.1 18.2C17.1 18.7 16.5 19.2 16 19.2C15.5 19.2 14.9 18.7 14.9 18.2Z"
      fill="#5D4037"
    />
    <Path
      d="M14.4 20.3C14.9 21 15.5 21.2 16 21.2C16.5 21.2 17.1 21 17.6 20.3"
      stroke="#5D4037"
      strokeWidth="1.3"
      strokeLinecap="round"
    />
  </Svg>
);

/**
 * Minimalist Joint / Shared Account Icon (Overlapping Circles + Heart Center)
 */
export const JointCoupleIcon: React.FC<IconProps> = ({ size = 20, color = Colors.bubu.primary }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx="9" cy="12" r="6.5" stroke={Colors.dudu.primary} strokeWidth="1.8" fill={Colors.dudu.light} fillOpacity="0.6" />
    <Circle cx="15" cy="12" r="6.5" stroke={color} strokeWidth="1.8" fill={Colors.bubu.light} fillOpacity="0.6" />
    <Path
      d="M12 14.6C12 14.6 9.5 12.9 9.5 11.2C9.5 10.3 10.2 9.6 11 9.6C11.5 9.6 11.8 9.9 12 10.2C12.2 9.9 12.5 9.6 13 9.6C13.8 9.6 14.5 10.3 14.5 11.2C14.5 12.9 12 14.6 12 14.6Z"
      fill={color}
    />
  </Svg>
);

/**
 * Helper Badge Icon for Partner / Joint
 */
export const PartnerVectorIcon: React.FC<{
  partner: PartnerId | 'joint';
  size?: number;
}> = ({ partner, size = 18 }) => {
  if (partner === 'dudu') return <DuduIcon size={size} />;
  if (partner === 'bubu') return <BubuIcon size={size} />;
  return <JointCoupleIcon size={size} />;
};

/**
 * Side-by-side Dudu & Bubu Mini Icon for Savings Goal Track
 */
export const CoupleTrackIcon: React.FC<{ size?: number }> = ({ size = 32 }) => (
  <Svg width={size} height={size * 0.65} viewBox="0 0 46 28" fill="none">
    <G transform="translate(0, 0) scale(0.82)">
      <Circle cx="7.5" cy="8.5" r="4" fill="#4E342E" />
      <Circle cx="22.5" cy="8.5" r="4" fill="#4E342E" />
      <Circle cx="15" cy="16.5" r="10" fill="#795548" stroke="#4E342E" strokeWidth="1.5" />
      <Circle cx="15" cy="18.5" r="3.6" fill="#EFEBE9" />
      <Circle cx="11.5" cy="15" r="1.4" fill="#2D231E" />
      <Circle cx="18.5" cy="15" r="1.4" fill="#2D231E" />
    </G>
    <G transform="translate(19, 0) scale(0.82)">
      <Circle cx="7.5" cy="8.5" r="4" fill="#FFFDF9" stroke="#6D4C41" strokeWidth="1.5" />
      <Circle cx="22.5" cy="8.5" r="4" fill="#FFFDF9" stroke="#6D4C41" strokeWidth="1.5" />
      <Circle cx="15" cy="16.5" r="10" fill="#FFFDF9" stroke="#6D4C41" strokeWidth="1.5" />
      <Circle cx="11.5" cy="15" r="1.4" fill="#3E2723" />
      <Circle cx="18.5" cy="15" r="1.4" fill="#3E2723" />
      <Circle cx="9" cy="17.5" r="1.8" fill="#F48FB1" opacity="0.7" />
      <Circle cx="21" cy="17.5" r="1.8" fill="#F48FB1" opacity="0.7" />
    </G>
  </Svg>
);

/**
 * Minimalist Goal Target Flag Icon
 */
export const GoalFlagIcon: React.FC<IconProps> = ({ size = 16, color = Colors.couple.gold }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M5 21V4M5 4H19L16 8.5L19 13H5"
      stroke={color}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      fill={color}
      fillOpacity="0.18"
    />
  </Svg>
);

/**
 * Minimalist 4-Point Sparkle Vector Icon
 */
export const SparkleVectorIcon: React.FC<IconProps> = ({ size = 14, color = Colors.couple.gold }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M12 2L14.4 9.6L22 12L14.4 14.4L12 22L9.6 14.4L2 12L9.6 9.6L12 2Z"
      fill={color}
    />
  </Svg>
);

/**
 * Minimalist Bank Geometric Vector Emblem
 */
export const BankVectorIcon: React.FC<{ bank: BankType; size?: number }> = ({ bank, size = 16 }) => {
  const bankColors: Record<BankType, string> = {
    garanti: '#059669',
    akbank: '#DC2626',
    yapikredi: '#2563EB',
    isbank: '#1E293B',
    enpara: '#7C3AED',
    qnb: '#6D28D9',
    ziraat: '#B91C1C',
    other: '#52525B',
  };
  const fill = bankColors[bank] || '#52525B';

  return (
    <Svg width={size} height={size} viewBox="0 0 20 20" fill="none">
      <Rect x="2" y="4" width="16" height="12" rx="3" fill={fill} />
      <Rect x="2" y="7" width="16" height="2.2" fill="rgba(255,255,255,0.35)" />
      <Circle cx="14" cy="12.5" r="1.6" fill="#FFFFFF" opacity="0.85" />
    </Svg>
  );
};
