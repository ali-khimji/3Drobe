import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, spacing, borderRadius, typography } from '../../styles/theme';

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
    padding: spacing.md,
    borderRadius: borderRadius.sm,
    marginVertical: spacing.sm,
  },
  error: {
    backgroundColor: colors.errorBg,
    borderLeftWidth: 4,
    borderLeftColor: colors.error,
  },
  errorText: {
    color: colors.error,
    fontSize: typography.sm,
  },
  success: {
    backgroundColor: colors.successBg,
    borderLeftWidth: 4,
    borderLeftColor: colors.success,
  },
  successText: {
    color: colors.success,
    fontSize: typography.sm,
  },
  info: {
    backgroundColor: 'rgba(74, 168, 255, 0.1)',
    borderLeftWidth: 4,
    borderLeftColor: colors.primary,
  },
  infoText: {
    color: colors.primary,
    fontSize: typography.sm,
  },
});
