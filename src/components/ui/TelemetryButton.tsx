import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { colors, fonts, glass, radii, spacing } from '../../theme/theme';

interface TelemetryButtonProps {
  label: string;
  onPress: () => void;
  variant?: 'cyan' | 'crimson' | 'ghost' | 'carbon';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  disabled?: boolean;
  icon?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

/**
 * Crisp tactical button strictly adhering to 4px borderRadius (never bubbly pills).
 */
export function TelemetryButton({
  label,
  onPress,
  variant = 'cyan',
  size = 'md',
  loading = false,
  disabled = false,
  icon,
  style,
}: TelemetryButtonProps) {
  const handlePress = () => {
    if (disabled || loading) return;
    Haptics.selectionAsync().catch(() => {});
    onPress();
  };

  const bgColor =
    variant === 'cyan'
      ? colors.cyanGlow
      : variant === 'crimson'
        ? colors.crimsonGlow
        : variant === 'carbon'
          ? colors.bgCarbon
          : 'transparent';

  const borderColor =
    variant === 'cyan'
      ? colors.accentCyan
      : variant === 'crimson'
        ? colors.accentCrimson
        : colors.borderTitanium;

  const textColor =
    variant === 'cyan'
      ? colors.accentCyan
      : variant === 'crimson'
        ? colors.accentCrimson
        : colors.textPrimary;

  const padV = size === 'sm' ? 7 : size === 'lg' ? 14 : 11;
  const padH = size === 'sm' ? 10 : size === 'lg' ? 18 : 14;
  const fontSize = size === 'sm' ? 11 : size === 'lg' ? 14 : 12;

  return (
    <Pressable
      onPress={handlePress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: bgColor,
          borderColor,
          paddingVertical: padV,
          paddingHorizontal: padH,
          opacity: disabled ? 0.45 : pressed ? 0.78 : 1,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={textColor} />
      ) : (
        <View style={styles.row}>
          {icon}
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.75}
            style={[styles.label, { color: textColor, fontSize }]}
          >
            {label}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    borderRadius: radii.sm,
    borderWidth: glass.borderWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs + 2,
    maxWidth: '100%',
  },
  label: {
    fontFamily: fonts.mono,
    letterSpacing: 0.9,
    textTransform: 'uppercase',
    fontVariant: ['tabular-nums'],
    flexShrink: 1,
  },
});
