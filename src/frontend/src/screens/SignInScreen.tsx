import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { GoogleSignin } from '@react-native-google-signin/google-signin';

import SuitAnimation from '../components/SuitAnimation';
import FormInput from '../components/FormInput';
import GlowButton from '../components/GlowButton';
import SocialButtons from '../components/SocialButtons';
import Alert from '../components/Alert';
import { useAuth } from '../context/AuthContext';

export default function SignInScreen() {
  const navigation = useNavigation();
  const { signIn, signInWithGoogle, isLoading } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSignIn = async () => {
    setError(null);

    if (!email || !password) {
      setError('Please fill in all fields');
      return;
    }

    try {
      await signIn(email, password);
      navigation.reset({
        index: 0,
        routes: [{ name: 'MainScreen' as never }],
      });
    } catch (err: any) {
      setError(err.message || 'Sign in failed');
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
    <ScrollView contentContainerStyle={styles.container}>
      <SuitAnimation />

      <Text style={styles.title}>Welcome Back</Text>

      {error && <Alert type="error" message={error} />}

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

      <GlowButton
        label="Sign In"
        onPress={handleSignIn}
        loading={isLoading}
        disabled={isLoading}
      />

      <TouchableOpacity onPress={() => navigation.navigate('ChangePassword' as never)}>
        <Text style={styles.link}>Forgot Password?</Text>
      </TouchableOpacity>

      <View style={styles.divider}>
        <View style={styles.line} />
        <Text style={styles.dividerText}>or</Text>
        <View style={styles.line} />
      </View>

      <SocialButtons
        onGooglePress={handleGoogleSignIn}
        onApplePress={() => {}}
        disabled={isLoading}
      />

      <TouchableOpacity onPress={() => navigation.navigate('SignUp' as never)}>
        <Text style={styles.link}>Don't have an account? Sign Up</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: '#0e1a2b',
    padding: 20,
    justifyContent: 'center',
  },
  title: {
    color: 'white',
    fontSize: 28,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 28,
  },
  link: {
    color: '#4aa8ff',
    textAlign: 'center',
    marginTop: 12,
    fontSize: 16,
    fontWeight: '500',
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 20,
  },
  line: {
    flex: 1,
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  dividerText: {
    color: 'rgba(255,255,255,0.5)',
    marginHorizontal: 12,
    fontSize: 14,
  },
});
