import { TextStyle, ViewStyle } from 'react-native';

/**
 * NODEWORK — Stellar Evolution & Orbital Telemetry Design System
 * Calm midnight-slate cosmos, milky-slate frosted glass, pearlescent hairlines,
 * and astrophysical 5-tier stellar spectrum tokens.
 */

export const colors = {
  // Deep Midnight-Slate Cosmos & Milky-Slate Glass
  bgObsidian: '#0B101B',
  bgCosmosTop: '#0B101B',
  bgCosmosBottom: '#131B2E',
  bgCarbon: '#131B2E',
  surfaceGlass: 'rgba(28, 37, 54, 0.65)',

  // Astrophysical Stellar Spectrum
  stellarRedDwarf: '#D98A8C',
  stellarOrangeStar: '#E5A97B',
  stellarYellowStar: '#EAD298',
  stellarWhiteStar: '#F4F7F6',
  stellarBlueWhite: '#A5D8E6',

  // 2-State Orbital & Constellation Node Color System (clash-free across all 5 tiers & Neutral Silver)
  nodeDefault: '#C4B5FD', // Soft Lavender Mist — resting orbit dots & unselected connections
  nodeDefaultGlow: 'rgba(196, 181, 253, 0.25)',
  nodeSelected: '#6EE7B7', // Luminous Mint — tapped/selected or actively inspected node & vector
  nodeSelectedGlow: 'rgba(110, 231, 183, 0.25)',
  nodeCore: '#FFFFFF',

  // Primary Telemetry Accents (harmonized with Stellar Spectrum)
  accentCyan: '#A5D8E6',
  accentCrimson: '#D98A8C',
  accentGold: '#EAD298',

  // Typography
  textPrimary: '#F4F7F6',
  textSecondary: '#8E9BB0',

  // Pearlescent Hairlines & Translucent Tints
  borderTitanium: 'rgba(226, 238, 242, 0.14)',
  borderPearlescent: 'rgba(226, 238, 242, 0.14)',
  cyanGlow: 'rgba(165, 216, 230, 0.14)',
  cyanBorder: 'rgba(165, 216, 230, 0.42)',
  crimsonGlow: 'rgba(217, 138, 140, 0.15)',
  crimsonBorder: 'rgba(217, 138, 140, 0.45)',
  goldGlow: 'rgba(234, 210, 152, 0.14)',
  goldBorder: 'rgba(234, 210, 152, 0.42)',
  gridLine: 'rgba(226, 238, 242, 0.06)',
} as const;

export const fonts = {
  heading: 'SpaceGrotesk_700Bold',
  mono: 'JetBrainsMono_400Regular',
} as const;

export const typography: Record<string, TextStyle> = {
  display: {
    fontFamily: fonts.heading,
    fontSize: 30,
    lineHeight: 36,
    letterSpacing: -0.5,
    color: colors.textPrimary,
  },
  h1: {
    fontFamily: fonts.heading,
    fontSize: 24,
    lineHeight: 30,
    letterSpacing: -0.5,
    color: colors.textPrimary,
  },
  h2: {
    fontFamily: fonts.heading,
    fontSize: 19,
    lineHeight: 24,
    letterSpacing: -0.5,
    color: colors.textPrimary,
  },
  h3: {
    fontFamily: fonts.heading,
    fontSize: 16,
    lineHeight: 21,
    letterSpacing: -0.5,
    color: colors.textPrimary,
  },
  planetTitle: {
    fontFamily: fonts.heading,
    fontSize: 15,
    lineHeight: 19,
    letterSpacing: -0.5,
    color: colors.textPrimary,
  },
  body: {
    fontFamily: fonts.mono,
    fontSize: 13,
    lineHeight: 20,
    color: colors.textPrimary,
  },
  bodyMuted: {
    fontFamily: fonts.mono,
    fontSize: 13,
    lineHeight: 20,
    color: colors.textSecondary,
  },
  telemetryMeta: {
    fontFamily: fonts.mono,
    fontSize: 12,
    lineHeight: 16,
    fontVariant: ['tabular-nums'],
    color: colors.textSecondary,
  },
  telemetryValue: {
    fontFamily: fonts.mono,
    fontSize: 14,
    lineHeight: 18,
    fontVariant: ['tabular-nums'],
    color: colors.textPrimary,
  },
  telemetryLabel: {
    fontFamily: fonts.mono,
    fontSize: 10,
    lineHeight: 14,
    letterSpacing: 1.1,
    textTransform: 'uppercase',
    fontVariant: ['tabular-nums'],
    color: colors.textSecondary,
  },
};

export const radii = {
  xs: 4,
  sm: 8,
  md: 12,
  card: 16,
  orbitalCircle: 9999,
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const glass = {
  blurTint: 'dark' as const,
  cardIntensity: 36,
  modalIntensity: 52,
  borderWidth: 1,
  bracketSize: 10,
  bracketThickness: 1.25,
} as const;

export const surfaces: Record<'card' | 'modal' | 'carbonWell', ViewStyle> = {
  card: {
    backgroundColor: colors.surfaceGlass,
    borderWidth: glass.borderWidth,
    borderColor: colors.borderPearlescent,
    borderRadius: radii.card,
    overflow: 'hidden',
  },
  modal: {
    backgroundColor: colors.surfaceGlass,
    borderWidth: glass.borderWidth,
    borderColor: colors.borderPearlescent,
    borderRadius: radii.card,
    overflow: 'hidden',
  },
  carbonWell: {
    backgroundColor: colors.bgCarbon,
    borderWidth: glass.borderWidth,
    borderColor: colors.borderPearlescent,
    borderRadius: radii.md,
  },
};

export const telemetryRankColors = {
  red_dwarf: colors.stellarRedDwarf,
  orange_star: colors.stellarOrangeStar,
  yellow_star: colors.stellarYellowStar,
  white_star: colors.stellarWhiteStar,
  blue_white_giant: colors.stellarBlueWhite,
} as const;

export const theme = {
  colors,
  fonts,
  typography,
  radii,
  spacing,
  glass,
  surfaces,
  telemetryRankColors,
} as const;

export type Theme = typeof theme;
export default theme;
