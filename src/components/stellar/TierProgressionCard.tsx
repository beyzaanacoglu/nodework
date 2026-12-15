import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { Info, ShieldCheck, Thermometer } from 'lucide-react-native';
import { colors, fonts, radii, spacing, typography } from '../../theme/theme';
import {
  getStellarProgression,
  getStellarTierById,
  STELLAR_TIERS,
} from '../../constants/stellarTiers';
import { useActiveTheme } from '../../hooks/useActiveTheme';
import { useThemeStore } from '../../store/useThemeStore';
import { useAuthStore } from '../../store/useAuthStore';
import { GlassBlockCard } from '../ui/GlassBlockCard';
import { CelestialStarVisual } from '../CelestialStarVisual';

interface TierProgressionCardProps {
  score: number;
  rank?: number;
  gpsSessionVerified?: boolean;
  onPressBreakdown?: () => void;
}

/**
 * Hero 3D Architectural Glass-Block Stellar Progression Card:
 * - Automatically adapts between Mode A (Neutral Pearl-Silver) & Mode B (Adaptive Tier Glow)
 * - Renders 3D satin StellarPlanetOrb with progress-scaled orbital axis anchor dots
 * - Displays surface temperature class, NETWORK PTS, GPS & SESSION VERIFIED badge, and gradient bar
 */
export function TierProgressionCard({
  score,
  rank,
  gpsSessionVerified = false,
  onPressBreakdown,
}: TierProgressionCardProps) {
  const prog = getStellarProgression(score);
  const isDemoMode = useAuthStore((s) => s.isDemoMode);
  const demoPreviewTierId = useThemeStore((s) => s.demoPreviewTierId);
  const active = useActiveTheme(score);

  const isPreviewOverride = Boolean(isDemoMode && demoPreviewTierId);
  const current = isPreviewOverride
    ? getStellarTierById(demoPreviewTierId!)
    : prog.current;

  const currentIdx = STELLAR_TIERS.findIndex((t) => t.id === current.id);
  const next = currentIdx >= 0 && currentIdx < STELLAR_TIERS.length - 1
    ? STELLAR_TIERS[currentIdx + 1]
    : null;

  // When previewing another tier in Demo Mode, keep displayed PTS consistent with that tier's range (~65%)
  const displayScore = (() => {
    if (!isPreviewOverride) return Math.max(0, Math.round(score));
    if (!next) return Math.max(score, current.minScore + 120);
    if (score >= current.minScore && score < next.minScore) return Math.round(score);
    return Math.round(current.minScore + (next.minScore - current.minScore) * 0.65);
  })();

  const rawPct = next
    ? ((displayScore - current.minScore) / Math.max(1, next.minScore - current.minScore)) * 100
    : 100;
  const progressPercent = Math.max(0, Math.min(100, Math.round(rawPct)));
  const barWidthPct = progressPercent === 0 ? 0 : Math.max(3, progressPercent);

  return (
    <GlassBlockCard rimColor={active.glassRim}>
      <View style={styles.inner}>
        {/* Top Row: Neutral or Adaptive Tier Pill + Breakdown Info Button */}
        <View style={styles.topRow}>
          <View style={styles.tagRow}>
            <View style={[styles.rolePill, { borderColor: active.badgeBorder }]}>
              <CelestialStarVisual tier={current.tierNumber} size={16} />
              <Text style={[styles.rolePillText, { color: active.badgeText }]}>
                TIER 0{current.tierNumber} • {current.roleTag}
              </Text>
            </View>
            {rank !== undefined ? (
              <Text style={typography.telemetryLabel}>RANK #{String(rank).padStart(2, '0')}</Text>
            ) : null}
          </View>

          {onPressBreakdown ? (
            <Pressable onPress={onPressBreakdown} style={styles.infoBtn} hitSlop={8}>
              <Info size={14} color={colors.textSecondary} />
            </Pressable>
          ) : null}
        </View>

        {/* Center Hero: Astronomical Star Visual + Stellar Telemetry */}
        <View style={styles.heroRow}>
          <CelestialStarVisual tier={current.tierNumber} size={96} />

          <View style={styles.metaCol}>
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.75}
              style={[typography.h1, { color: active.primaryAccent }]}
            >
              {current.name}
            </Text>

            <View style={styles.tempRow}>
              <Thermometer size={12} color={active.primaryAccent} />
              <Text style={[typography.telemetryMeta, { flexShrink: 1 }]}>
                {current.temperatureLabel} • {current.massLabel}
              </Text>
            </View>

            <View style={styles.scoreRow}>
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.75}
                style={styles.scoreValue}
              >
                {displayScore}
              </Text>
              <Text style={[typography.telemetryLabel, { flexShrink: 1 }]}>NETWORK PTS</Text>
            </View>

            {gpsSessionVerified ? (
              <View
                style={[
                  styles.verifiedBadge,
                  { borderColor: active.badgeBorder, backgroundColor: active.primaryGlow },
                ]}
              >
                <ShieldCheck size={11} color={active.primaryAccent} />
                <Text style={[styles.verifiedText, { color: active.primaryAccent }]}>
                  GPS & SESSION VERIFIED
                </Text>
              </View>
            ) : null}
          </View>
        </View>

        {/* Smooth Gradient Progress Bar */}
        <View style={styles.progressSection}>
          <View style={styles.progressHeader}>
            <Text style={[typography.telemetryLabel, { flex: 1, flexShrink: 1 }]}>
              {next
                ? `${displayScore} / ${next.minScore} PTS TO ${next.name.toUpperCase()}`
                : `${displayScore} PTS • MAX CELESTIAL TIER`}
            </Text>
            <Text style={[typography.telemetryMeta, { color: active.primaryAccent }]}>
              {progressPercent}%
            </Text>
          </View>

          <View style={styles.progressTrack}>
            <View
              style={{
                width: `${barWidthPct}%`,
                height: '100%',
                overflow: 'hidden',
                borderRadius: 3,
              }}
            >
              <Svg width="100%" height="100%" preserveAspectRatio="none" viewBox="0 0 100 8">
                <Defs>
                  <LinearGradient id="tierBarGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <Stop offset="0%" stopColor={active.progressStart} stopOpacity="1" />
                    <Stop offset="100%" stopColor={active.progressEnd} stopOpacity="1" />
                  </LinearGradient>
                </Defs>
                <Rect x="0" y="0" width="100" height="8" fill="url(#tierBarGrad)" />
              </Svg>
            </View>
          </View>
        </View>
      </View>
    </GlassBlockCard>
  );
}

