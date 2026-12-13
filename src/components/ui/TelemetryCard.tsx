import React from 'react';
import { StyleProp, ViewStyle } from 'react-native';
import { colors } from '../../theme/theme';
import { GlassBlockCard } from './GlassBlockCard';
import { useActiveTheme } from '../../hooks/useActiveTheme';

interface TelemetryCardProps {
  children: React.ReactNode;
  accent?: 'titanium' | 'cyan' | 'crimson';
  intensity?: number;
  padded?: boolean;
  style?: StyleProp<ViewStyle>;
}

/**
 * Delegates directly to the 3D Architectural Glass-Block (Cam Tuğla) container,
 * automatically respecting the Dual-Mode Theme Engine (Neutral Silver vs Adaptive Tier Glow).
 */
export function TelemetryCard({
  children,
  accent = 'titanium',
  padded = true,
  style,
}: TelemetryCardProps) {
  const active = useActiveTheme();

  const rimColor =
    accent === 'titanium'
      ? active.glassRim
      : active.useAdaptiveTierTheme
        ? active.glassRim
        : accent === 'cyan'
          ? 'rgba(185, 205, 225, 0.36)'
          : colors.borderPearlescent;

  return (
    <GlassBlockCard rimColor={rimColor} padded={padded} style={style}>
      {children}
    </GlassBlockCard>
  );
}
