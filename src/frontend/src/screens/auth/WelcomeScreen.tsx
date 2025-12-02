import React, { useState } from 'react';
import {
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../../navigation/types';
import SuitAnimation from '../../components/animations/SuitAnimation';
import GlowButton from '../../components/ui/GlowButton';
import GoogleAuthButton from '../../components/auth/GoogleAuthButton';
import AppleAuthButton from '../../components/auth/AppleAuthButton';
import Alert from '../../components/ui/Alert';
import { colors, spacing, typography } from '../../styles/theme';

type WelcomeScreenNavigationProp = StackNavigationProp<RootStackParamList, 'Welcome'>;

export default function WelcomeScreen() {
  const navigation = useNavigation<WelcomeScreenNavigationProp>();
  const [error, setError] = useState<string | null>(null);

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
          <SuitAnimation />

          <Text style={styles.title}>Get Started</Text>

          {error && <Alert type="error" message={error} />}

          {/* Google Sign In */}
          <GoogleAuthButton 
            onError={setError}
          />

          {/* Apple Sign In (iOS only) */}
          <AppleAuthButton
            onError={setError}
          />

          {/* Sign Up with Email */}
          <GlowButton
            label="Sign Up with Email"
            onPress={() => navigation.navigate('SignUp')}
            variant="outline"
          />

          <View style={styles.divider}>
            <View style={styles.line} />
            <Text style={styles.dividerText}>or</Text>
            <View style={styles.line} />
          </View>

          <TouchableOpacity 
            onPress={() => navigation.navigate('SignIn')}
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
    paddingTop: 5,
    justifyContent: 'flex-start',
  },
  title: {
    color: colors.text,
    fontSize: typography.xxl,
    fontWeight: typography.bold,
    textAlign: 'center',
    marginTop: spacing.lg,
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
