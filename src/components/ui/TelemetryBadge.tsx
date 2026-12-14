import React from 'react';
import { StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { colors, fonts, glass, radii } from '../../theme/theme';

interface TelemetryBadgeProps {
  label: string;
  tone?: 'cyan' | 'crimson' | 'neutral';
  icon?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

/**
 * Crisp 2px-4px tactical status badge (never pill-shaped).
 */
export function TelemetryBadge({
  label,
  tone = 'neutral',
  icon,
  style,
}: TelemetryBadgeProps) {
  const bg =
    tone === 'cyan'
      ? colors.cyanGlow
      : tone === 'crimson'
        ? colors.crimsonGlow
        : colors.bgCarbon;
  const border =
    tone === 'cyan'
      ? colors.cyanBorder
      : tone === 'crimson'
        ? colors.crimsonBorder
        : colors.borderTitanium;
  const text =
    tone === 'cyan'
      ? colors.accentCyan
      : tone === 'crimson'
        ? colors.accentCrimson
        : colors.textSecondary;

  return (
    <View style={[styles.badge, { backgroundColor: bg, borderColor: border }, style]}>
      {icon}
      <Text style={[styles.text, { color: text }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: radii.xs,
    borderWidth: glass.borderWidth,
    alignSelf: 'flex-start',
    maxWidth: '100%',
    flexShrink: 1,
  },
  text: {
    fontFamily: fonts.mono,
    fontSize: 10,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    fontVariant: ['tabular-nums'],
    flexShrink: 1,
  },
});
