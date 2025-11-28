import React, { useEffect, useState } from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  ActivityIndicator,
  ViewStyle,
  View,
  Image,
} from 'react-native';
import * as Google from 'expo-auth-session/providers/google';
import * as WebBrowser from 'expo-web-browser';
import { useAuth } from '../context/AuthContext';
import { colors, spacing, borderRadius, typography } from '../styles/theme';

// Required for web auth session completion
WebBrowser.maybeCompleteAuthSession();
const GOOGLE_LOGO = require('../../icons/google.png');

interface GoogleAuthButtonProps {
  onError?: (error: string) => void;
  onSuccess?: () => void;
  disabled?: boolean;
  style?: ViewStyle;
  label?: string;
}

export default function GoogleAuthButton({
  onError,
  onSuccess,
  disabled = false,
  style,
  label = 'Continue with Google',
}: GoogleAuthButtonProps) {
  const { signInWithGoogle } = useAuth();
  const [isProcessing, setIsProcessing] = useState(false);

  const [request, response, promptAsync] = Google.useIdTokenAuthRequest({
    clientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
    iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID,
    androidClientId: process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID,
  });

  useEffect(() => {
    const handleGoogleResponse = async () => {
      if (response?.type === 'success') {
        const idToken = response.params?.id_token;
        if (!idToken) {
          onError?.('Google did not return an ID token');
          return;
        }

        setIsProcessing(true);
        
        const result = await signInWithGoogle(idToken);
        
        setIsProcessing(false);
        
        if (result.success) {
          onSuccess?.();
        } else {
          onError?.(result.error || 'Google sign-in failed');
        }
      }

      if (response?.type === 'error') {
        onError?.(response.error?.message || 'Google sign-in failed');
      }
    };

    handleGoogleResponse();
  }, [response]);

  return (
    <TouchableOpacity
      style={[styles.button, style, (disabled || !request) && styles.disabled]}
      onPress={() => promptAsync()}
      disabled={!request || disabled || isProcessing}
      activeOpacity={0.8}
    >
      {isProcessing ? (
        <ActivityIndicator color={colors.background} size="small" />
      ) : (
        <View style={styles.content}>
          <View style={styles.iconContainer}>
            <Image 
              source={GOOGLE_LOGO}
              style={styles.googleIcon}
              resizeMode="contain"
            />
          </View>
          <Text style={styles.text}>{label}</Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    backgroundColor: '#ffffff',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconContainer: {
    width: 24,
    height: 24,
    marginRight: spacing.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  googleIcon: {
    width: 20,
    height: 20,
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
