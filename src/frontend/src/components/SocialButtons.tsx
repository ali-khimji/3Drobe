import React from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity } from 'react-native';

const googleIcon = require('../../icons/google.png');
const appleIcon = require('../../icons/apple.png');

interface SocialButtonsProps {
  onGooglePress: () => void;
  onApplePress: () => void;
  disabled?: boolean;
}

const glow = {
  shadowColor: '#4aa8ff',
  shadowOffset: { width: 0, height: 0 },
  shadowOpacity: 0.8,
  shadowRadius: 18,
  elevation: 15,
};

export default function SocialButtons({
  onGooglePress,
  onApplePress,
  disabled = false,
}: SocialButtonsProps) {
  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={[styles.googleButton, disabled && styles.disabled]}
        onPress={onGooglePress}
        disabled={disabled}
      >
        <Image source={googleIcon} style={styles.icon} />
        <Text style={styles.text}>Continue with Google</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.appleButton, disabled && styles.disabled]}
        onPress={onApplePress}
        disabled={disabled}
      >
        <Image source={appleIcon} style={styles.icon} />
        <Text style={styles.text}>Continue with Apple</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 12,
  },
  googleButton: {
    flexDirection: 'row',
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 50,
    justifyContent: 'center',
    alignItems: 'center',
    ...glow,
  },
  appleButton: {
    flexDirection: 'row',
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 50,
    justifyContent: 'center',
    alignItems: 'center',
    ...glow,
  },
  icon: {
    width: 22,
    height: 22,
    marginRight: 10,
  },
  text: {
    fontSize: 18,
    fontWeight: '600',
  },
  disabled: {
    opacity: 0.5,
  },
});
