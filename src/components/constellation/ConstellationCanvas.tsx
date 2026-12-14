import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Dimensions,
  Easing,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, { Circle, CircleProps, G, Line, LineProps } from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import { colors, fonts, typography } from '../../theme/theme';
import { FocusNode, UserProfile } from '../../types/models';
import { OrbitalAvatar } from '../ui';

// Strip RN-only `collapsable` injected by Animated.createAnimatedComponent so it never leaks onto DOM <line>/<circle> on Web
const SafeLine = React.forwardRef<Line, LineProps & { collapsable?: boolean }>(
  ({ collapsable: _collapsable, ...props }, ref) => <Line ref={ref} {...props} />
);
SafeLine.displayName = 'SafeLine';

const SafeCircle = React.forwardRef<Circle, CircleProps & { collapsable?: boolean }>(
  ({ collapsable: _collapsable, ...props }, ref) => <Circle ref={ref} {...props} />
);
SafeCircle.displayName = 'SafeCircle';

const AnimatedLine = Animated.createAnimatedComponent(SafeLine);
const AnimatedCircle = Animated.createAnimatedComponent(SafeCircle);

interface ConstellationCanvasProps {
  currentUser: UserProfile | null;
  nodes: FocusNode[];
  selectedNodeId: string | null;
  onSelectNode: (node: FocusNode) => void;
  onVectorLocked: (node: FocusNode) => void;
}

const SCREEN_WIDTH = Dimensions.get('window').width;
const CANVAS_SIZE = Math.min(SCREEN_WIDTH - 24, 372);
const CENTER = CANVAS_SIZE / 2;
const INNER_ORBIT_R = CANVAS_SIZE * 0.25;
const OUTER_ORBIT_R = CANVAS_SIZE * 0.39;

/**
 * Interactive Constellation Star-Chart using the 2-State Node Color System:
 * - Resting nodes & vectors: Soft Lavender Mist (`#C4B5FD`) 3-layer optical dot
 * - Selected / tapped node & vector: Smoothly transitions to Luminous Mint (`#6EE7B7`)
 *   paired with a `#FFFFFF` 4px inner core and 25% soft radial glow.
 */
