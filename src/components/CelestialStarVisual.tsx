import React, { useId } from 'react';
import Svg, {
  Circle,
  Defs,
  G,
  Line,
  Path,
  Polygon,
  RadialGradient,
  Stop,
} from 'react-native-svg';
import type { StellarTierId } from '../constants/stellarTiers';
import type { OrbitTierId } from '../utils/orbitLeaderboard';

export type CelestialStarTier = 1 | 2 | 3 | 4 | 5 | StellarTierId | OrbitTierId;

interface CelestialStarVisualProps {
  tier: CelestialStarTier;
  size?: number;
}

function resolveTierNumber(tier: CelestialStarTier): 1 | 2 | 3 | 4 | 5 {
  if (typeof tier === 'number') return tier;
  switch (tier) {
    case 'red_dwarf':
    case 'stardust':
      return 1;
    case 'orange_star':
    case 'proto_star':
      return 2;
    case 'yellow_star':
    case 'orbital_node':
      return 3;
    case 'white_star':
    case 'constellation_core':
      return 4;
    case 'blue_white_giant':
    case 'supernova':
      return 5;
    default:
      return 1;
  }
}

/**
 * Custom Astronomical 5-Tier Star Visuals (Zero ringed-planet shapes):
 * 1: Red Dwarf (#EF4444 / #991B1B) — compact convective sphere, crimson plasma flares & red corona
 * 2: Orange Star (#F97316 / #FDBA74) — amber-orange star with solar prominence loops & golden corona
 * 3: Yellow Star (#FACC15 / #FEF08A) — radiant G-class solar sphere, corona rays & fine telemetry arcs
 * 4: White Star (#FFFFFF / #CBD5E1) — A-class pure white star, 4-point diffraction cross & silver ring
 * 5: Blue-White Giant (#38BDF8 / #60A5FA / #FFFFFF) — O/B-class sapphire-white star, coronal flares & long spikes
 */
