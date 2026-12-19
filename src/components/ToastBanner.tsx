import React, { useEffect, useRef } from 'react';
import { Animated, Text, StyleSheet, ActivityIndicator, TouchableOpacity, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../constants/theme';

export type ToastType = 'loading' | 'success' | 'error';

export interface ToastState {
  type: ToastType;
  message: string;
}

interface Props {
  toast: ToastState | null;
  onDismiss: () => void;
}

export const ToastBanner: React.FC<Props> = ({ toast, onDismiss }) => {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(-20)).current;

  useEffect(() => {
    const useNative = Platform.OS !== 'web';
    if (!toast) {
      Animated.parallel([
        Animated.timing(opacity, { toValue: 0, duration: 150, useNativeDriver: useNative }),
        Animated.timing(translateY, { toValue: -20, duration: 150, useNativeDriver: useNative }),
      ]).start();
      return;
    }

    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 180, useNativeDriver: useNative }),
      Animated.timing(translateY, { toValue: 0, duration: 180, useNativeDriver: useNative }),
    ]).start();

    if (toast.type === 'loading') return;

    const timer = setTimeout(onDismiss, toast.type === 'error' ? 4200 : 2800);
    return () => clearTimeout(timer);
  }, [toast, onDismiss, opacity, translateY]);

  if (!toast) return null;

  const isError = toast.type === 'error';
  const isSuccess = toast.type === 'success';

  return (
    <Animated.View
      style={[
        styles.wrapper,
        {
          opacity,
          transform: [{ translateY }],
        },
      ]}
      pointerEvents="box-none"
    >
      <TouchableOpacity
        activeOpacity={0.9}
        onPress={onDismiss}
        style={[
          styles.banner,
          isError && styles.bannerError,
          isSuccess && styles.bannerSuccess,
        ]}
      >
        {toast.type === 'loading' ? (
          <ActivityIndicator size="small" color="#FFFFFF" />
        ) : (
          <Ionicons
            name={isError ? 'alert-circle' : 'checkmark-circle'}
            size={17}
            color="#FFFFFF"
          />
        )}
        <Text style={styles.text} numberOfLines={2}>
          {toast.message}
        </Text>
      </TouchableOpacity>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    top: 12,
    left: 16,
    right: 16,
    zIndex: 9999,
    alignItems: 'center',
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.textPrimary,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    maxWidth: 420,
    width: '100%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.16,
    shadowRadius: 8,
    elevation: 6,
  },
  bannerSuccess: {
    backgroundColor: '#15803D',
  },
  bannerError: {
    backgroundColor: Colors.expense,
  },
  text: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '600',
  },
});
