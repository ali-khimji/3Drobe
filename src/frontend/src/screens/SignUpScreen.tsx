import React, { useState } from 'react';
import {
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert as RNAlert,
} from 'react-native';
import { useNavigation, useRoute, RouteProp, useFocusEffect } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../navigation/RootNavigator';

import SuitAnimation from '../components/SuitAnimation';
import FormInput from '../components/FormInput';
import GlowButton from '../components/GlowButton';
import GoogleAuthButton from '../components/GoogleAuthButton';
import Alert from '../components/Alert';
import { useAuth } from '../context/AuthContext';
import { colors, spacing, typography } from '../styles/theme';

type SignUpScreenNavigationProp = StackNavigationProp<RootStackParamList, 'SignUp'>;
type SignUpScreenRouteProp = RouteProp<RootStackParamList, 'SignUp'>;

// Email validation regex
const isValidEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

export default function SignUpScreen() {
  const navigation = useNavigation<SignUpScreenNavigationProp>();
  const route = useRoute<SignUpScreenRouteProp>();
  const { signUp } = useAuth();

  // Initialize showEmailForm based on route params
  const [showEmailForm, setShowEmailForm] = useState(route.params?.showEmailForm ?? false);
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

    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    setIsSubmitting(true);
    
    // Call signUp - it now returns { success, error, requiresVerification }
    const result = await signUp(name, email, password);
    
    setIsSubmitting(false);
    
    if (!result.success) {
      setError(result.error || 'Registration failed. Please try again.');
    } else if (result.requiresVerification) {
      // Show success message and redirect to sign in
      RNAlert.alert(
        'Registration Successful!',
        'Please check your email to verify your account before signing in.',
        [
          {
            text: 'OK',
            onPress: () => navigation.navigate('SignIn' as never),
          },
        ]
      );
    }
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
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={[
          styles.container,
          showEmailForm && styles.containerForm
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={true}
      >
        {/* Hide animation in email form to save space */}
        {!showEmailForm && <SuitAnimation />}

        {showEmailForm ? (
          <>
            <TouchableOpacity onPress={() => setShowEmailForm(false)}>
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

            <TouchableOpacity 
              onPress={() => navigation.navigate('SignIn' as never)}
              disabled={isSubmitting}
            >
              <Text style={styles.link}>Already have an account? Sign In</Text>
            </TouchableOpacity>
          </>
        ) : (
          <>
            <Text style={styles.title}>Get Started</Text>

            {error && <Alert type="error" message={error} />}

            {/* Buttons stacked vertically */}
            <GoogleAuthButton 
              onError={setError}
              disabled={isSubmitting}
            />

            <GlowButton
              label="Sign Up with Email"
              onPress={() => setShowEmailForm(true)}
              variant="outline"
              disabled={isSubmitting}
            />

            <View style={styles.divider}>
              <View style={styles.line} />
              <Text style={styles.dividerText}>or</Text>
              <View style={styles.line} />
            </View>

            <TouchableOpacity 
              onPress={() => navigation.navigate('SignIn' as never)}
              disabled={isSubmitting}
            >
              <Text style={styles.link}>Already have an account? Sign In</Text>
            </TouchableOpacity>
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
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
    justifyContent: 'center',
  },
  containerForm: {
    justifyContent: 'flex-start',
    paddingTop: spacing.xxl + 20,
    paddingBottom: 40,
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
});
