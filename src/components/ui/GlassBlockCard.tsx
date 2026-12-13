import React from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { BlurView } from 'expo-blur';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { spacing } from '../../theme/theme';
import { useActiveTheme } from '../../hooks/useActiveTheme';

interface GlassBlockCardProps {
  children: React.ReactNode;
  /** Optional custom rim override (otherwise follows Dual-Mode Theme Engine) */
  rimColor?: string;
  padded?: boolean;
  style?: StyleProp<ViewStyle>;
}

/**
 * 3D Architectural Glass-Block (Cam Tuğla) Container:
 * - BlurView (intensity 45, tint="dark")
 * - Crisp 1.5px outer specular rim (16px radius)
 * - 3px recessed refractive shadow channel
 * - 1px frosted inner hairline (12px radius)
 * - Diagonal glass sheen gradient so starry cosmos refracts through the brick
 */
export function GlassBlockCard({
  children,
  rimColor,
  padded = true,
  style,
}: GlassBlockCardProps) {
  const active = useActiveTheme();
  const outerRim = rimColor ?? active.glassRim;

  return (
    <View style={[styles.outerBrick, { borderColor: outerRim }, style]}>
      {/* Frosted dark glass refraction layer */}
      <BlurView tint="dark" intensity={45} style={StyleSheet.absoluteFill} />

      {/* Diagonal Glass Sheen Gradient Overlay */}
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Svg width="100%" height="100%" preserveAspectRatio="none" viewBox="0 0 100 100">
          <Defs>
            <LinearGradient id="glassSheen" x1="0%" y1="0%" x2="100%" y2="100%">
              <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.14" />
              <Stop offset="48%" stopColor="#FFFFFF" stopOpacity="0.02" />
              <Stop offset="100%" stopColor="#B4D2EB" stopOpacity="0.08" />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="100" height="100" fill="url(#glassSheen)" />
        </Svg>
      </View>

      {/* Recessed 3px refractive shadow channel + 1px frosted inner hairline */}
      <View
        style={[
          styles.innerChamber,
          {
            backgroundColor: active.glassFill,
            borderColor: active.glassInnerHairline,
          },
          padded && styles.padded,
        ]}
      >
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outerBrick: {
    borderRadius: 16,
    borderWidth: 1.5,
    padding: 3, // Recessed refractive shadow channel
    backgroundColor: 'rgba(9, 14, 24, 0.35)',
    overflow: 'hidden',
  },
  innerChamber: {
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
  },
  padded: {
    padding: spacing.lg,
  },
});
