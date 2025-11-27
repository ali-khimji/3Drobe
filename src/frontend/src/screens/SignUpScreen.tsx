import React, { useState } from 'react';
import {
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { GoogleSignin } from '@react-native-google-signin/google-signin';

import SuitAnimation from '../components/SuitAnimation';
import FormInput from '../components/FormInput';
import GlowButton from '../components/GlowButton';
import SocialButtons from '../components/SocialButtons';
import Alert from '../components/Alert';
import { useAuth } from '../context/AuthContext';

export default function SignUpScreen() {
  const navigation = useNavigation();
  const { signUp, signInWithGoogle, isLoading } = useAuth();

  const [showEmailForm, setShowEmailForm] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const passwordsMatch = password === confirmPassword && password.length > 0;
  const passwordMismatch = confirmPassword.length > 0 && !passwordsMatch;

  const handleSignUp = async () => {
    setError(null);
    setSuccess(null);

    if (!name || !email || !password) {
      setError('Please fill in all fields');
      return;
    }

    if (!passwordsMatch) {
      setError('Passwords do not match');
      return;
    }

    try {
      await signUp(name, email, password);
      setSuccess('Account created! 🎉');
      setTimeout(() => {
        navigation.reset({
          index: 0,
          routes: [{ name: 'MainScreen' as never }],
        });
      }, 1000);
    } catch (err: any) {
      setError(err.message || 'Sign up failed');
    }
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    try {
      await GoogleSignin.hasPlayServices();
      const userInfo = await GoogleSignin.signIn();
      const idToken = (userInfo as any).idToken;

      if (!idToken) throw new Error('Google sign-in did not return an idToken');

      await signInWithGoogle(idToken);
      navigation.reset({
        index: 0,
        routes: [{ name: 'MainScreen' as never }],
      });
    } catch (err: any) {
      setError(err.message || 'Google sign-in failed');
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        <SuitAnimation />

        {showEmailForm ? (
          <>
            <TouchableOpacity onPress={() => setShowEmailForm(false)}>
              <Text style={styles.backButton}>← Back</Text>
            </TouchableOpacity>

            <Text style={styles.title}>Create an Account</Text>

            {error && <Alert type="error" message={error} />}
            {success && <Alert type="success" message={success} />}

            <FormInput
              label="Full Name"
              placeholder="John Doe"
              value={name}
              onChangeText={setName}
              autoCapitalize="words"
            />

            <FormInput
              label="Email"
              placeholder="you@example.com"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />

            <FormInput
              label="Password"
              placeholder="••••••••"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
            />

            <FormInput
              label="Confirm Password"
              placeholder="••••••••"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              secureTextEntry
              error={passwordMismatch ? 'Passwords do not match' : undefined}
              isValid={passwordsMatch}
            />

            <GlowButton
              label="Sign Up"
              onPress={handleSignUp}
              loading={isLoading}
              disabled={isLoading}
            />

            <TouchableOpacity onPress={() => navigation.navigate('SignIn' as never)}>
              <Text style={styles.link}>Already have an account? Sign In</Text>
            </TouchableOpacity>

            <SocialButtons
              onGooglePress={handleGoogleSignIn}
              onApplePress={() => {}}
              disabled={isLoading}
            />
          </>
        ) : (
          <>
            <Text style={styles.title}>Get Started</Text>

            {error && <Alert type="error" message={error} />}

            <SocialButtons
              onGooglePress={handleGoogleSignIn}
              onApplePress={() => {}}
              disabled={isLoading}
            />

            <GlowButton
              label="Sign Up with Email"
              onPress={() => setShowEmailForm(true)}
              variant="secondary"
              style={{ marginTop: 16 }}
              disabled={isLoading}
            />

            <TouchableOpacity onPress={() => navigation.navigate('SignIn' as never)}>
              <Text style={styles.link}>Already have an account? Sign In</Text>
            </TouchableOpacity>

            <GlowButton
              label="Continue to App (Test)"
              onPress={() => navigation.navigate('MainScreen' as never)}
              variant="outline"
              style={{ marginTop: 16 }}
            />
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: '#0e1a2b',
    padding: 20,
  },
  backButton: {
    color: '#4aa8ff',
    fontSize: 18,
    marginVertical: 10,
    fontWeight: '600',
  },
  title: {
    color: 'white',
    fontSize: 28,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 20,
  },
  link: {
    color: '#4aa8ff',
    textAlign: 'center',
    marginTop: 14,
    fontSize: 16,
    fontWeight: '500',
  },
});
