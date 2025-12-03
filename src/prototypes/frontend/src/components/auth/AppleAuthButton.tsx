import React from 'react';
import { Platform, StyleSheet, View, TouchableOpacity, Text, Alert } from 'react-native';
import { showAlert } from '../../utils/platform';
import * as AppleAuthentication from 'expo-apple-authentication';
import { useAuth } from '../../context/AuthContext';
import { spacing, colors, typography, borderRadius } from '../../styles/theme';

interface AppleAuthButtonProps {
  onError: (message: string) => void;
  disabled?: boolean;
}

export default function AppleAuthButton({ onError, disabled }: AppleAuthButtonProps) {
  const { signInWithApple } = useAuth();

  if (Platform.OS !== 'ios') return null;

  const handlePress = () => {
    showAlert('Coming Soon', 'Apple Sign In will be available in a future update.');
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={[styles.button, disabled && styles.disabled]}
        onPress={handlePress}
        disabled={disabled}
        activeOpacity={0.8}
      >
        <Text style={styles.text}>Continue with Apple</Text>
      </TouchableOpacity>

      {/* APPLE SIGN IN - COMMENTED OUT UNTIL IMPLEMENTATION
      <AppleAuthentication.AppleAuthenticationButton
        buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
        buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.WHITE_OUTLINE}
        cornerRadius={12}
        style={styles.button}
        onPress={async () => {
          if (disabled) return;
          try {
            const credential = await AppleAuthentication.signInAsync({
              requestedScopes: [
                AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
                AppleAuthentication.AppleAuthenticationScope.EMAIL,
              ],
            });
            
            const result = await signInWithApple(
              credential.identityToken!,
              credential.email,
              credential.fullName
            );

            if (!result.success) {
              onError(result.error || 'Apple Sign In failed');
            }
          } catch (e: any) {
            if (e.code === 'ERR_CANCELED') {
              // User canceled, do nothing
            } else {
              onError('Apple Sign In failed. Please try again.');
              console.error(e);
            }
          }
        }}
      />
      */}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    marginBottom: spacing.sm,
  },
  button: {
    backgroundColor: '#ffffff',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 44,
    paddingHorizontal: spacing.lg,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  text: {
    color: '#333333',
    fontWeight: typography.semibold,
    fontSize: typography.md,
  },
  disabled: {
    opacity: 0.5,
  },
});
