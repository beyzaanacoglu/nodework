import { useMemo } from 'react';
import { useThemeStore } from '../store/useThemeStore';
import { useEventArenaStore } from '../store/useEventArenaStore';
import { useAuthStore } from '../store/useAuthStore';
import {
  getStellarProgression,
  getStellarTierById,
  StellarSpherePalette,
  StellarTierConfig,
} from '../constants/stellarTiers';

export interface ResolvedVisualTheme {
  useAdaptiveTierTheme: boolean;
  tier: StellarTierConfig;
  score: number;
  // Architectural Glass-Block surfaces
  glassRim: string;
  glassFill: string;
  glassInnerHairline: string;
  // Primary interactive accent (either Neutral Pearl-Silver or Adaptive Tier Color)
  primaryAccent: string;
  primaryGlow: string;
  progressStart: string;
  progressEnd: string;
  badgeText: string;
  badgeBorder: string;
  // Global non-tier accent (always Muted Steel Slate #5C82A6 so Tier 05 Ice Blue stays exclusive)
  steelSlate: string;
  // 3D Planet Sphere shading palette (Monochrome Pearl-Silver vs Adaptive Tier)
  planetPalette: StellarSpherePalette;
}

const NEUTRAL_PLANET_PALETTE: StellarSpherePalette = {
  highlight: '#F8FAFC',
  midtone: '#CBD5E1',
  shadow: '#334155',
  bandColor: 'rgba(241, 245, 249, 0.16)',
  ringColor: 'rgba(185, 205, 225, 0.42)',
  glowColor: 'rgba(185, 205, 225, 0.18)',
  dotColor: '#E2E8F0',
};

/**
 * Dual-Mode Theme Engine Hook:
 * Returns either Mode A (Default Neutral Pearl-Silver Glass) or Mode B (Adaptive Stellar Tier Glow).
 */
export function useActiveTheme(overrideScore?: number): ResolvedVisualTheme {
  const useAdaptiveTierTheme = useThemeStore((s) => s.useAdaptiveTierTheme);
  const demoPreviewTierId = useThemeStore((s) => s.demoPreviewTierId);
  const isDemoMode = useAuthStore((s) => s.isDemoMode);
  const profileUid = useAuthStore((s) => s.profile?.uid ?? null);
  const networkPts = useAuthStore((s) => s.networkPts);
  const leaderboard = useEventArenaStore((s) => s.leaderboard);

  const score = useMemo(() => {
    if (overrideScore !== undefined) return overrideScore;
    if (!profileUid) return 0;
    const entry = leaderboard.find((e) => e.uid === profileUid);
    return Math.max(networkPts, entry?.score ?? 0);
  }, [overrideScore, profileUid, networkPts, leaderboard]);

  return useMemo(() => {
    const prog = getStellarProgression(score);
    const tier =
      isDemoMode && demoPreviewTierId ? getStellarTierById(demoPreviewTierId) : prog.current;
    const steelSlate = '#5C82A6';

    if (!useAdaptiveTierTheme) {
      // MODE A: Default Neutral Minimalist Pearl-Silver
      return {
        useAdaptiveTierTheme: false,
        tier,
        score,
        glassRim: 'rgba(185, 205, 225, 0.28)',
        glassFill: 'rgba(24, 33, 48, 0.52)',
        glassInnerHairline: 'rgba(226, 238, 242, 0.14)',
        primaryAccent: '#E2E8F0',
        primaryGlow: 'rgba(185, 205, 225, 0.14)',
        progressStart: '#64748B',
        progressEnd: '#CBD5E1',
        badgeText: '#CBD5E1',
        badgeBorder: 'rgba(185, 205, 225, 0.28)',
        steelSlate,
        planetPalette: NEUTRAL_PLANET_PALETTE,
      };
    }

    // MODE B: Adaptive Stellar Tier Glow
    return {
      useAdaptiveTierTheme: true,
      tier,
      score,
      glassRim: tier.palette.ringColor,
      glassFill: 'rgba(24, 33, 48, 0.56)',
      glassInnerHairline: 'rgba(226, 238, 242, 0.16)',
      primaryAccent: tier.color,
      primaryGlow: tier.palette.glowColor,
      progressStart: tier.palette.shadow,
      progressEnd: tier.color,
      badgeText: tier.color,
      badgeBorder: tier.palette.ringColor,
      steelSlate,
      planetPalette: tier.palette,
    };
  }, [useAdaptiveTierTheme, isDemoMode, demoPreviewTierId, score]);
}
