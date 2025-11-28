import React, { useEffect, useState } from 'react';
import { TouchableOpacity, Text, StyleSheet, ActivityIndicator, ViewStyle, Platform } from 'react-native';
import * as Google from 'expo-auth-session/providers/google';
import * as WebBrowser from 'expo-web-browser';
import { useAuth } from '../context/AuthContext';
import { colors, spacing, borderRadius, typography, shadows } from '../styles/theme';

// Must be called at module level for web
WebBrowser.maybeCompleteAuthSession();

interface GoogleSignInButtonProps {
  onError?: (error: string) => void;
  onSuccess?: () => void;
  disabled?: boolean;
  style?: ViewStyle;
}

export default function GoogleSignInButton({ onError, onSuccess, disabled = false, style }: GoogleSignInButtonProps) {
  const { signInWithGoogle, isLoading: authLoading } = useAuth();
  const [isProcessing, setIsProcessing] = useState(false);
  
  // Combined loading state
  const isLoading = authLoading || isProcessing;
  const webRedirectUri = process.env.EXPO_PUBLIC_API_URL;
  const nativeRedirectUri = 'https://auth.expo.io/@amahdi4/3drobe';
  
  const redirectUri = Platform.OS === 'web' ? webRedirectUri : nativeRedirectUri;

  const [request, response, promptAsync] = Google.useIdTokenAuthRequest({
    clientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
    iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID,
    redirectUri,
  });

  useEffect(() => {
    if (response?.type === 'success') {
      // With useIdTokenAuthRequest, the id_token is in response.params.id_token
      const idToken = response.params?.id_token;
      
      if (!idToken) {
        console.error('Google response:', JSON.stringify(response, null, 2));
        onError?.('Google sign-in did not return an ID token');
        return;
      }

      setIsProcessing(true);
      signInWithGoogle(idToken)
        .then(() => {
          onSuccess?.();
        })
        .catch((err: any) => {
          onError?.(err.message || 'Google sign-in failed');
        })
        .finally(() => {
          setIsProcessing(false);
        });
    } else if (response?.type === 'error') {
      onError?.(response.error?.message || 'Google sign-in was cancelled or failed');
    }
  }, [response]);

  return (
    <TouchableOpacity
      style={[styles.button, style, (disabled || !request) && styles.disabled]}
      onPress={() => promptAsync()}
      disabled={!request || disabled || isLoading}
    >
      {isLoading ? (
        <ActivityIndicator color={colors.text} />
      ) : (
        <Text style={styles.text}>Continue with Google</Text>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    backgroundColor: colors.primary,
    padding: spacing.lg,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: spacing.sm,
    ...shadows.glow,
  },
  text: {
    color: colors.text,
    fontWeight: typography.bold,
    fontSize: typography.md,
  },
  disabled: {
    opacity: 0.5,
  },
});