export function CelestialStarVisual({ tier, size = 48 }: CelestialStarVisualProps) {
  const uid = useId().replace(/:/g, '');
  const tierNum = resolveTierNumber(tier);

  if (tierNum === 1) {
    // TIER 01 — RED DWARF (#EF4444 / #991B1B)
    return (
      <Svg width={size} height={size} viewBox="0 0 100 100">
        <Defs>
          <RadialGradient id={`rdCorona_${uid}`} cx="50%" cy="50%" r="50%">
            <Stop offset="0%" stopColor="#EF4444" stopOpacity="0.65" />
            <Stop offset="55%" stopColor="#991B1B" stopOpacity="0.28" />
            <Stop offset="100%" stopColor="#991B1B" stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id={`rdBody_${uid}`} cx="40%" cy="36%" r="62%">
            <Stop offset="0%" stopColor="#FCA5A5" stopOpacity="1" />
            <Stop offset="38%" stopColor="#EF4444" stopOpacity="1" />
            <Stop offset="78%" stopColor="#B91C1C" stopOpacity="1" />
            <Stop offset="100%" stopColor="#7F1D1D" stopOpacity="1" />
          </RadialGradient>
        </Defs>
        {/* Soft red outer corona */}
        <Circle cx={50} cy={50} r={44} fill={`url(#rdCorona_${uid})`} />
        {/* Warm crimson plasma flare arcs */}
        <Path
          d="M 27 39 C 17 31, 22 18, 35 24"
          fill="none"
          stroke="#F87171"
          strokeOpacity={0.78}
          strokeWidth={2.4}
          strokeLinecap="round"
        />
        <Path
          d="M 73 59 C 83 68, 76 80, 64 74"
          fill="none"
          stroke="#EF4444"
          strokeOpacity={0.72}
          strokeWidth={2.2}
          strokeLinecap="round"
        />
        <Path
          d="M 65 26 C 74 20, 82 28, 75 38"
          fill="none"
          stroke="#FCA5A5"
          strokeOpacity={0.55}
          strokeWidth={1.6}
          strokeLinecap="round"
        />
        {/* Compact deep-red convective stellar sphere */}
        <Circle cx={50} cy={50} r={22} fill={`url(#rdBody_${uid})`} />
        {/* Subtle convective surface cells */}
        <Circle cx={43} cy={44} r={5.5} fill="#FCA5A5" fillOpacity={0.32} />
        <Circle cx={57} cy={56} r={4.2} fill="#7F1D1D" fillOpacity={0.35} />
        <Circle cx={55} cy={42} r={2.8} fill="#FEE2E2" fillOpacity={0.28} />
      </Svg>
    );
  }

  if (tierNum === 2) {
    // TIER 02 — ORANGE STAR (#F97316 / #FDBA74)
    return (
      <Svg width={size} height={size} viewBox="0 0 100 100">
        <Defs>
          <RadialGradient id={`osCorona_${uid}`} cx="50%" cy="50%" r="50%">
            <Stop offset="0%" stopColor="#FDBA74" stopOpacity="0.72" />
            <Stop offset="52%" stopColor="#F97316" stopOpacity="0.30" />
            <Stop offset="100%" stopColor="#C2410C" stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id={`osBody_${uid}`} cx="42%" cy="38%" r="60%">
            <Stop offset="0%" stopColor="#FFEDD5" stopOpacity="1" />
            <Stop offset="36%" stopColor="#FDBA74" stopOpacity="1" />
            <Stop offset="72%" stopColor="#F97316" stopOpacity="1" />
            <Stop offset="100%" stopColor="#C2410C" stopOpacity="1" />
          </RadialGradient>
        </Defs>
        {/* Warm golden-orange corona */}
        <Circle cx={50} cy={50} r={46} fill={`url(#osCorona_${uid})`} />
        {/* Solar prominence loops */}
        <Path
          d="M 25 44 C 11 36, 14 19, 31 24"
          fill="none"
          stroke="#FDBA74"
          strokeOpacity={0.85}
          strokeWidth={2.5}
          strokeLinecap="round"
        />
        <Path
          d="M 75 46 C 89 40, 88 23, 71 27"
          fill="none"
          stroke="#FB923C"
          strokeOpacity={0.8}
          strokeWidth={2.3}
          strokeLinecap="round"
        />
        <Path
          d="M 38 75 C 32 88, 52 92, 57 76"
          fill="none"
          stroke="#F97316"
          strokeOpacity={0.75}
          strokeWidth={2.2}
          strokeLinecap="round"
        />
        {/* Subtle short coronal rays */}
        <G stroke="#FDBA74" strokeOpacity={0.45} strokeWidth={1.6} strokeLinecap="round">
          <Line x1={50} y1={10} x2={50} y2={19} />
          <Line x1={50} y1={81} x2={50} y2={90} />
          <Line x1={10} y1={50} x2={19} y2={50} />
          <Line x1={81} y1={50} x2={90} y2={50} />
        </G>
        {/* Medium bright amber-orange star sphere */}
        <Circle cx={50} cy={50} r={25.5} fill={`url(#osBody_${uid})`} />
        <Circle cx={43} cy={43} r={7} fill="#FFFFFF" fillOpacity={0.28} />
      </Svg>
    );
  }

  if (tierNum === 3) {
    // TIER 03 — YELLOW STAR (#FACC15 / #FEF08A)
    return (
      <Svg width={size} height={size} viewBox="0 0 100 100">
        <Defs>
          <RadialGradient id={`ysCorona_${uid}`} cx="50%" cy="50%" r="50%">
            <Stop offset="0%" stopColor="#FEF08A" stopOpacity="0.82" />
            <Stop offset="48%" stopColor="#FACC15" stopOpacity="0.34" />
            <Stop offset="100%" stopColor="#CA8A04" stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id={`ysBody_${uid}`} cx="44%" cy="40%" r="58%">
            <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
            <Stop offset="28%" stopColor="#FEF9C3" stopOpacity="1" />
            <Stop offset="66%" stopColor="#FACC15" stopOpacity="1" />
            <Stop offset="100%" stopColor="#CA8A04" stopOpacity="1" />
          </RadialGradient>
        </Defs>
        {/* Radiant golden corona */}
        <Circle cx={50} cy={50} r={47} fill={`url(#ysCorona_${uid})`} />
        {/* Fine concentric orbital telemetry arcs (non-planetary) */}
        <Path
          d="M 15 38 A 37 37 0 0 1 62 15"
          fill="none"
          stroke="#FEF08A"
          strokeOpacity={0.48}
          strokeWidth={1.3}
          strokeDasharray="3 4"
          strokeLinecap="round"
        />
        <Path
          d="M 85 62 A 37 37 0 0 1 38 85"
          fill="none"
          stroke="#FACC15"
          strokeOpacity={0.48}
          strokeWidth={1.3}
          strokeDasharray="3 4"
          strokeLinecap="round"
        />
        {/* Golden corona rays */}
        <G stroke="#FEF08A" strokeOpacity={0.78} strokeWidth={2} strokeLinecap="round">
          <Line x1={50} y1={7} x2={50} y2={20} />
          <Line x1={50} y1={80} x2={50} y2={93} />
          <Line x1={7} y1={50} x2={20} y2={50} />
          <Line x1={80} y1={50} x2={93} y2={50} />
        </G>
        <G stroke="#FACC15" strokeOpacity={0.55} strokeWidth={1.6} strokeLinecap="round">
          <Line x1={20} y1={20} x2={29} y2={29} />
          <Line x1={71} y1={71} x2={80} y2={80} />
          <Line x1={80} y1={20} x2={71} y2={29} />
          <Line x1={29} y1={71} x2={20} y2={80} />
        </G>
        {/* Radiant G-class solar-gold sphere */}
        <Circle cx={50} cy={50} r={26.5} fill={`url(#ysBody_${uid})`} />
        {/* Bright photosphere core */}
        <Circle cx={47} cy={46} r={10} fill="#FFFFFF" fillOpacity={0.36} />
      </Svg>
    );
  }

  if (tierNum === 4) {
    // TIER 04 — WHITE STAR (#FFFFFF / #CBD5E1)
    return (
      <Svg width={size} height={size} viewBox="0 0 100 100">
        <Defs>
          <RadialGradient id={`wsCorona_${uid}`} cx="50%" cy="50%" r="50%">
            <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.92" />
            <Stop offset="42%" stopColor="#E2E8F0" stopOpacity="0.38" />
            <Stop offset="100%" stopColor="#CBD5E1" stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id={`wsCore_${uid}`} cx="50%" cy="50%" r="50%">
            <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
            <Stop offset="58%" stopColor="#F8FAFC" stopOpacity="0.96" />
            <Stop offset="100%" stopColor="#CBD5E1" stopOpacity="0.85" />
          </RadialGradient>
        </Defs>
        {/* Luminous A-class halo */}
        <Circle cx={50} cy={50} r={46} fill={`url(#wsCorona_${uid})`} />
        {/* Crisp silver-white optical diffraction ring */}
        <Circle
          cx={50}
          cy={50}
          r={31}
          fill="none"
          stroke="#CBD5E1"
          strokeOpacity={0.55}
          strokeWidth={1.3}
        />
        <Circle
          cx={50}
          cy={50}
          r={22}
          fill="none"
          stroke="#FFFFFF"
          strokeOpacity={0.4}
          strokeWidth={1}
          strokeDasharray="2.5 3.5"
        />
        {/* Subtle diagonal star glints */}
        <Polygon
          points="24,24 47,43 76,24 57,47 76,76 53,57 24,76 43,53"
          fill="#E2E8F0"
          fillOpacity={0.62}
        />
        {/* Crisp 4-point optical diffraction cross spikes */}
        <Polygon
          points="50,4 54.5,43.5 96,50 54.5,56.5 50,96 45.5,56.5 4,50 45.5,43.5"
          fill="#FFFFFF"
        />
        {/* Blazing pure white central core */}
        <Circle cx={50} cy={50} r={14.5} fill={`url(#wsCore_${uid})`} />
        <Circle cx={50} cy={50} r={8} fill="#FFFFFF" />
      </Svg>
    );
  }

  // TIER 05 — BLUE-WHITE GIANT (#38BDF8 / #60A5FA / #FFFFFF)
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Defs>
        <RadialGradient id={`bgAura_${uid}`} cx="50%" cy="50%" r="50%">
          <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
          <Stop offset="30%" stopColor="#38BDF8" stopOpacity="0.65" />
          <Stop offset="62%" stopColor="#60A5FA" stopOpacity="0.32" />
          <Stop offset="85%" stopColor="#4F46E5" stopOpacity="0.14" />
          <Stop offset="100%" stopColor="#312E81" stopOpacity="0" />
        </RadialGradient>
        <RadialGradient id={`bgCore_${uid}`} cx="50%" cy="50%" r="50%">
          <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
          <Stop offset="48%" stopColor="#E0F2FE" stopOpacity="1" />
          <Stop offset="82%" stopColor="#38BDF8" stopOpacity="0.95" />
          <Stop offset="100%" stopColor="#2563EB" stopOpacity="0.85" />
        </RadialGradient>
      </Defs>
      {/* Multi-layered cyan-indigo aura */}
      <Circle cx={50} cy={50} r={49} fill={`url(#bgAura_${uid})`} />
      <Circle
        cx={50}
        cy={50}
        r={37}
        fill="none"
        stroke="#60A5FA"
        strokeOpacity={0.45}
        strokeWidth={1.3}
        strokeDasharray="4 4"
      />
      <Circle
        cx={50}
        cy={50}
        r={27}
        fill="none"
        stroke="#38BDF8"
        strokeOpacity={0.68}
        strokeWidth={1.5}
      />
      {/* Intense electric-blue coronal flares */}
      <Path
        d="M 24 34 C 13 24, 24 11, 38 20"
        fill="none"
        stroke="#38BDF8"
        strokeOpacity={0.85}
        strokeWidth={2.2}
        strokeLinecap="round"
      />
      <Path
        d="M 76 66 C 87 76, 76 89, 62 80"
        fill="none"
        stroke="#60A5FA"
        strokeOpacity={0.85}
        strokeWidth={2.2}
        strokeLinecap="round"
      />
      {/* Diagonal high-energy rays */}
      <Polygon
        points="16,16 46,42 84,16 58,46 84,84 54,58 16,84 42,54"
        fill="#38BDF8"
        fillOpacity={0.62}
      />
      {/* Long radiant sapphire-white optical diffraction spikes */}
      <Polygon
        points="50,2 55.2,43 98,50 55.2,57 50,98 44.8,57 2,50 44.8,43"
        fill="#FFFFFF"
      />
      {/* Fine outer spike extensions */}
      <G stroke="#BAE6FD" strokeOpacity={0.85} strokeWidth={1.2} strokeLinecap="round">
        <Line x1={50} y1={2} x2={50} y2={98} />
        <Line x1={2} y1={50} x2={98} y2={50} />
      </G>
      {/* Massive hyper-luminous sapphire-white star core */}
      <Circle cx={50} cy={50} r={17.5} fill={`url(#bgCore_${uid})`} />
      <Circle cx={50} cy={50} r={9.5} fill="#FFFFFF" />
    </Svg>
  );
}
