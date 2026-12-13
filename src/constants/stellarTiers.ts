/**
 * NODEWORK — Astrophysical Stellar Evolution Tiers
 * 5 progressive ranks modeled on real-world stellar surface temperature & luminosity.
 */

export type StellarTierId =
  | 'red_dwarf'
  | 'orange_star'
  | 'yellow_star'
  | 'white_star'
  | 'blue_white_giant';

export interface StellarSpherePalette {
  highlight: string;
  midtone: string;
  shadow: string;
  bandColor: string;
  ringColor: string;
  glowColor: string;
  dotColor: string;
}

export interface StellarTierConfig {
  id: StellarTierId;
  tierNumber: 1 | 2 | 3 | 4 | 5;
  name: string;
  roleTag: string;
  minScore: number;
  maxScore: number | null;
  nextTierScore: number | null;
  color: string;
  temperatureLabel: string;
  massLabel: string;
  description: string;
  ringCount: number;
  baseAxisDots: number;
  maxAxisDots: number;
  palette: StellarSpherePalette;
}

export const STELLAR_TIERS: StellarTierConfig[] = [
  {
    id: 'red_dwarf',
    tierNumber: 1,
    name: 'Red Dwarf',
    roleTag: 'EARLY ORBITER',
    minScore: 0,
    maxScore: 49,
    nextTierScore: 50,
    color: '#D98A8C',
    temperatureLabel: '< 3,500 K',
    massLabel: 'Low Mass · M-Class',
    description:
      'Warm, approachable low-pressure orbit for newcomers completing onboarding and initial event check-ins.',
    ringCount: 1,
    baseAxisDots: 1,
    maxAxisDots: 2,
    palette: {
      highlight: '#F3C5C6',
      midtone: '#D98A8C',
      shadow: '#6E3940',
      bandColor: 'rgba(255, 224, 225, 0.16)',
      ringColor: 'rgba(217, 138, 140, 0.45)',
      glowColor: 'rgba(217, 138, 140, 0.22)',
      dotColor: '#F3C5C6',
    },
  },
  {
    id: 'orange_star',
    tierNumber: 2,
    name: 'Orange Star',
    roleTag: 'ACTIVE ORBITER',
    minScore: 50,
    maxScore: 149,
    nextTierScore: 150,
    color: '#E5A97B',
    temperatureLabel: '3,500 K – 5,000 K',
    massLabel: 'Warm Core · K-Class',
    description:
      'Smooth apricot-banded orbit representing consistent event participation and first recurring professional links.',
    ringCount: 1,
    baseAxisDots: 2,
    maxAxisDots: 3,
    palette: {
      highlight: '#FBE0C4',
      midtone: '#E5A97B',
      shadow: '#7A4C2C',
      bandColor: 'rgba(255, 236, 214, 0.18)',
      ringColor: 'rgba(229, 169, 123, 0.50)',
      glowColor: 'rgba(229, 169, 123, 0.25)',
      dotColor: '#FBE0C4',
    },
  },
  {
    id: 'yellow_star',
    tierNumber: 3,
    name: 'Yellow Star',
    roleTag: 'CONNECTOR NODE',
    minScore: 150,
    maxScore: 299,
    nextTierScore: 300,
    color: '#EAD298',
    temperatureLabel: '5,000 K – 6,000 K',
    massLabel: 'Solar Class · G-Class',
    description:
      'Balanced champagne-gold luminosity for reliable networkers who bridge multiple event communities.',
    ringCount: 2,
    baseAxisDots: 3,
    maxAxisDots: 5,
    palette: {
      highlight: '#FFF6DC',
      midtone: '#EAD298',
      shadow: '#7E6B38',
      bandColor: 'rgba(255, 248, 224, 0.20)',
      ringColor: 'rgba(234, 210, 152, 0.52)',
      glowColor: 'rgba(234, 210, 152, 0.28)',
      dotColor: '#FFF6DC',
    },
  },
  {
    id: 'white_star',
    tierNumber: 4,
    name: 'White Star',
    roleTag: 'ECOSYSTEM RESONATOR',
    minScore: 300,
    maxScore: 599,
    nextTierScore: 600,
    color: '#F4F7F6',
    temperatureLabel: '7,500 K – 10,000 K',
    massLabel: 'High Luminosity · A-Class',
    description:
      'Pearl alabaster brilliance for high-value ecosystem contributors, active mentors, and frequent connectors.',
    ringCount: 2,
    baseAxisDots: 4,
    maxAxisDots: 6,
    palette: {
      highlight: '#FFFFFF',
      midtone: '#E6ECEE',
      shadow: '#6D7A8A',
      bandColor: 'rgba(255, 255, 255, 0.24)',
      ringColor: 'rgba(244, 247, 246, 0.56)',
      glowColor: 'rgba(244, 247, 246, 0.30)',
      dotColor: '#FFFFFF',
    },
  },
  {
    id: 'blue_white_giant',
    tierNumber: 5,
    name: 'Blue-White Giant',
    roleTag: 'SYSTEM ARCHITECT',
    minScore: 600,
    maxScore: null,
    nextTierScore: null,
    color: '#A5D8E6',
    temperatureLabel: '> 30,000 K',
    massLabel: 'Massive Energy · O-Class',
    description:
      'Luminous glacier-ice brilliance with multi-layered orbital ellipses for top-tier community builders and network catalysts.',
    ringCount: 3,
    baseAxisDots: 6,
    maxAxisDots: 8,
    palette: {
      highlight: '#FFFFFF',
      midtone: '#A5D8E6',
      shadow: '#315C78',
      bandColor: 'rgba(224, 248, 255, 0.26)',
      ringColor: 'rgba(165, 216, 230, 0.65)',
      glowColor: 'rgba(165, 216, 230, 0.38)',
      dotColor: '#FFFFFF',
    },
  },
];

export interface StellarProgressionState {
  current: StellarTierConfig;
  next: StellarTierConfig | null;
  score: number;
  progress: number; // 0..1
  pointsToNext: number;
  activeAxisDots: number;
}

export function getStellarTierById(id: StellarTierId): StellarTierConfig {
  return STELLAR_TIERS.find((t) => t.id === id) ?? STELLAR_TIERS[0];
}

export function getStellarProgression(score: number): StellarProgressionState {
  const safeScore = Math.max(0, Math.round(score));
  let idx = 0;
  for (let i = 0; i < STELLAR_TIERS.length; i++) {
    if (safeScore >= STELLAR_TIERS[i].minScore) idx = i;
  }

  const current = STELLAR_TIERS[idx];
  const next = idx < STELLAR_TIERS.length - 1 ? STELLAR_TIERS[idx + 1] : null;

  const progress =
    current.nextTierScore === null
      ? 1
      : Math.min(
          1,
          Math.max(0, (safeScore - current.minScore) / (current.nextTierScore - current.minScore))
        );

  const pointsToNext =
    current.nextTierScore === null ? 0 : Math.max(0, current.nextTierScore - safeScore);

  const activeAxisDots = Math.round(
    current.baseAxisDots + progress * (current.maxAxisDots - current.baseAxisDots)
  );

  return {
    current,
    next,
    score: safeScore,
    progress,
    pointsToNext,
    activeAxisDots,
  };
}
