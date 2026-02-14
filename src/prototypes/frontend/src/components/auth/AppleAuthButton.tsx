import { Platform, StyleSheet, View } from 'react-native';
import * as AppleAuthentication from 'expo-apple-authentication';
import { useAuth } from '../../context/AuthContext';
import { spacing, borderRadius } from '../../styles/theme';

const APPLE_CLIENT_ID = process.env.EXPO_PUBLIC_APPLE_CLIENT_ID;

interface AppleAuthButtonProps {
  onError: (message: string) => void;
  disabled?: boolean;
}

export default function AppleAuthButton({ onError, disabled }: AppleAuthButtonProps) {
  const { signInWithApple } = useAuth();

  // Only show on iOS and when Apple credentials are configured
  if (Platform.OS !== 'ios' || !APPLE_CLIENT_ID) return null;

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
