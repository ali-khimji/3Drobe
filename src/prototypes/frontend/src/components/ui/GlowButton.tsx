import React from 'react';
import { TouchableOpacity, Text, StyleSheet, ViewStyle, ActivityIndicator } from 'react-native';
import { colors, spacing, borderRadius, typography, shadows } from '../../styles/theme';

interface GlowButtonProps {
  label: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: 'primary' | 'secondary' | 'outline';
  style?: ViewStyle;
}

export default function GlowButton({
  label,
  onPress,
  loading = false,
  disabled = false,
  variant = 'primary',
  style,
}: GlowButtonProps) {
  const variantStyles = {
    primary: styles.primaryButton,
    secondary: styles.secondaryButton,
    outline: styles.outlineButton,
  };

  const variantTextStyles = {
    primary: styles.primaryText,
    secondary: styles.secondaryText,
    outline: styles.outlineText,
  };

  return (
    <TouchableOpacity
      style={[styles.base, variantStyles[variant], style, disabled && styles.disabled]}
      onPress={onPress}
      disabled={disabled || loading}
    >
      {loading ? (
        <ActivityIndicator color={variant === 'outline' ? colors.primary : colors.text} />
      ) : (
        <Text style={variantTextStyles[variant]}>{label}</Text>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  base: {
    padding: spacing.lg,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    marginVertical: spacing.sm,
  },
  primaryButton: {
    backgroundColor: colors.backgroundDark,
    ...shadows.glow,
  },
  primaryText: {
    color: colors.text,
    fontSize: typography.lg,
    fontWeight: typography.bold,
  },
  secondaryButton: {
    backgroundColor: colors.primary,
    ...shadows.glow,
  },
  secondaryText: {
    color: colors.text,
    fontWeight: typography.bold,
    fontSize: typography.md,
  },
  outlineButton: {
    backgroundColor: 'transparent',
    borderWidth: 3,
    borderColor: colors.primary,
  },
  outlineText: {
    color: colors.primary,
    fontWeight: typography.semibold,
    fontSize: typography.md,
  },
  disabled: {
    opacity: 0.5,
  },
});
