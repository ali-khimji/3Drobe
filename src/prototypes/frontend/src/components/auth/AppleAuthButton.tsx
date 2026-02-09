import React from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import * as AppleAuthentication from 'expo-apple-authentication';
import { useAuth } from '../../context/AuthContext';
import { spacing, colors, borderRadius } from '../../styles/theme';

interface AppleAuthButtonProps {
  onError: (message: string) => void;
  disabled?: boolean;
}

export default function AppleAuthButton({ onError, disabled }: AppleAuthButtonProps) {
  const { signInWithApple } = useAuth();

  if (Platform.OS !== 'ios') return null;

  return (
    <View style={styles.container}>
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
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    marginBottom: spacing.sm,
  },
  button: {
    borderRadius: borderRadius.md,
  },
});