const styles = StyleSheet.create({
  inner: {
    gap: spacing.md,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  tagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flexWrap: 'wrap',
    flex: 1,
  },
  rolePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderRadius: radii.sm,
    paddingHorizontal: 8,
    paddingVertical: 3,
    backgroundColor: 'rgba(9, 14, 24, 0.55)',
    maxWidth: '100%',
    flexShrink: 1,
  },
  rolePillText: {
    fontFamily: fonts.mono,
    fontSize: 10,
    letterSpacing: 0.9,
    fontVariant: ['tabular-nums'],
  },
  infoBtn: {
    width: 28,
    height: 28,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.borderPearlescent,
    backgroundColor: 'rgba(9, 14, 24, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  metaCol: {
    flex: 1,
    minWidth: 0,
    gap: 5,
  },
  tempRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flexWrap: 'wrap',
  },
  scoreRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 2,
  },
  scoreValue: {
    fontFamily: fonts.mono,
    fontSize: 22,
    color: colors.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    alignSelf: 'flex-start',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: radii.xs,
    borderWidth: 1,
    marginTop: 2,
  },
  verifiedText: {
    fontFamily: fonts.mono,
    fontSize: 9,
    letterSpacing: 0.9,
  },
  progressSection: {
    gap: 6,
    paddingTop: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: colors.borderPearlescent,
  },
  progressHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  progressTrack: {
    height: 7,
    borderRadius: radii.xs,
    backgroundColor: 'rgba(9, 14, 24, 0.72)',
    borderWidth: 1,
    borderColor: colors.borderPearlescent,
    overflow: 'hidden',
  },
});
