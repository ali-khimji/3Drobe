import React from 'react';
import { TextInput, StyleSheet, TextInputProps, View, Text, Platform } from 'react-native';
import { colors, spacing, borderRadius, typography } from '../styles/theme';

interface FormInputProps extends TextInputProps {
  label?: string;
  error?: string;
  isValid?: boolean;
}

export default function FormInput({
  label,
  error,
  isValid,
  secureTextEntry,
  ...props
}: FormInputProps) {
  return (
    <View style={styles.container}>
      {label && <Text style={styles.label}>{label}</Text>}
      <TextInput
        style={[
          styles.input,
          error && styles.inputError,
          isValid && styles.inputValid,
        ]}
        placeholderTextColor={colors.inputPlaceholder}
        secureTextEntry={secureTextEntry}
        // Disable iOS password autofill suggestions
        textContentType={secureTextEntry ? 'oneTimeCode' : props.textContentType}
        autoComplete={secureTextEntry ? 'off' : props.autoComplete}
        {...props}
      />
      {error && <Text style={styles.errorText}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: spacing.md,
  },
  label: {
    color: colors.primary,
    fontSize: typography.sm,
    fontWeight: typography.semibold,
    marginBottom: spacing.sm,
  },
  input: {
    backgroundColor: colors.inputBackground,
    padding: spacing.lg,
    borderRadius: borderRadius.md,
    fontSize: typography.md,
    borderWidth: 1,
    borderColor: colors.inputBorder,
  },
  inputError: {
    borderWidth: 2,
    borderColor: colors.error,
  },
  inputValid: {
    borderWidth: 2,
    borderColor: colors.success,
  },
  errorText: {
    color: colors.error,
    fontSize: typography.xs,
    marginTop: spacing.xs,
  },
});
