import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';

import SuitAnimation from '../components/SuitAnimation';
import FormInput from '../components/FormInput';
import GlowButton from '../components/GlowButton';
import Alert from '../components/Alert';

export default function ChangePasswordScreen() {
  const navigation = useNavigation();

  const [email, setEmail] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleReset = async () => {
    setError(null);
    setMessage(null);

    if (!email) {
      setError('Please enter your email');
      return;
    }

    try {
      // TODO: Implement password reset endpoint on backend
      setMessage('Password reset link sent to your email!');
      setTimeout(() => {
        navigation.navigate('SignIn' as never);
      }, 2000);
    } catch (err: any) {
      setError(err.message || 'Failed to send reset link');
    }
  };

  return (
    <View style={styles.container}>
      {/* Back Button */}
      <TouchableOpacity 
        style={styles.backButton} 
        onPress={() => navigation.navigate('SignIn' as never)}
      >
        <Text style={styles.backButtonText}>← Back</Text>
      </TouchableOpacity>

      <SuitAnimation />

      <Text style={styles.title}>Reset Your Password</Text>

      {error && <Alert type="error" message={error} />}
      {message && <Alert type="success" message={message} />}

      <FormInput
        label="Email Address"
        placeholder="you@example.com"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
      />

      <GlowButton
        label="Send Reset Link"
        onPress={handleReset}
      />

      <TouchableOpacity onPress={() => navigation.navigate('SignIn' as never)}>
        <Text style={styles.link}>Back to Sign In</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0e1a2b',
    padding: 20,
    justifyContent: 'center',
  },
  backButton: {
    position: 'absolute',
    top: 50,
    left: 20,
    zIndex: 10,
  },
  backButtonText: {
    color: '#4aa8ff',
    fontSize: 18,
    fontWeight: '600',
  },
  title: {
    color: 'white',
    fontSize: 26,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 28,
  },
  link: {
    color: '#4aa8ff',
    textAlign: 'center',
    marginTop: 16,
    fontSize: 16,
    fontWeight: '500',
  },
});
