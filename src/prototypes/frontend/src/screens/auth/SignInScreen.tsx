import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../../navigation/RootNavigator';
import Checkbox from 'expo-checkbox';
import FormInput from '../../components/ui/FormInput';
import GlowButton from '../../components/ui/GlowButton';
import GoogleAuthButton from '../../components/auth/GoogleAuthButton';
import AppleAuthButton from '../../components/auth/AppleAuthButton';
import Alert from '../../components/ui/Alert';
import { useAuth } from '../../context/AuthContext';
import { colors, spacing, typography } from '../../styles/theme';

type SignInScreenNavigationProp = StackNavigationProp<RootStackParamList, 'SignIn'>;

// Email validation regex
const isValidEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

export default function SignInScreen() {
  const navigation = useNavigation<SignInScreenNavigationProp>();
  const { signIn } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true); // Default to true for better UX
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Validation states
  const emailInvalid = email.length > 0 && !isValidEmail(email);
  const emailValid = email.length > 0 && isValidEmail(email);

  const handleSignIn = async () => {
    // Clear previous error
    setError(null);

    // Client-side validation
    if (!email || !password) {
      setError('Please fill in all fields');
      return;
    }

    if (!isValidEmail(email)) {
      setError('Please enter a valid email address');
      return;
    }

    setIsSubmitting(true);
    
    // Call signIn - it now returns { success, error } instead of throwing
    const result = await signIn(email, password, rememberMe);
    
    setIsSubmitting(false);
    
    if (!result.success) {
      setError(result.error || 'Sign in failed. Please try again.');
    }
    // If successful, the AuthContext will update isAuthenticated
    // and RootNavigator will automatically navigate to AppStack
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
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={true}
      >
        {/* Back button to go back to previous screen */}
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backButton}>← Back</Text>
        </TouchableOpacity>

        <Text style={styles.title}>Welcome Back</Text>

        {error && <Alert type="error" message={error} />}

        <FormInput
          label="Email"
          placeholder="you@example.com"
          value={email}
          onChangeText={(text) => {
            setEmail(text);
            if (error) setError(null); // Clear error when user starts typing
          }}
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
          onChangeText={(text) => {
            setPassword(text);
            if (error) setError(null); // Clear error when user starts typing
          }}
          secureTextEntry
        />

        <View style={styles.rememberMeContainer}>
          <Checkbox
            value={rememberMe}
            onValueChange={setRememberMe}
            color={rememberMe ? colors.primary : undefined}
            style={styles.checkbox}
          />
          <Text style={styles.rememberMeText}>Remember Me</Text>
        </View>

        <GlowButton
          label={isSubmitting ? 'Signing In...' : 'Sign In'}
          onPress={handleSignIn}
          loading={isSubmitting}
          disabled={isSubmitting}
        />

        <TouchableOpacity 
          onPress={() => navigation.navigate('ChangePassword' as never)}
          disabled={isSubmitting}
        >
          <Text style={styles.link}>Forgot Password?</Text>
        </TouchableOpacity>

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
          onPress={() => navigation.navigate('SignUp')}
          disabled={isSubmitting}
        >
          <Text style={styles.link}>Don't have an account? Sign Up</Text>
        </TouchableOpacity>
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
    marginBottom: spacing.xxl,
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
  rememberMeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.lg,
    marginTop: spacing.xs,
  },
  checkbox: {
    marginRight: spacing.sm,
    borderRadius: 4,
    borderColor: colors.border,
  },
  rememberMeText: {
    color: colors.text,
    fontSize: typography.md,
  },
});
