// Platform utilities for cross-platform compatibility
import { Platform, Alert } from 'react-native';

// Type guard to check if window is available (web environment)
const isWindowAvailable = (): boolean => {
  return typeof window !== 'undefined';
};

/**
 * Cross-platform alert that works on web and mobile
 */
export const showAlert = (
  title: string,
  message?: string,
  buttons?: Array<{
    text: string;
    onPress?: () => void;
    style?: 'default' | 'cancel' | 'destructive';
  }>
) => {
  if (Platform.OS === 'web' && isWindowAvailable()) {
    // Use window.confirm for web
    if (buttons && buttons.length > 1) {
      const confirmed = window.confirm(`${title}\n\n${message || ''}`);
      if (confirmed && buttons[1]?.onPress) {
        buttons[1].onPress();
      } else if (!confirmed && buttons[0]?.onPress) {
        buttons[0].onPress();
      }
    } else {
      window.alert(`${title}\n\n${message || ''}`);
      if (buttons && buttons[0]?.onPress) {
        buttons[0].onPress();
      }
    }
  } else {
    // Use native Alert for mobile
    Alert.alert(title, message, buttons);
  }
};

/**
 * Check if running on web platform
 */
export const isWeb = Platform.OS === 'web';

/**
 * Check if running on mobile platform
 */
export const isMobile = Platform.OS === 'ios' || Platform.OS === 'android';
