import React from 'react';
import { StyleSheet, View } from 'react-native';
import { colors, glass } from '../../theme/theme';

interface CornerBracketsProps {
  color?: string;
  size?: number;
  thickness?: number;
  inset?: number;
}

/**
 * Architectural [ ] / L-tick corner brackets mandatory on all Celestial Telemetry Glass
 * cards, modals, and HUD panels.
 */
export function CornerBrackets({
  color = colors.borderTitanium,
  size = glass.bracketSize,
  thickness = glass.bracketThickness,
  inset = 0,
}: CornerBracketsProps) {
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { margin: inset }]}>
      {/* Top-Left */}
      <View
        style={[
          styles.corner,
          {
            top: 0,
            left: 0,
            width: size,
            height: size,
            borderTopWidth: thickness,
            borderLeftWidth: thickness,
            borderColor: color,
          },
        ]}
      />
      {/* Top-Right */}
      <View
        style={[
          styles.corner,
          {
            top: 0,
            right: 0,
            width: size,
            height: size,
            borderTopWidth: thickness,
            borderRightWidth: thickness,
            borderColor: color,
          },
        ]}
      />
      {/* Bottom-Left */}
      <View
        style={[
          styles.corner,
          {
            bottom: 0,
            left: 0,
            width: size,
            height: size,
            borderBottomWidth: thickness,
            borderLeftWidth: thickness,
            borderColor: color,
          },
        ]}
      />
      {/* Bottom-Right */}
      <View
        style={[
          styles.corner,
          {
            bottom: 0,
            right: 0,
            width: size,
            height: size,
            borderBottomWidth: thickness,
            borderRightWidth: thickness,
            borderColor: color,
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  corner: {
    position: 'absolute',
  },
});
