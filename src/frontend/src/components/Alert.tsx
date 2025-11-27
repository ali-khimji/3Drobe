import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

interface AlertProps {
  type: 'error' | 'success' | 'info';
  message: string;
}

export default function Alert({ type, message }: AlertProps) {
  const typeStyles = {
    error: styles.error,
    success: styles.success,
    info: styles.info,
  };

  const typeTextStyles = {
    error: styles.errorText,
    success: styles.successText,
    info: styles.infoText,
  };

  return (
    <View style={[styles.container, typeStyles[type]]}>
      <Text style={typeTextStyles[type]}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 12,
    borderRadius: 8,
    marginVertical: 8,
  },
  error: {
    backgroundColor: 'rgba(255, 0, 0, 0.1)',
    borderLeftWidth: 4,
    borderLeftColor: 'red',
  },
  errorText: {
    color: '#cc0000',
    fontSize: 14,
  },
  success: {
    backgroundColor: 'rgba(0, 255, 0, 0.1)',
    borderLeftWidth: 4,
    borderLeftColor: 'green',
  },
  successText: {
    color: '#00aa00',
    fontSize: 14,
  },
  info: {
    backgroundColor: 'rgba(74, 168, 255, 0.1)',
    borderLeftWidth: 4,
    borderLeftColor: '#4aa8ff',
  },
  infoText: {
    color: '#4aa8ff',
    fontSize: 14,
  },
});