export function ConstellationCanvas({
  currentUser,
  nodes,
  selectedNodeId,
  onSelectNode,
  onVectorLocked,
}: ConstellationCanvasProps) {
  const lineProgress = useRef(new Animated.Value(0)).current;
  const colorProgress = useRef(new Animated.Value(0)).current;
  const lockTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const visibleNodes = nodes.slice(0, 8);

  const nodePositions = visibleNodes.map((node, index) => {
    const count = Math.max(visibleNodes.length, 1);
    const angle = (index / count) * Math.PI * 2 - Math.PI / 2;
    const radius = index % 2 === 0 ? OUTER_ORBIT_R : INNER_ORBIT_R + 22;
    const x = CENTER + radius * Math.cos(angle);
    const y = CENTER + radius * Math.sin(angle);
    return { node, x, y, radius };
  });

  const activePos = nodePositions.find((p) => p.node.connectionId === selectedNodeId) ?? null;

  useEffect(() => {
    return () => {
      if (lockTimerRef.current) clearTimeout(lockTimerRef.current);
    };
  }, []);

  const handleNodeTap = (node: FocusNode) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    onSelectNode(node);

    if (lockTimerRef.current) clearTimeout(lockTimerRef.current);
    lineProgress.setValue(0);
    colorProgress.setValue(0);

    // Smoothly extend vector + transition color from nodeDefault (#C4B5FD) -> nodeSelected (#6EE7B7)
    Animated.parallel([
      Animated.timing(lineProgress, {
        toValue: 1,
        duration: 900,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }),
      Animated.timing(colorProgress, {
        toValue: 1,
        duration: 550,
        easing: Easing.out(Easing.quad),
        useNativeDriver: false,
      }),
    ]).start();

    lockTimerRef.current = setTimeout(() => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      onVectorLocked(node);
    }, 900);
  };

  const activeVectorLength = activePos
    ? Math.hypot(activePos.x - CENTER, activePos.y - CENTER)
    : 1;

  const animatedStrokeOffset = lineProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [activeVectorLength, 0],
  });

  const animatedVectorColor = colorProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [colors.nodeDefault, colors.nodeSelected],
  });

  const animatedGlowColor = colorProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [colors.nodeDefaultGlow, colors.nodeSelectedGlow],
  });

  return (
    <View style={[styles.container, { width: CANVAS_SIZE, height: CANVAS_SIZE }]}>
      {/* SVG Star Chart Reticle, Orbit Rings, 3-Layer Optical Dots & Animated Vector */}
      <Svg width={CANVAS_SIZE} height={CANVAS_SIZE} style={StyleSheet.absoluteFill}>
        {/* Subtle crosshairs */}
        <Line
          x1={CENTER}
          y1={12}
          x2={CENTER}
          y2={CANVAS_SIZE - 12}
          stroke={colors.gridLine}
          strokeWidth={1}
        />
        <Line
          x1={12}
          y1={CENTER}
          x2={CANVAS_SIZE - 12}
          y2={CENTER}
          stroke={colors.gridLine}
          strokeWidth={1}
        />

        {/* Orbital trajectory rings */}
        <Circle
          cx={CENTER}
          cy={CENTER}
          r={INNER_ORBIT_R + 22}
          stroke={colors.borderPearlescent}
          strokeWidth={1}
          strokeDasharray="3 5"
          fill="none"
        />
        <Circle
          cx={CENTER}
          cy={CENTER}
          r={OUTER_ORBIT_R}
          stroke={colors.borderPearlescent}
          strokeWidth={1}
          fill="none"
        />

        {/* Resting constellation vector lines in Soft Lavender Mist (#C4B5FD) */}
        {nodePositions.map(({ node, x, y }) => {
          const isSelected = node.connectionId === selectedNodeId;
          return (
            <Line
              key={`tether_${node.connectionId}`}
              x1={CENTER}
              y1={CENTER}
              x2={x}
              y2={y}
              stroke={colors.nodeDefault}
              strokeOpacity={isSelected ? 0.12 : 0.24}
              strokeWidth={1}
            />
          );
        })}

        {/* Active Animated Vector: transitions smoothly from #C4B5FD -> #6EE7B7 */}
        {activePos ? (
          <G>
            {/* Soft 25% outer glow trail */}
            <AnimatedLine
              x1={CENTER}
              y1={CENTER}
              x2={activePos.x}
              y2={activePos.y}
              stroke={animatedGlowColor}
              strokeWidth={7}
              strokeDasharray={`${activeVectorLength} ${activeVectorLength}`}
              strokeDashoffset={animatedStrokeOffset}
              strokeLinecap="round"
            />
            {/* Crisp luminous vector core */}
            <AnimatedLine
              x1={CENTER}
              y1={CENTER}
              x2={activePos.x}
              y2={activePos.y}
              stroke={animatedVectorColor}
              strokeWidth={2.2}
              strokeDasharray={`${activeVectorLength} ${activeVectorLength}`}
              strokeDashoffset={animatedStrokeOffset}
              strokeLinecap="round"
            />
            {/* Selected node outer halo ring */}
            <AnimatedCircle
              cx={activePos.x}
              cy={activePos.y}
              r={32}
              stroke={animatedVectorColor}
              strokeWidth={1.3}
              strokeDasharray="4 3"
              fill={animatedGlowColor}
            />
          </G>
        ) : null}

        {/* 3-Layer Optical Anchor Dots at every node's orbital intersection */}
        {nodePositions.map(({ node, x, y }) => {
          const isSelected = node.connectionId === selectedNodeId;
          // Place optical anchor dot right on the inner-facing edge of each node
          const dx = CENTER - x;
          const dy = CENTER - y;
          const dist = Math.max(1, Math.hypot(dx, dy));
          const dotX = x + (dx / dist) * 28;
          const dotY = y + (dy / dist) * 28;

          return isSelected ? (
            <G key={`opt_${node.connectionId}`}>
              <AnimatedCircle cx={dotX} cy={dotY} r={10} fill={animatedGlowColor} />
              <AnimatedCircle cx={dotX} cy={dotY} r={5} fill={animatedVectorColor} />
              <Circle cx={dotX} cy={dotY} r={2} fill={colors.nodeCore} />
            </G>
          ) : (
            <G key={`opt_${node.connectionId}`}>
              <Circle cx={dotX} cy={dotY} r={7.5} fill={colors.nodeDefaultGlow} />
              <Circle cx={dotX} cy={dotY} r={3.8} fill={colors.nodeDefault} />
              <Circle cx={dotX} cy={dotY} r={2} fill={colors.nodeCore} />
            </G>
          );
        })}
      </Svg>

      {/* Center Anchor Node: Current User */}
      <View style={[styles.centerNode, { left: CENTER - 34, top: CENTER - 34 }]}>
        <OrbitalAvatar
          name={currentUser?.displayName ?? 'YOU'}
          photoUrl={currentUser?.photoUrl}
          size={68}
          ringColor={activePos ? colors.nodeSelected : colors.nodeDefault}
          ringWidth={2}
        />
        <View
          style={[
            styles.centerTag,
            { borderColor: activePos ? colors.nodeSelected : colors.nodeDefault },
          ]}
        >
          <Text
            style={[
              styles.centerTagText,
              { color: activePos ? colors.nodeSelected : colors.nodeDefault },
            ]}
          >
            YOU
          </Text>
        </View>
      </View>

      {/* Orbiting Connection Nodes */}
      {nodePositions.map(({ node, x, y }) => {
        const isSelected = node.connectionId === selectedNodeId;
        const ringColor = isSelected ? colors.nodeSelected : colors.nodeDefault;
        const firstName = node.peer.displayName.split(' ')[0];

        return (
          <Pressable
            key={node.connectionId}
            onPress={() => handleNodeTap(node)}
            style={[styles.orbitNode, { left: x - 26, top: y - 26 }]}
          >
            <OrbitalAvatar
              name={node.peer.displayName}
              photoUrl={node.peer.photoUrl}
              size={52}
              ringColor={ringColor}
              ringWidth={isSelected ? 2.2 : 1.5}
            />
            <View style={styles.nodeLabelWrap}>
              <Text
                numberOfLines={1}
                style={[styles.nodeName, isSelected && { color: colors.nodeSelected }]}
              >
                {firstName}
              </Text>
              <Text style={styles.nodeWarmth}>{node.warmthScore}%</Text>
            </View>
          </Pressable>
        );
      })}

      {/* Empty State Reticle */}
      {visibleNodes.length === 0 ? (
        <View style={styles.emptyOverlay}>
          <Text style={typography.telemetryLabel}>NO ORBITING NODES YET</Text>
          <Text style={[typography.telemetryMeta, { textAlign: 'center' }]}>
            Use Connect tab to establish your first bilateral handshake.
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignSelf: 'center',
    position: 'relative',
  },
  centerNode: {
    position: 'absolute',
    width: 68,
    height: 68,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerTag: {
    position: 'absolute',
    bottom: -10,
    backgroundColor: colors.bgObsidian,
    borderWidth: 1,
    borderRadius: 3,
    paddingHorizontal: 5,
    paddingVertical: 1,
  },
  centerTagText: {
    fontFamily: fonts.mono,
    fontSize: 9,
    letterSpacing: 1,
  },
  orbitNode: {
    position: 'absolute',
    width: 52,
    alignItems: 'center',
  },
  nodeLabelWrap: {
    marginTop: 4,
    alignItems: 'center',
    backgroundColor: 'rgba(9, 14, 24, 0.82)',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 3,
  },
  nodeName: {
    fontFamily: fonts.heading,
    fontSize: 11,
    letterSpacing: -0.3,
    color: colors.textPrimary,
    maxWidth: 66,
  },
  nodeWarmth: {
    fontFamily: fonts.mono,
    fontSize: 9,
    color: colors.textSecondary,
    fontVariant: ['tabular-nums'],
  },
  emptyOverlay: {
    position: 'absolute',
    bottom: 14,
    left: 24,
    right: 24,
    alignItems: 'center',
    gap: 4,
  },
});
