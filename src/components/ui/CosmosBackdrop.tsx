import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

const STAR_DUST = [
  { cx: 12, cy: 9, r: 0.35, o: 0.45 },
  { cx: 28, cy: 17, r: 0.25, o: 0.3 },
  { cx: 47, cy: 7, r: 0.4, o: 0.5 },
  { cx: 74, cy: 14, r: 0.3, o: 0.35 },
  { cx: 88, cy: 22, r: 0.45, o: 0.55 },
  { cx: 18, cy: 36, r: 0.25, o: 0.28 },
  { cx: 63, cy: 31, r: 0.35, o: 0.42 },
  { cx: 82, cy: 48, r: 0.3, o: 0.36 },
  { cx: 9, cy: 58, r: 0.4, o: 0.45 },
  { cx: 35, cy: 62, r: 0.25, o: 0.28 },
  { cx: 55, cy: 71, r: 0.35, o: 0.4 },
  { cx: 91, cy: 76, r: 0.3, o: 0.38 },
  { cx: 22, cy: 84, r: 0.4, o: 0.48 },
  { cx: 69, cy: 89, r: 0.25, o: 0.3 },
  { cx: 44, cy: 93, r: 0.35, o: 0.4 },
];

/**
 * Deep Midnight-Slate Cosmos backdrop (#090E18 to #11192A radial gradient + subtle starlight dust)
 * designed so 3D Glass-Block cards softly refract the starry field behind them.
 */
export function CosmosBackdrop({ children }: { children: React.ReactNode }) {
  return (
    <View style={styles.root}>
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Svg width="100%" height="100%" preserveAspectRatio="xMidYMid slice" viewBox="0 0 100 100">
          <Defs>
            <RadialGradient id="cosmosBg" cx="35%" cy="18%" r="85%">
              <Stop offset="0%" stopColor="#131E33" stopOpacity="1" />
              <Stop offset="55%" stopColor="#0D1424" stopOpacity="1" />
              <Stop offset="100%" stopColor="#090E18" stopOpacity="1" />
            </RadialGradient>
          </Defs>
          <Rect x="0" y="0" width="100" height="100" fill="url(#cosmosBg)" />
          {STAR_DUST.map((s, idx) => (
            <Circle
              key={idx}
              cx={s.cx}
              cy={s.cy}
              r={s.r}
              fill="#E2EEF2"
              fillOpacity={s.o}
            />
          ))}
        </Svg>
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#090E18',
  },
});
