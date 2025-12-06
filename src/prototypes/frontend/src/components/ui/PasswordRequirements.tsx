import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../../styles/theme';

// Password validation requirements
export const PASSWORD_REQUIREMENTS = [
  { label: 'At least 8 characters', test: (p: string) => p.length >= 8 },
  { label: 'One uppercase letter', test: (p: string) => /[A-Z]/.test(p) },
  { label: 'One lowercase letter', test: (p: string) => /[a-z]/.test(p) },
  { label: 'One number', test: (p: string) => /\d/.test(p) },
  { label: 'One special character', test: (p: string) => /[!@#$%^&*(),.?":{}|<>_\-+=\[\]\\\/;'`~]/.test(p) },
];

// Check if password meets all requirements
export const isPasswordValid = (password: string): boolean => {
  return PASSWORD_REQUIREMENTS.every(req => req.test(password));
};

interface PasswordRequirementsProps {
  password: string;
}

export default function PasswordRequirements({ password }: PasswordRequirementsProps) {
  if (!password) return null;
  
  return (
    <View style={styles.requirementsContainer}>
      <Text style={styles.requirementsTitle}>Password Requirements:</Text>
      {PASSWORD_REQUIREMENTS.map((req, index) => {
        const isMet = req.test(password);
        return (
          <View key={index} style={styles.requirementRow}>
            <Text style={[styles.requirementIcon, isMet ? styles.requirementMet : styles.requirementUnmet]}>
              {isMet ? '✓' : '○'}
            </Text>
            <Text style={[styles.requirementText, isMet ? styles.requirementMetText : styles.requirementUnmetText]}>
              {req.label}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  requirementsContainer: {
    marginBottom: spacing.md,
    padding: spacing.sm,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 8,
  },
  requirementsTitle: {
    color: colors.textMuted,
    fontSize: typography.xs,
    marginBottom: spacing.xs,
    fontWeight: typography.bold,
  },
  requirementRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 2,
  },
  requirementIcon: {
    fontSize: typography.sm,
    marginRight: spacing.xs,
    width: 16,
  },
  requirementText: {
    fontSize: typography.xs,
  },
  requirementMet: {
    color: colors.success,
  },
  requirementUnmet: {
    color: colors.textMuted,
  },
  requirementMetText: {
    color: colors.text,
  },
  requirementUnmetText: {
    color: colors.textMuted,
  },
});
