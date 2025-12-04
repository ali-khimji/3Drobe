import React, { useState } from 'react';
import {
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert as RNAlert,
  StatusBar,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../../navigation/RootNavigator';
import FormInput from '../../components/ui/FormInput';
import GlowButton from '../../components/ui/GlowButton';
import GoogleAuthButton from '../../components/auth/GoogleAuthButton';
import AppleAuthButton from '../../components/auth/AppleAuthButton';
import Alert from '../../components/ui/Alert';
import { useAuth } from '../../context/AuthContext';
import { colors, spacing, typography } from '../../styles/theme';
import { showAlert } from '../../utils/platform';

type SignUpScreenNavigationProp = StackNavigationProp<RootStackParamList, 'SignUp'>;

// Email validation regex
const isValidEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

// Password validation requirements
const PASSWORD_REQUIREMENTS = [
  { label: 'At least 8 characters', test: (p: string) => p.length >= 8 },
  { label: 'One uppercase letter', test: (p: string) => /[A-Z]/.test(p) },
  { label: 'One lowercase letter', test: (p: string) => /[a-z]/.test(p) },
  { label: 'One number', test: (p: string) => /\d/.test(p) },
  { label: 'One special character', test: (p: string) => /[!@#$%^&*(),.?":{}|<>]/.test(p) },
];

const PasswordRequirements = ({ password }: { password: string }) => {
  if (!password) return null;
  
  return (
    <View style={styles.requirementsContainer}>
      <Text style={styles.requirementsTitle}>Password Requirements:</Text>
      {PASSWORD_REQUIREMENTS.map((req, index) => {
        const isMet = req.test(password);
        return (
          <View key={index} style={styles.requirementRow}>
            <Text style={[styles.requirementIcon, isMet ? styles.requirementMet : styles.requirementUnmet]}>
              {isMet ? '✓' : '○'}
            </Text>
            <Text style={[styles.requirementText, isMet ? styles.requirementMetText : styles.requirementUnmetText]}>
              {req.label}
            </Text>
          </View>
        );
      })}
    </View>
  );
};

export default function SignUpScreen() {
  const navigation = useNavigation<SignUpScreenNavigationProp>();
  const { signUp, signIn } = useAuth();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Validation states
  const passwordsMatch = password === confirmPassword && password.length > 0;
  const passwordMismatch = confirmPassword.length > 0 && !passwordsMatch;
  const emailInvalid = email.length > 0 && !isValidEmail(email);
  const emailValid = email.length > 0 && isValidEmail(email);

  const handleSignUp = async () => {
    // Clear previous error
    setError(null);

    // Client-side validation
    if (!name || !email || !password || !confirmPassword) {
      setError('Please fill in all fields');
      return;
    }

    if (!isValidEmail(email)) {
      setError('Please enter a valid email address');
      return;
    }

    if (!passwordsMatch) {
      setError('Passwords do not match');
      return;
    }

    // Check all password requirements
    const unmetRequirements = PASSWORD_REQUIREMENTS.filter(req => !req.test(password));
    if (unmetRequirements.length > 0) {
      setError('Please meet all password requirements');
      return;
    }

    setIsSubmitting(true);
    
    // Call signUp - it now returns { success, error, requiresVerification }
    const result = await signUp(name, email, password);
    
    if (!result.success) {
      setIsSubmitting(false);
      setError(result.error || 'Registration failed. Please try again.');
      return;
    }

    if (result.requiresVerification) {
      setIsSubmitting(false);
      // Show success message and redirect to sign in
      showAlert(
        'Registration Successful!',
        'Please check your email to verify your account before signing in.',
        [
          {
            text: 'OK',
            onPress: () => {
              // Use setTimeout to ensure navigation happens after alert dismisses
              setTimeout(() => {
                navigation.navigate('SignIn');
              }, 100);
            },
          },
        ]
      );
      return;
    }

    // If registration succeeded without requiring verification, sign in automatically
    const signInResult = await signIn(email, password, true);
    
    setIsSubmitting(false);
    
    if (!signInResult.success) {
      // Registration succeeded but auto sign-in failed, redirect to sign in page
      showAlert(
        'Registration Successful!',
        'Please sign in with your new account.',
        [
          {
            text: 'OK',
            onPress: () => {
              // Use setTimeout to ensure navigation happens after alert dismisses
              setTimeout(() => {
                navigation.navigate('SignIn');
              }, 100);
            },
          },
        ]
      );
    }
    // If sign-in succeeded, AuthContext will automatically navigate to HomeScreen
  };

  // Clear error when user starts typing
  const clearErrorOnChange = (setter: (value: string) => void) => (text: string) => {
    setter(text);
    if (error) setError(null);
  };

  // Clear error when screen loses focus
  useFocusEffect(
    React.useCallback(() => {
      return () => {
        setError(null);
      };
    }, [])
  );

  return (
    <SafeAreaView style={styles.flex} edges={['top']}>
      <StatusBar barStyle="light-content" backgroundColor={colors.background} />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={true}
        >
          <TouchableOpacity onPress={() => navigation.navigate('Welcome')}>
            <Text style={styles.backButton}>← Back</Text>
          </TouchableOpacity>

          <Text style={styles.title}>Create an Account</Text>

          {error && <Alert type="error" message={error} />}

          <FormInput
            label="Full Name"
            placeholder="John Doe"
            value={name}
            onChangeText={clearErrorOnChange(setName)}
            autoCapitalize="words"
            textContentType="name"
          />

          <FormInput
            label="Email"
            placeholder="you@example.com"
            value={email}
            onChangeText={clearErrorOnChange(setEmail)}
            keyboardType="email-address"
            autoCapitalize="none"
            textContentType="emailAddress"
            error={emailInvalid ? 'Please enter a valid email address' : undefined}
            isValid={emailValid}
          />

          <FormInput
            label="Password"
            placeholder="••••••••"
            value={password}
            onChangeText={clearErrorOnChange(setPassword)}
            secureTextEntry
          />

          <PasswordRequirements password={password} />

          <FormInput
            label="Confirm Password"
            placeholder="••••••••"
            value={confirmPassword}
            onChangeText={clearErrorOnChange(setConfirmPassword)}
            secureTextEntry
            error={passwordMismatch ? 'Passwords do not match' : undefined}
            isValid={passwordsMatch}
          />

          <GlowButton
            label={isSubmitting ? 'Creating Account...' : 'Create Account'}
            onPress={handleSignUp}
            loading={isSubmitting}
            disabled={isSubmitting}
            variant="secondary"
          />

          <View style={styles.divider}>
            <View style={styles.line} />
            <Text style={styles.dividerText}>or</Text>
            <View style={styles.line} />
          </View>

          <GoogleAuthButton
            onError={setError}
            disabled={isSubmitting}
          />

          <AppleAuthButton
            onError={setError}
            disabled={isSubmitting}
          />

          <TouchableOpacity 
            onPress={() => navigation.navigate('SignIn')}
            disabled={isSubmitting}
          >
            <Text style={styles.link}>Already have an account? Sign In</Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: colors.background,
  },
  container: {
    flexGrow: 1,
    backgroundColor: colors.background,
    padding: spacing.xl,
    paddingTop: spacing.lg,
    paddingBottom: 40,
    justifyContent: 'flex-start',
  },
  backButton: {
    color: colors.textLink,
    fontSize: typography.lg,
    marginVertical: spacing.sm,
    fontWeight: typography.semibold,
  },
  title: {
    color: colors.text,
    fontSize: typography.xxl,
    fontWeight: typography.bold,
    textAlign: 'center',
    marginBottom: spacing.xl,
  },
  link: {
    color: colors.textLink,
    textAlign: 'center',
    marginTop: spacing.md,
    fontSize: typography.md,
    fontWeight: typography.medium,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: spacing.xl,
  },
  line: {
    flex: 1,
    height: 1,
    backgroundColor: colors.border,
  },
  dividerText: {
    color: colors.textMuted,
    marginHorizontal: spacing.md,
    fontSize: typography.sm,
  },
  requirementsContainer: {
    marginBottom: spacing.md,
    padding: spacing.sm,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 8,
  },
  requirementsTitle: {
    color: colors.textMuted,
    fontSize: typography.xs,
    marginBottom: spacing.xs,
    fontWeight: typography.bold,
  },
  requirementRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 2,
  },
  requirementIcon: {
    fontSize: typography.sm,
    marginRight: spacing.xs,
    width: 16,
  },
  requirementText: {
    fontSize: typography.xs,
  },
  requirementMet: {
    color: colors.success,
  },
  requirementUnmet: {
    color: colors.textMuted,
  },
  requirementMetText: {
    color: colors.text,
  },
  requirementUnmetText: {
    color: colors.textMuted,
  },
});

