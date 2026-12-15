import React from 'react';
import { StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';
import { colors, fonts, glass, radii, spacing, typography } from '../../theme/theme';

interface TelemetryInputProps extends TextInputProps {
  label?: string;
  required?: boolean;
  hasError?: boolean;
}

export function TelemetryInput({
  label,
  required = false,
  hasError = false,
  style,
  ...rest
}: TelemetryInputProps) {
  return (
    <View style={styles.wrapper}>
      {label ? (
        <Text style={typography.telemetryLabel}>
          {label}
          {required ? <Text style={styles.requiredMark}> *</Text> : null}
        </Text>
      ) : null}
      <TextInput
        placeholderTextColor={colors.textSecondary}
        selectionColor={colors.accentCyan}
        style={[styles.input, hasError && styles.inputError, style]}
        {...rest}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: 6,
  },
  requiredMark: {
    color: '#F87171',
  },
  input: {
    backgroundColor: colors.bgCarbon,
    borderWidth: glass.borderWidth,
    borderColor: colors.borderTitanium,
    borderRadius: radii.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 11,
    color: colors.textPrimary,
    fontFamily: fonts.mono,
    fontSize: 13,
  },
  inputError: {
    borderColor: 'rgba(248, 113, 113, 0.65)',
  },
});
