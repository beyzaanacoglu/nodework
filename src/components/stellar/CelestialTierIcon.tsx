import React, { useId } from 'react';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  Line,
  LinearGradient,
  Path,
  RadialGradient,
  Stop,
} from 'react-native-svg';
import type { StellarTierId } from '../../constants/stellarTiers';
import type { OrbitTierId } from '../../utils/orbitLeaderboard';

export type CelestialTierInput = 1 | 2 | 3 | 4 | 5 | OrbitTierId | StellarTierId;

interface CelestialTierIconProps {
  tier: CelestialTierInput;
  size?: number;
}

function resolveTierNumber(tier: CelestialTierInput): 1 | 2 | 3 | 4 | 5 {
  if (typeof tier === 'number') return tier;
  switch (tier) {
    case 'stardust':
    case 'red_dwarf':
      return 1;
    case 'proto_star':
    case 'orange_star':
      return 2;
    case 'orbital_node':
    case 'yellow_star':
      return 3;
    case 'constellation_core':
    case 'white_star':
      return 4;
    case 'supernova':
    case 'blue_white_giant':
      return 5;
    default:
      return 1;
  }
}

/**
 * Astronomically distinct custom vector/SVG celestial icons for all 5 tiers:
 * 1: Stardust (#94A3B8) — scattered cosmic dust particles inside a dashed orbital ring
 * 2: Proto-Star (#38BDF8) — dense luminous cyan core with inward-spiraling accretion nebula swirls
 * 3: Yellow Star (#FACC15) — glowing solar sphere encircled by a tilted orbital ring + 2 moon dots
 * 4: White Star (#F8FAFC) — 8-point radiant star burst with bright core & concentric diffraction halos
 * 5: Supernova (#A855F7 & #2DD4BF) — explosive multi-ring shockwave star with iridescent rays & core
 */
