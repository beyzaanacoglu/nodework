import React from 'react';
import { StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';
import { colors, fonts, glass, radii, spacing, typography } from '../../theme/theme';

interface TelemetryInputProps extends TextInputProps {
  label?: string;
}

export function TelemetryInput({ label, style, ...rest }: TelemetryInputProps) {
  return (
    <View style={styles.wrapper}>
      {label ? <Text style={typography.telemetryLabel}>{label}</Text> : null}
      <TextInput
        placeholderTextColor={colors.textSecondary}
        selectionColor={colors.accentCyan}
        style={[styles.input, style]}
        {...rest}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: 6,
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
});
