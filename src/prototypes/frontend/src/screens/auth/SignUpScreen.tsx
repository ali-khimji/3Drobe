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
import PasswordRequirementsComponent, { PASSWORD_REQUIREMENTS, isPasswordValid } from '../../components/ui/PasswordRequirements';
import { useAuth } from '../../context/AuthContext';
import { colors, spacing, typography } from '../../styles/theme';
import { showAlert } from '../../utils/platform';

type SignUpScreenNavigationProp = StackNavigationProp<RootStackParamList, 'SignUp'>;

// Email validation regex
const isValidEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

export default function SignUpScreen() {
  const navigation = useNavigation<SignUpScreenNavigationProp>();
  const { signUp, signIn } = useAuth();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState<'customer' | 'tailor'>('customer');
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

    if (!isPasswordValid(password)) {
      setError('Please meet all password requirements');
      return;
    }

    if (!passwordsMatch) {
      setError('Passwords do not match');
      return;
    }

    setIsSubmitting(true);
    
    const result = await signUp(name, email, password, role);

    if (!result.success) {
      setIsSubmitting(false);
      setError(result.error || 'Registration failed. Please try again.');
      return;
    }

    if (result.requiresApproval) {
      setIsSubmitting(false);
      showAlert(
        'Application Submitted!',
        'Please verify your email. Your tailor account will be reviewed by an admin. You will receive an email once approved.',
        [
          {
            text: 'OK',
            onPress: () => {
              setTimeout(() => {
                navigation.navigate('SignIn');
              }, 100);
            },
          },
        ]
      );
      return;
    }

    if (result.requiresVerification) {
      setIsSubmitting(false);
      showAlert(
        'Registration Successful!',
        'Please check your email to verify your account before signing in.',
        [
          {
            text: 'OK',
            onPress: () => {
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

          <View style={styles.roleToggle}>
            <TouchableOpacity
              style={[styles.roleOption, role === 'customer' && styles.roleOptionActive]}
              onPress={() => setRole('customer')}
            >
              <Text style={[styles.roleText, role === 'customer' && styles.roleTextActive]}>Customer</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.roleOption, role === 'tailor' && styles.roleOptionActive]}
              onPress={() => setRole('tailor')}
            >
              <Text style={[styles.roleText, role === 'tailor' && styles.roleTextActive]}>Tailor</Text>
            </TouchableOpacity>
          </View>

          {role === 'tailor' && (
            <Text style={styles.tailorNote}>
              Tailor accounts require admin approval before you can log in.
            </Text>
          )}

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
            error={password.length > 0 && !isPasswordValid(password) ? 'Password does not meet requirements' : undefined}
          />

          <PasswordRequirementsComponent password={password} />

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
  roleToggle: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 4,
    marginBottom: spacing.lg,
  },
  roleOption: {
    flex: 1,
    paddingVertical: spacing.sm,
    borderRadius: 10,
    alignItems: 'center',
  },
  roleOptionActive: {
    backgroundColor: colors.primary,
  },
  roleText: {
    color: colors.textMuted,
    fontSize: typography.md,
    fontWeight: typography.medium,
  },
  roleTextActive: {
    color: colors.text,
    fontWeight: typography.semibold,
  },
  tailorNote: {
    color: colors.warning,
    fontSize: typography.sm,
    textAlign: 'center',
    marginBottom: spacing.md,
    fontStyle: 'italic',
  },
});

