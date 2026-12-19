import { Alert, Platform } from 'react-native';

/**
 * Cross-platform confirmation dialog that works on Web (window.confirm)
 * as well as iOS/Android (Alert.alert). react-native-web's Alert.alert is a no-op.
 */
export function confirmAction(
  title: string,
  message: string,
  onConfirm: () => void | Promise<void>,
  confirmText = 'Onayla'
): void {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    if (window.confirm(`${title}\n\n${message}`)) {
      onConfirm();
    }
    return;
  }

  Alert.alert(title, message, [
    { text: 'İptal', style: 'cancel' },
    {
      text: confirmText,
      style: 'destructive',
      onPress: () => {
        onConfirm();
      },
    },
  ]);
}
