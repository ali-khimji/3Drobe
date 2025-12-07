import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert as RNAlert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp, useFocusEffect } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import FormInput from '../../components/ui/FormInput';
import GlowButton from '../../components/ui/GlowButton';
import Alert from '../../components/ui/Alert';
import { colors, spacing, typography } from '../../styles/theme';
import { authService } from '../../services/authService';
import { showAlert } from '../../utils/platform';
import { RootStackParamList } from '../../navigation/types';

type ResetPasswordScreenRouteProp = RouteProp<RootStackParamList, 'ResetPassword'>;

export default function ResetPasswordScreen() {
  const navigation = useNavigation();
  const route = useRoute<ResetPasswordScreenRouteProp>();
  
  const token = route.params?.token || '';

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Validation states
  const passwordsMatch = newPassword === confirmPassword && newPassword.length > 0;
  const passwordMismatch = confirmPassword.length > 0 && !passwordsMatch;

  const handleResetPassword = async () => {
    setError(null);

    if (!newPassword || !confirmPassword) {
      setError('Please fill in all fields');
      return;
    }

    if (newPassword.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    if (!passwordsMatch) {
      setError('Passwords do not match');
      return;
    }

    if (!token) {
      setError('Invalid reset token. Please request a new password reset link.');
      return;
    }

    setIsSubmitting(true);
    
    const result = await authService.resetPassword(token, newPassword);
    
    setIsSubmitting(false);
    
    if (!result.success) {
      setError(result.error?.message || 'Failed to reset password');
    } else {
      showAlert(
        'Password Reset Successful',
        'Your password has been reset. You can now sign in with your new password.',
        [
          {
            text: 'OK',
            onPress: () => {
              // Use setTimeout to ensure navigation happens after alert dismisses
              setTimeout(() => {
                navigation.navigate('SignIn' as never);
              }, 100);
            },
          },
        ]
      );
    }
  };

  // Clear errors when screen loses focus
  useFocusEffect(
    React.useCallback(() => {
      return () => {
        setError(null);
      };
    }, [])
  );

  return (
    <LinearGradient
      colors={[colors.background, colors.backgroundDark]}
      style={styles.container}
    >
      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          {/* Header with Back Button */}
          <View style={styles.header}>
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => navigation.navigate('SignIn' as never)}
            >
              <Ionicons name="arrow-back" size={24} color={colors.primary} />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Reset Password</Text>
            <View style={{ width: 40 }} />
          </View>

          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.iconContainer}>
              <Ionicons name="key-outline" size={48} color={colors.primary} />
            </View>

            <Text style={styles.description}>
              Enter your new password below.
            </Text>

            {error && <Alert type="error" message={error} />}

            <FormInput
              label="New Password"
              placeholder="••••••••"
              value={newPassword}
              onChangeText={(text) => {
                setNewPassword(text);
                if (error) setError(null);
              }}
              secureTextEntry
            />

            <FormInput
              label="Confirm New Password"
              placeholder="••••••••"
              value={confirmPassword}
              onChangeText={(text) => {
                setConfirmPassword(text);
                if (error) setError(null);
              }}
              secureTextEntry
              error={passwordMismatch ? 'Passwords do not match' : undefined}
              isValid={passwordsMatch}
            />

            <GlowButton
              label={isSubmitting ? 'Resetting...' : 'Reset Password'}
              onPress={handleResetPassword}
              loading={isSubmitting}
              disabled={isSubmitting}
            />

            <TouchableOpacity 
              style={styles.linkContainer}
              onPress={() => navigation.navigate('SignIn' as never)}
            >
              <Text style={styles.link}>Back to Sign In</Text>
            </TouchableOpacity>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    paddingTop: Platform.OS === 'ios' ? spacing.md : spacing.lg,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: typography.xl,
    fontWeight: typography.bold,
    color: colors.text,
  },
  scrollContent: {
    flexGrow: 1,
    padding: spacing.xl,
    paddingTop: spacing.xxl,
  },
  iconContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: `${colors.primary}20`,
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'center',
    marginBottom: spacing.xl,
  },
  description: {
    color: colors.textSecondary,
    fontSize: typography.md,
    textAlign: 'center',
    marginBottom: spacing.xl,
    lineHeight: 24,
  },
  linkContainer: {
    marginTop: spacing.lg,
    alignItems: 'center',
  },
  link: {
    color: colors.textLink,
    fontSize: typography.md,
    fontWeight: typography.medium,
  },
});