export function CelestialTierIcon({ tier, size = 36 }: CelestialTierIconProps) {
  const uid = useId().replace(/:/g, '');
  const tierNum = resolveTierNumber(tier);

  if (tierNum === 1) {
    // TIER 01 — STARDUST (#94A3B8 / Silver-Pearl)
    return (
      <Svg width={size} height={size} viewBox="0 0 48 48">
        <Defs>
          <RadialGradient id={`t1Glow_${uid}`} cx="50%" cy="50%" r="50%">
            <Stop offset="0%" stopColor="#E2E8F0" stopOpacity="0.28" />
            <Stop offset="100%" stopColor="#94A3B8" stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Circle cx={24} cy={24} r={20} fill={`url(#t1Glow_${uid})`} />
        <Circle
          cx={24}
          cy={24}
          r={18.5}
          fill="none"
          stroke="#94A3B8"
          strokeOpacity={0.58}
          strokeWidth={1.25}
          strokeDasharray="2.5 3.5"
        />
        {/* 4-point cosmic sparkle 1 */}
        <Path
          d="M 24 13 L 25.3 18.2 L 30.5 19.5 L 25.3 20.8 L 24 26 L 22.7 20.8 L 17.5 19.5 L 22.7 18.2 Z"
          fill="#E2E8F0"
        />
        {/* Secondary micro sparkle */}
        <Path
          d="M 16 28 L 16.8 30.2 L 19 31 L 16.8 31.8 L 16 34 L 15.2 31.8 L 13 31 L 15.2 30.2 Z"
          fill="#CBD5E1"
          fillOpacity={0.9}
        />
        {/* Scattered star-dust particles */}
        <Circle cx={31.5} cy={29} r={2.3} fill="#F1F5F9" />
        <Circle cx={15.5} cy={17} r={1.8} fill="#CBD5E1" fillOpacity={0.9} />
        <Circle cx={33.5} cy={17.5} r={1.5} fill="#94A3B8" />
        <Circle cx={24.5} cy={34.5} r={1.7} fill="#E2E8F0" fillOpacity={0.85} />
        <Circle cx={35.5} cy={23.5} r={1.2} fill="#CBD5E1" fillOpacity={0.75} />
        <Circle cx={11.5} cy={23.5} r={1.3} fill="#94A3B8" fillOpacity={0.8} />
      </Svg>
    );
  }

  if (tierNum === 2) {
    // TIER 02 — PROTO-STAR (#38BDF8 / Cyan)
    return (
      <Svg width={size} height={size} viewBox="0 0 48 48">
        <Defs>
          <RadialGradient id={`t2Core_${uid}`} cx="50%" cy="50%" r="50%">
            <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
            <Stop offset="45%" stopColor="#7DD3FC" stopOpacity="0.95" />
            <Stop offset="100%" stopColor="#38BDF8" stopOpacity="0.1" />
          </RadialGradient>
          <LinearGradient id={`t2Swirl_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor="#E0F2FE" stopOpacity="0.95" />
            <Stop offset="60%" stopColor="#38BDF8" stopOpacity="0.85" />
            <Stop offset="100%" stopColor="#0284C7" stopOpacity="0.25" />
          </LinearGradient>
        </Defs>
        <Circle cx={24} cy={24} r={19} fill={`url(#t2Core_${uid})`} fillOpacity={0.32} />
        {/* Inward-spiraling embryonic accretion disc / nebula swirls */}
        <Path
          d="M 8 24 C 8 13 18 7 29 10 C 37 12.5 40 20 35 26 C 31.5 30 25 29.5 24 24"
          fill="none"
          stroke={`url(#t2Swirl_${uid})`}
          strokeWidth={2.2}
          strokeLinecap="round"
        />
        <Path
          d="M 40 24 C 40 35 30 41 19 38 C 11 35.5 8 28 13 22 C 16.5 18 23 18.5 24 24"
          fill="none"
          stroke={`url(#t2Swirl_${uid})`}
          strokeWidth={2.2}
          strokeLinecap="round"
        />
        {/* Outer faint accretion ring */}
        <Ellipse
          cx={24}
          cy={24}
          rx={19}
          ry={11}
          transform="rotate(-28 24 24)"
          fill="none"
          stroke="#38BDF8"
          strokeOpacity={0.42}
          strokeWidth={1.1}
          strokeDasharray="3 3"
        />
        {/* Dense luminous proto-stellar core */}
        <Circle cx={24} cy={24} r={7.5} fill={`url(#t2Core_${uid})`} />
        <Circle cx={24} cy={24} r={3.6} fill="#FFFFFF" />
        <Circle cx={35} cy={13} r={1.6} fill="#7DD3FC" />
        <Circle cx={13} cy={35} r={1.5} fill="#38BDF8" />
      </Svg>
    );
  }

  if (tierNum === 3) {
    // TIER 03 — YELLOW STAR (#FACC15 / Solar Gold-Amber)
    return (
      <Svg width={size} height={size} viewBox="0 0 48 48">
        <Defs>
          <RadialGradient id={`t3Sphere_${uid}`} cx="38%" cy="32%" r="65%">
            <Stop offset="0%" stopColor="#FEF9C3" stopOpacity="1" />
            <Stop offset="48%" stopColor="#FACC15" stopOpacity="1" />
            <Stop offset="100%" stopColor="#B45309" stopOpacity="1" />
          </RadialGradient>
          <RadialGradient id={`t3Halo_${uid}`} cx="50%" cy="50%" r="50%">
            <Stop offset="0%" stopColor="#FACC15" stopOpacity="0.42" />
            <Stop offset="100%" stopColor="#FACC15" stopOpacity="0" />
          </RadialGradient>
        </Defs>
        {/* Warm solar corona */}
        <Circle cx={24} cy={24} r={21} fill={`url(#t3Halo_${uid})`} />
        {/* Back arc of tilted planetary/orbital ring */}
        <Ellipse
          cx={24}
          cy={24}
          rx={20}
          ry={7.8}
          transform="rotate(-24 24 24)"
          fill="none"
          stroke="#FDE047"
          strokeOpacity={0.62}
          strokeWidth={1.6}
        />
        {/* Glowing golden solar sphere */}
        <Circle cx={24} cy={24} r={10.8} fill={`url(#t3Sphere_${uid})`} />
        {/* Subtle specular highlight */}
        <Circle cx={20.5} cy={20} r={3.2} fill="#FFFFFF" fillOpacity={0.35} />
        {/* Front tilted ring highlight */}
        <Path
          d="M 6.2 31.8 A 20 7.8 -24 0 0 41.8 16.2"
          fill="none"
          stroke="#FEF08A"
          strokeOpacity={0.92}
          strokeWidth={1.7}
          strokeLinecap="round"
        />
        {/* Two orbiting moon / node dots */}
        <Circle cx={40.5} cy={16.6} r={3.1} fill="#FACC15" fillOpacity={0.45} />
        <Circle cx={40.5} cy={16.6} r={1.8} fill="#FEF9C3" />
        <Circle cx={7.5} cy={31.4} r={2.8} fill="#FACC15" fillOpacity={0.45} />
        <Circle cx={7.5} cy={31.4} r={1.6} fill="#FFFFFF" />
      </Svg>
    );
  }

  if (tierNum === 4) {
    // TIER 04 — WHITE STAR (#F8FAFC / Luminous White-Chrome)
    return (
      <Svg width={size} height={size} viewBox="0 0 48 48">
        <Defs>
          <RadialGradient id={`t4Halo_${uid}`} cx="50%" cy="50%" r="50%">
            <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.65" />
            <Stop offset="55%" stopColor="#E2E8F0" stopOpacity="0.22" />
            <Stop offset="100%" stopColor="#F8FAFC" stopOpacity="0" />
          </RadialGradient>
        </Defs>
        {/* Concentric diffraction halo rings */}
        <Circle cx={24} cy={24} r={21} fill={`url(#t4Halo_${uid})`} />
        <Circle
          cx={24}
          cy={24}
          r={18.5}
          fill="none"
          stroke="#F8FAFC"
          strokeOpacity={0.35}
          strokeWidth={1}
        />
        <Circle
          cx={24}
          cy={24}
          r={13}
          fill="none"
          stroke="#F8FAFC"
          strokeOpacity={0.55}
          strokeWidth={1.1}
          strokeDasharray="2 3"
        />
        {/* Secondary 4-point diagonal burst */}
        <Path
          d="M 13.5 13.5 L 22 20.8 L 34.5 13.5 L 27.2 22 L 34.5 34.5 L 26 27.2 L 13.5 34.5 L 20.8 26 Z"
          fill="#E2E8F0"
          fillOpacity={0.72}
        />
        {/* Primary high-intensity 4-point radiant star burst */}
        <Path
          d="M 24 4 L 26.8 20.6 L 44 24 L 26.8 27.4 L 24 44 L 21.2 27.4 L 4 24 L 21.2 20.6 Z"
          fill="#F8FAFC"
        />
        {/* Crisp bright-white core */}
        <Circle cx={24} cy={24} r={4.6} fill="#FFFFFF" />
      </Svg>
    );
  }

  // TIER 05 — SUPERNOVA (#A855F7 & #2DD4BF / Iridescent Violet-Teal)
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      <Defs>
        <LinearGradient id={`t5Ring_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor="#A855F7" stopOpacity="1" />
          <Stop offset="50%" stopColor="#E9D5FF" stopOpacity="1" />
          <Stop offset="100%" stopColor="#2DD4BF" stopOpacity="1" />
        </LinearGradient>
        <RadialGradient id={`t5Core_${uid}`} cx="50%" cy="50%" r="50%">
          <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
          <Stop offset="42%" stopColor="#2DD4BF" stopOpacity="0.85" />
          <Stop offset="78%" stopColor="#A855F7" stopOpacity="0.45" />
          <Stop offset="100%" stopColor="#A855F7" stopOpacity="0" />
        </RadialGradient>
      </Defs>
      {/* Explosive outer nebula glow */}
      <Circle cx={24} cy={24} r={22} fill={`url(#t5Core_${uid})`} fillOpacity={0.42} />
      {/* Dual concentric iridescent shockwave energy rings */}
      <Circle
        cx={24}
        cy={24}
        r={20}
        fill="none"
        stroke={`url(#t5Ring_${uid})`}
        strokeOpacity={0.85}
        strokeWidth={1.6}
        strokeDasharray="4 2.5"
      />
      <Circle
        cx={24}
        cy={24}
        r={14.2}
        fill="none"
        stroke={`url(#t5Ring_${uid})`}
        strokeOpacity={0.95}
        strokeWidth={1.5}
      />
      {/* Radiant outward shockwave rays */}
      <G stroke={`url(#t5Ring_${uid})`} strokeWidth={1.6} strokeLinecap="round">
        <Line x1={24} y1={3.5} x2={24} y2={11} />
        <Line x1={24} y1={37} x2={24} y2={44.5} />
        <Line x1={3.5} y1={24} x2={11} y2={24} />
        <Line x1={37} y1={24} x2={44.5} y2={24} />
        <Line x1={9.5} y1={9.5} x2={14.5} y2={14.5} />
        <Line x1={33.5} y1={33.5} x2={38.5} y2={38.5} />
        <Line x1={38.5} y1={9.5} x2={33.5} y2={14.5} />
        <Line x1={14.5} y1={33.5} x2={9.5} y2={38.5} />
      </G>
      {/* Central supernova star flare */}
      <Path
        d="M 24 10 L 26.8 20.8 L 38 24 L 26.8 27.2 L 24 38 L 21.2 27.2 L 10 24 L 21.2 20.8 Z"
        fill={`url(#t5Ring_${uid})`}
      />
      {/* Brilliant central singularity core */}
      <Circle cx={24} cy={24} r={5.4} fill="#FFFFFF" />
    </Svg>
  );
}
