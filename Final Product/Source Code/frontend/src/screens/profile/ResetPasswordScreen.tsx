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
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import FormInput from '../../components/ui/FormInput';
import GlowButton from '../../components/ui/GlowButton';
import Alert from '../../components/ui/Alert';
import PasswordRequirementsComponent, { isPasswordValid } from '../../components/ui/PasswordRequirements';
import { colors, spacing, typography } from '../../styles/theme';
import { authService } from '../../services/authService';
import { showAlert } from '../../utils/platform';
import { RootStackParamList } from '../../navigation/types';

type ResetPasswordScreenNavigationProp = StackNavigationProp<RootStackParamList, 'ResetPassword'>;

export default function ResetPasswordScreen() {
  const navigation = useNavigation<ResetPasswordScreenNavigationProp>();

  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Validation states
  const passwordsMatch = newPassword === confirmPassword && newPassword.length > 0;
  const passwordMismatch = confirmPassword.length > 0 && !passwordsMatch;

  const handleResetPassword = async () => {
    setError(null);

    if (!oldPassword || !newPassword || !confirmPassword) {
      setError('Please fill in all fields');
      return;
    }

    if (!isPasswordValid(newPassword)) {
      setError('New password does not meet requirements');
      return;
    }

    if (!passwordsMatch) {
      setError('Passwords do not match');
      return;
    }

    setIsSubmitting(true);
    
    const result = await authService.changePassword(oldPassword, newPassword);
    
    setIsSubmitting(false);
    
    if (!result.success) {
      setError(result.error?.message || 'Failed to change password');
    } else {
      showAlert(
        'Password Changed Successfully',
        'Your password has been updated.',
        [
          {
            text: 'OK',
            onPress: () => {
              navigation.goBack();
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
              onPress={() => navigation.goBack()}
              disabled={isSubmitting}
              activeOpacity={isSubmitting ? 1 : 0.7}
            >
              <Ionicons 
                name="arrow-back" 
                size={24} 
                color={isSubmitting ? colors.textSecondary : colors.primary} 
              />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Change Password</Text>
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
              Enter your current password and choose a new one.
            </Text>

            {error && <Alert type="error" message={error} />}

            <FormInput
              label="Current Password"
              placeholder="••••••••"
              value={oldPassword}
              onChangeText={(text) => {
                setOldPassword(text);
                if (error) setError(null);
              }}
              secureTextEntry
            />

            <FormInput
              label="New Password"
              placeholder="••••••••"
              value={newPassword}
              onChangeText={(text) => {
                setNewPassword(text);
                if (error) setError(null);
              }}
              secureTextEntry
              error={newPassword.length > 0 && !isPasswordValid(newPassword) ? 'Password does not meet requirements' : undefined}
            />

            <PasswordRequirementsComponent password={newPassword} />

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
              label={isSubmitting ? 'Changing...' : 'Change Password'}
              onPress={handleResetPassword}
              loading={isSubmitting}
              disabled={isSubmitting}
            />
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
});
