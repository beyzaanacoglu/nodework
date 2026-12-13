import React from 'react';
import { View } from 'react-native';
import Svg, {
  Circle,
  ClipPath,
  Defs,
  Ellipse,
  G,
  Path,
  RadialGradient,
  Stop,
} from 'react-native-svg';
import {
  getStellarTierById,
  StellarSpherePalette,
  StellarTierId,
} from '../../constants/stellarTiers';
import { colors } from '../../theme/theme';

interface StellarPlanetOrbProps {
  tierId: StellarTierId;
  size?: number;
  /** Number of glowing orbital axis telemetry dots (scales with progress toward next tier) */
  axisDots?: number;
  /** Optional sphere palette override (used by Mode A Neutral Pearl-Silver theme) */
  paletteOverride?: StellarSpherePalette;
  /** Highlights a specific orbital axis dot (or all when true) in Luminous Mint (#6EE7B7) */
  selectedAxisIndex?: number | null;
}

/**
 * Renders a volumetric satin-shaded 3D celestial sphere for tiers 1-5:
 * - Soft top-left directional radial lighting
 * - Subtle atmospheric cloud bands clipped to the sphere
 * - Multi-layered silky translucent frosted orbital rings (back + front depth layering)
 * - 3-layer optical orbital axis dots (#FFFFFF core + #C4B5FD/#6EE7B7 mid-halo + 25% outer glow)
 */
export function StellarPlanetOrb({
  tierId,
  size = 112,
  axisDots,
  paletteOverride,
  selectedAxisIndex = null,
}: StellarPlanetOrbProps) {
  const tier = getStellarTierById(tierId);
  const palette = paletteOverride ?? tier.palette;
  const cx = size / 2;
  const cy = size / 2;
  const sphereR = size * 0.27;
  const ringRx = size * 0.43;
  const ringRy = size * 0.145;
  const dotCount = Math.max(1, axisDots ?? tier.baseAxisDots);

  const gradId = `sphere_${tierId}_${size}`;
  const glowId = `glow_${tierId}_${size}`;
  const clipId = `clip_${tierId}_${size}`;

  // Compute telemetry axis anchor dots evenly around the primary tilted orbital ellipse (-18 deg)
  const tiltRad = (-18 * Math.PI) / 180;
  const cosT = Math.cos(tiltRad);
  const sinT = Math.sin(tiltRad);

  const dots = Array.from({ length: dotCount }, (_, i) => {
    const theta = (i / dotCount) * Math.PI * 2 + 0.35;
    const rx = i % 2 === 1 && tier.ringCount >= 2 ? ringRx * 0.88 : ringRx;
    const ry = i % 2 === 1 && tier.ringCount >= 2 ? ringRy * 1.35 : ringRy;
    const lx = rx * Math.cos(theta);
    const ly = ry * Math.sin(theta);
    const x = cx + lx * cosT - ly * sinT;
    const y = cy + lx * sinT + ly * cosT;
    const isFront = Math.sin(theta) >= 0;
    return { x, y, isFront, key: `dot_${i}` };
  });

  // Front half-ellipse arc path (drawn OVER the sphere for authentic 3D ring occlusion)
  const frontArcPath = `M ${cx - ringRx} ${cy} A ${ringRx} ${ringRy} 0 0 0 ${cx + ringRx} ${cy}`;
  const innerFrontArcPath = `M ${cx - ringRx * 0.82} ${cy} A ${ringRx * 0.82} ${ringRy * 0.82} 0 0 0 ${cx + ringRx * 0.82} ${cy}`;

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <Defs>
          {/* Ambient nebula luminosity behind the planet */}
          <RadialGradient id={glowId} cx="50%" cy="50%" r="50%">
            <Stop offset="0%" stopColor={palette.glowColor} stopOpacity="1" />
            <Stop offset="62%" stopColor={palette.glowColor} stopOpacity="0.35" />
            <Stop offset="100%" stopColor={palette.glowColor} stopOpacity="0" />
          </RadialGradient>

          {/* Top-left directional satin 3D sphere shading */}
          <RadialGradient id={gradId} cx="50%" cy="50%" fx="32%" fy="28%" r="65%">
            <Stop offset="0%" stopColor={palette.highlight} stopOpacity="1" />
            <Stop offset="48%" stopColor={palette.midtone} stopOpacity="1" />
            <Stop offset="100%" stopColor={palette.shadow} stopOpacity="1" />
          </RadialGradient>

          <ClipPath id={clipId}>
            <Circle cx={cx} cy={cy} r={sphereR} />
          </ClipPath>
        </Defs>

        {/* 1. Ambient Nebula Glow */}
        <Circle cx={cx} cy={cy} r={size * 0.46} fill={`url(#${glowId})`} />

        {/* 2. Subtle Orbital Trajectory Axis Ellipses (Behind Sphere) */}
        <G transform={`rotate(-18 ${cx} ${cy})`}>
          <Ellipse
            cx={cx}
            cy={cy}
            rx={ringRx}
            ry={ringRy}
            stroke={palette.ringColor}
            strokeWidth={tier.tierNumber >= 4 ? 2.2 : 1.5}
            fill="none"
          />
          {tier.ringCount >= 2 ? (
            <Ellipse
              cx={cx}
              cy={cy}
              rx={ringRx * 0.82}
              ry={ringRy * 0.82}
              stroke={palette.ringColor}
              strokeWidth={1}
              strokeOpacity={0.6}
              fill="none"
            />
          ) : null}
          {tier.ringCount >= 3 ? (
            <Ellipse
              cx={cx}
              cy={cy}
              rx={ringRx * 1.07}
              ry={ringRy * 1.48}
              stroke={palette.ringColor}
              strokeWidth={0.9}
              strokeDasharray="3 4"
              strokeOpacity={0.55}
              fill="none"
            />
          ) : null}
        </G>

        {/* Secondary cross-axis telemetry ring for Tier 3+ */}
        {tier.tierNumber >= 3 ? (
          <G transform={`rotate(26 ${cx} ${cy})`}>
            <Ellipse
              cx={cx}
              cy={cy}
              rx={ringRx * 0.88}
              ry={ringRy * 1.1}
              stroke={palette.ringColor}
              strokeWidth={0.85}
              strokeDasharray="2 5"
              strokeOpacity={0.4}
              fill="none"
            />
          </G>
        ) : null}

        {/* Back-hemisphere 3-layer optical axis dots */}
        {dots
          .filter((d) => !d.isFront)
          .map((d, idx) => {
            const isSel = selectedAxisIndex === idx;
            const halo = isSel ? colors.nodeSelected : colors.nodeDefault;
            const glow = isSel ? colors.nodeSelectedGlow : colors.nodeDefaultGlow;
            return (
              <G key={d.key} opacity={0.82}>
                <Circle cx={d.x} cy={d.y} r={5.4} fill={glow} />
                <Circle cx={d.x} cy={d.y} r={2.8} fill={halo} />
                <Circle cx={d.x} cy={d.y} r={1.4} fill={colors.nodeCore} />
              </G>
            );
          })}

        {/* 3. Volumetric Satin 3D Planet Sphere */}
        <Circle cx={cx} cy={cy} r={sphereR} fill={`url(#${gradId})`} />

        {/* Subtle Atmospheric Cloud Bands (Clipped to Sphere) */}
        <G clipPath={`url(#${clipId})`} transform={`rotate(-14 ${cx} ${cy})`}>
          <Ellipse
            cx={cx}
            cy={cy - sphereR * 0.28}
            rx={sphereR * 1.15}
            ry={sphereR * 0.16}
            fill={palette.bandColor}
          />
          <Ellipse
            cx={cx + sphereR * 0.08}
            cy={cy + sphereR * 0.14}
            rx={sphereR * 1.2}
            ry={sphereR * 0.2}
            fill={palette.bandColor}
          />
          <Ellipse
            cx={cx - sphereR * 0.06}
            cy={cy + sphereR * 0.52}
            rx={sphereR * 0.95}
            ry={sphereR * 0.12}
            fill={palette.bandColor}
          />
        </G>

        {/* Subtle Pearlescent Rim Specular */}
        <Circle
          cx={cx}
          cy={cy}
          r={sphereR}
          stroke="rgba(255, 255, 255, 0.22)"
          strokeWidth={0.75}
          fill="none"
        />

        {/* 4. Silky Front Ring Arcs (In Front of Sphere) */}
        <G transform={`rotate(-18 ${cx} ${cy})`}>
          <Path
            d={frontArcPath}
            stroke={palette.ringColor}
            strokeWidth={tier.tierNumber >= 4 ? 2.4 : 1.75}
            fill="none"
          />
          {tier.ringCount >= 2 ? (
            <Path
              d={innerFrontArcPath}
              stroke={palette.highlight}
              strokeOpacity={0.45}
              strokeWidth={1.1}
              fill="none"
            />
          ) : null}
        </G>

        {/* 5. Front-Hemisphere 3-Layer Optical Axis Telemetry Nodes */}
        {dots
          .filter((d) => d.isFront)
          .map((d, idx) => {
            const isSel = selectedAxisIndex === idx;
            const halo = isSel ? colors.nodeSelected : colors.nodeDefault;
            const glow = isSel ? colors.nodeSelectedGlow : colors.nodeDefaultGlow;
            return (
              <G key={d.key}>
                <Circle cx={d.x} cy={d.y} r={isSel ? 8.5 : 6.5} fill={glow} />
                <Circle cx={d.x} cy={d.y} r={isSel ? 4.0 : 3.2} fill={halo} />
                <Circle cx={d.x} cy={d.y} r={isSel ? 2.0 : 1.6} fill={colors.nodeCore} />
              </G>
            );
          })}
      </Svg>
    </View>
  );
}
