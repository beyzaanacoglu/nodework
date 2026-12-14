import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  PanResponder,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import Svg, { Circle, G, Line, Path } from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import { colors, fonts, typography } from '../../theme/theme';
import { FocusNode, UserProfile } from '../../types/models';
import { OrbitalAvatar } from '../ui';

interface ConstellationCanvasProps {
  currentUser: UserProfile | null;
  nodes: FocusNode[];
  selectedNodeId: string | null;
  onSelectNode: (node: FocusNode) => void;
  onVectorLocked: (node: FocusNode) => void;
  availableWidth?: number;
  availableHeight?: number;
}

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

interface ProjectedNode {
  node: FocusNode;
  screenX: number;
  screenY: number;
  z: number;
  scale: number;
  opacity: number;
  zIndex: number;
  isFront: boolean;
}

const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
const RING_SEGMENTS = 36;
const DRAG_THRESHOLD_PX = 6;
const DRAG_SENSITIVITY = 0.0085;
const INERTIA_DAMPING = 0.94;
const IDLE_YAW_SPEED = 0.0028;
const IDLE_PITCH_TARGET = 0.18;

function rotatePoint3D(p: Vec3, rotX: number, rotY: number): Vec3 {
  const cosY = Math.cos(rotY);
  const sinY = Math.sin(rotY);
  const x1 = p.x * cosY + p.z * sinY;
  const z1 = -p.x * sinY + p.z * cosY;
  const y1 = p.y;

  const cosX = Math.cos(rotX);
  const sinX = Math.sin(rotX);
  const y2 = y1 * cosX - z1 * sinX;
  const z2 = y1 * sinX + z1 * cosX;

  return { x: x1, y: y2, z: z2 };
}

function buildProjectedRingPath(
  points: Vec3[],
  rotX: number,
  rotY: number,
  radius: number,
  focalLength: number,
  cx: number,
  cy: number
): string {
  let d = '';
  for (let i = 0; i < points.length; i++) {
    const rp = rotatePoint3D(
      {
        x: points[i].x * radius,
        y: points[i].y * radius,
        z: points[i].z * radius,
      },
      rotX,
      rotY
    );
    const persp = focalLength / Math.max(40, focalLength - rp.z);
    const sx = cx + rp.x * persp;
    const sy = cy + rp.y * persp;
    d += i === 0 ? `M ${sx.toFixed(1)} ${sy.toFixed(1)}` : ` L ${sx.toFixed(1)} ${sy.toFixed(1)}`;
  }
  return `${d} Z`;
}

// Precompute unit wireframe latitude & longitude rings
const LATITUDE_DEGREES = [-38, 0, 38];
const LONGITUDE_DEGREES = [0, 60, 120];

const UNIT_LAT_RINGS: Vec3[][] = LATITUDE_DEGREES.map((deg) => {
  const latRad = (deg * Math.PI) / 180;
  const y = Math.sin(latRad);
  const r = Math.cos(latRad);
  return Array.from({ length: RING_SEGMENTS }, (_, i) => {
    const a = (i / RING_SEGMENTS) * Math.PI * 2;
    return { x: Math.cos(a) * r, y, z: Math.sin(a) * r };
  });
});

const UNIT_LON_RINGS: Vec3[][] = LONGITUDE_DEGREES.map((deg) => {
  const lonRad = (deg * Math.PI) / 180;
  const cosL = Math.cos(lonRad);
  const sinL = Math.sin(lonRad);
  return Array.from({ length: RING_SEGMENTS }, (_, i) => {
    const a = (i / RING_SEGMENTS) * Math.PI * 2;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    return { x: ca * cosL, y: sa, z: ca * sinL };
  });
});

/**
 * Interactive 3D Rotating Constellation Sphere:
 * - Fixed gravitational user core (`YOU`) strictly anchored at 3D origin (0, 0, 0).
 * - Attendee nodes distributed across a Fibonacci sphere lattice with perspective depth projection.
 * - Full 360° touch/mouse drag rotation with smooth inertia, gentle idle auto-drift,
 *   and < 6px tap-vs-drag discrimination so tapping any rotating node cleanly opens its dossier sheet.
 */
export function ConstellationCanvas({
  currentUser,
  nodes,
  selectedNodeId,
  onSelectNode,
  onVectorLocked,
  availableWidth,
  availableHeight,
}: ConstellationCanvasProps) {
  const { width: winWidth, height: winHeight } = useWindowDimensions();

  // Dynamic responsive canvas & mathematically bounded sphere radius so outer nodes never clip
  const effectiveWidth = Math.min(availableWidth ?? winWidth - 32, 460);
  const effectiveHeight = Math.min(
    effectiveWidth,
    Math.max(296, (availableHeight ?? winHeight - 240) * 0.62),
    420
  );
  const canvasWidth = Math.max(270, Math.round(effectiveWidth));
  const canvasHeight = Math.max(290, Math.round(effectiveHeight));
  const cx = canvasWidth / 2;
  const cy = canvasHeight / 2;

  const rawRadius = Math.min(canvasWidth, canvasHeight) * 0.34 - 28;
  const maxBoundedRadius = (Math.min(cx, cy) - 42) / 1.32;
  const sphereRadius = Math.max(66, Math.min(rawRadius, maxBoundedRadius));
  const focalLength = sphereRadius * 4.1;

  const visibleNodes = useMemo(() => nodes.slice(0, 12), [nodes]);

  // Fibonacci lattice unit vectors for all visible nodes
  const fibonacciUnitPositions = useMemo<Vec3[]>(() => {
    const count = visibleNodes.length;
    if (count === 0) return [];
    return visibleNodes.map((_, index) => {
      const y = 1 - ((index + 0.5) / count) * 2;
      const rAtY = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = GOLDEN_ANGLE * index;
      return {
        x: Math.cos(theta) * rAtY,
        y,
        z: Math.sin(theta) * rAtY,
      };
    });
  }, [visibleNodes]);

  // Mutable 3D rotation & physics refs + render state
  const rotRef = useRef({ x: 0.22, y: 0.35 });
  const velRef = useRef({ x: 0, y: 0 });
  const isDraggingRef = useRef(false);
  const lastDragRef = useRef({ dx: 0, dy: 0 });
  const selectedIdRef = useRef<string | null>(selectedNodeId);
  const lockTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [rotation, setRotation] = useState({ x: 0.22, y: 0.35 });

  useEffect(() => {
    selectedIdRef.current = selectedNodeId;
  }, [selectedNodeId]);

  useEffect(() => {
    return () => {
      if (lockTimerRef.current) clearTimeout(lockTimerRef.current);
    };
  }, []);

  // Smooth animation loop for rotational inertia + gentle idle auto-drift
  useEffect(() => {
    let rafId = 0;

    const tick = () => {
      if (!isDraggingRef.current) {
        const vx = velRef.current.x;
        const vy = velRef.current.y;
        const speed = Math.hypot(vx, vy);

        if (speed > 0.0004) {
          rotRef.current.x += vx;
          rotRef.current.y += vy;
          velRef.current.x = vx * INERTIA_DAMPING;
          velRef.current.y = vy * INERTIA_DAMPING;
          setRotation({ x: rotRef.current.x, y: rotRef.current.y });
        } else if (!selectedIdRef.current) {
          velRef.current.x = 0;
          velRef.current.y = 0;
          rotRef.current.y += IDLE_YAW_SPEED;
          rotRef.current.x += (IDLE_PITCH_TARGET - rotRef.current.x) * 0.004;
          setRotation({ x: rotRef.current.x, y: rotRef.current.y });
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  // 360° touch & mouse drag PanResponder with < 6px tap-vs-drag threshold
  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onMoveShouldSetPanResponder: (_, gesture) =>
          Math.hypot(gesture.dx, gesture.dy) >= DRAG_THRESHOLD_PX,
        onMoveShouldSetPanResponderCapture: (_, gesture) =>
          Math.hypot(gesture.dx, gesture.dy) >= DRAG_THRESHOLD_PX,
        onPanResponderGrant: () => {
          isDraggingRef.current = true;
          velRef.current = { x: 0, y: 0 };
          lastDragRef.current = { dx: 0, dy: 0 };
        },
        onPanResponderMove: (_, gesture) => {
          const ddx = gesture.dx - lastDragRef.current.dx;
          const ddy = gesture.dy - lastDragRef.current.dy;
          lastDragRef.current = { dx: gesture.dx, dy: gesture.dy };

          const dyaw = ddx * DRAG_SENSITIVITY;
          const dpitch = -ddy * DRAG_SENSITIVITY;

          rotRef.current.y += dyaw;
          rotRef.current.x += dpitch;
          velRef.current = { x: dpitch, y: dyaw };

          setRotation({ x: rotRef.current.x, y: rotRef.current.y });
        },
        onPanResponderRelease: () => {
          isDraggingRef.current = false;
        },
        onPanResponderTerminate: () => {
          isDraggingRef.current = false;
        },
      }),
    []
  );

  const handleNodeTap = (node: FocusNode) => {
    velRef.current = { x: 0, y: 0 };
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    onSelectNode(node);

    if (lockTimerRef.current) clearTimeout(lockTimerRef.current);
    lockTimerRef.current = setTimeout(() => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      onVectorLocked(node);
    }, 260);
  };

  // Project all nodes into 2D screen space with perspective scaling & depth sorting
  const projectedNodes = useMemo<ProjectedNode[]>(() => {
    return visibleNodes
      .map((node, idx) => {
        const unit = fibonacciUnitPositions[idx];
        const rp = rotatePoint3D(
          {
            x: unit.x * sphereRadius,
            y: unit.y * sphereRadius,
            z: unit.z * sphereRadius,
          },
          rotation.x,
          rotation.y
        );

        const persp = focalLength / Math.max(40, focalLength - rp.z);
        const screenX = cx + rp.x * persp;
        const screenY = cy + rp.y * persp;
        const isFront = rp.z > 0;

        let scale: number;
        let opacity: number;
        let zIndex: number;

        if (isFront) {
          const tFront = Math.min(1, rp.z / sphereRadius);
          scale = 1.0 + tFront * 0.18;
          opacity = 1.0;
          zIndex = 55 + Math.round(tFront * 40);
        } else {
          const tBack = Math.max(0, (rp.z + sphereRadius) / sphereRadius);
          scale = 0.68 + tBack * 0.27;
          opacity = 0.45 + tBack * 0.35;
          zIndex = 10 + Math.round(tBack * 35);
        }

        return {
          node,
          screenX,
          screenY,
          z: rp.z,
          scale,
          opacity,
          zIndex,
          isFront,
        };
      })
      .sort((a, b) => a.z - b.z);
  }, [visibleNodes, fibonacciUnitPositions, sphereRadius, rotation.x, rotation.y, focalLength, cx, cy]);

  const backNodes = useMemo(() => projectedNodes.filter((n) => !n.isFront), [projectedNodes]);
  const frontNodes = useMemo(() => projectedNodes.filter((n) => n.isFront), [projectedNodes]);
  const activeNode = useMemo(
    () => projectedNodes.find((p) => p.node.connectionId === selectedNodeId) ?? null,
    [projectedNodes, selectedNodeId]
  );

  // Compute rotating 3D wireframe latitude & longitude SVG paths
  const latPaths = useMemo(
    () =>
      UNIT_LAT_RINGS.map((ring) =>
        buildProjectedRingPath(ring, rotation.x, rotation.y, sphereRadius, focalLength, cx, cy)
      ),
    [rotation.x, rotation.y, sphereRadius, focalLength, cx, cy]
  );

  const lonPaths = useMemo(
    () =>
      UNIT_LON_RINGS.map((ring) =>
        buildProjectedRingPath(ring, rotation.x, rotation.y, sphereRadius, focalLength, cx, cy)
      ),
    [rotation.x, rotation.y, sphereRadius, focalLength, cx, cy]
  );

  const renderOrbitNode = (item: ProjectedNode) => {
    const { node, screenX, screenY, scale, opacity, zIndex } = item;
    const isSelected = node.connectionId === selectedNodeId;
    const ringColor = isSelected ? colors.nodeSelected : colors.nodeDefault;
    const firstName = node.peer.displayName.split(' ')[0];

    return (
      <Pressable
        key={node.connectionId}
        onPress={() => handleNodeTap(node)}
        style={[
          styles.orbitNode,
          {
            left: screenX - 26,
            top: screenY - 26,
            zIndex: isSelected ? 100 : zIndex,
            opacity: isSelected ? 1 : opacity,
            transform: [{ scale: isSelected ? Math.max(scale, 1.12) : scale }],
          },
        ]}
      >
        <OrbitalAvatar
          name={node.peer.displayName}
          photoUrl={node.peer.photoUrl}
          size={52}
          ringColor={ringColor}
          ringWidth={isSelected ? 2.4 : 1.5}
        />
        <View
          style={[
            styles.nodeLabelWrap,
            isSelected && { borderColor: colors.nodeSelected, borderWidth: 1 },
          ]}
        >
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
  };

  return (
    <View
      {...panResponder.panHandlers}
      style={[
        styles.container,
        {
          width: canvasWidth,
          height: canvasHeight,
        },
        Platform.OS === 'web' ? ({ userSelect: 'none', touchAction: 'none', cursor: 'grab' } as object) : null,
      ]}
    >
      {/* Back-layer SVG: 3D Wireframe Sphere Rings + Tether Lines + Active Vector */}
      <Svg
        width={canvasWidth}
        height={canvasHeight}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      >
        {/* Subtle outer spherical horizon glow ring */}
        <Circle
          cx={cx}
          cy={cy}
          r={sphereRadius * 1.04}
          stroke={colors.borderPearlescent}
          strokeOpacity={0.35}
          strokeWidth={1}
          strokeDasharray="3 6"
          fill="none"
        />

        {/* Rotating 3D Latitude Rings */}
        {latPaths.map((d, i) => (
          <Path
            key={`lat_${i}`}
            d={d}
            stroke={colors.borderPearlescent}
            strokeOpacity={i === 1 ? 0.55 : 0.28}
            strokeWidth={i === 1 ? 1.1 : 0.85}
            strokeDasharray={i === 1 ? undefined : '3 5'}
            fill="none"
          />
        ))}

        {/* Rotating 3D Longitude Meridians */}
        {lonPaths.map((d, i) => (
          <Path
            key={`lon_${i}`}
            d={d}
            stroke={colors.borderPearlescent}
            strokeOpacity={0.28}
            strokeWidth={0.85}
            fill="none"
          />
        ))}

        {/* Depth-modulated Tether Lines connecting every node back to central YOU core (0,0,0) */}
        {projectedNodes.map((item) => {
          const isSelected = item.node.connectionId === selectedNodeId;
          if (isSelected) return null;
          return (
            <Line
              key={`tether_${item.node.connectionId}`}
              x1={cx}
              y1={cy}
              x2={item.screenX}
              y2={item.screenY}
              stroke={colors.nodeDefault}
              strokeOpacity={item.isFront ? 0.28 : 0.12}
              strokeWidth={item.isFront ? 1.1 : 0.8}
            />
          );
        })}

        {/* Active Selected Vector & Luminous Mint Halo */}
        {activeNode ? (
          <G>
            <Line
              x1={cx}
              y1={cy}
              x2={activeNode.screenX}
              y2={activeNode.screenY}
              stroke={colors.nodeSelectedGlow}
              strokeWidth={7}
              strokeLinecap="round"
            />
            <Line
              x1={cx}
              y1={cy}
              x2={activeNode.screenX}
              y2={activeNode.screenY}
              stroke={colors.nodeSelected}
              strokeWidth={2.2}
              strokeLinecap="round"
            />
            <Circle
              cx={activeNode.screenX}
              cy={activeNode.screenY}
              r={32 * activeNode.scale}
              stroke={colors.nodeSelected}
              strokeWidth={1.3}
              strokeDasharray="4 3"
              fill={colors.nodeSelectedGlow}
            />
          </G>
        ) : null}

        {/* 3-Layer Optical Anchor Dots at each node's tether intersection */}
        {projectedNodes.map((item) => {
          const isSelected = item.node.connectionId === selectedNodeId;
          const dx = cx - item.screenX;
          const dy = cy - item.screenY;
          const dist = Math.max(1, Math.hypot(dx, dy));
          const offset = 26 * item.scale;
          const dotX = item.screenX + (dx / dist) * offset;
          const dotY = item.screenY + (dy / dist) * offset;
          const dotOpacity = isSelected ? 1 : item.opacity;

          return (
            <G key={`opt_${item.node.connectionId}`} opacity={dotOpacity}>
              <Circle
                cx={dotX}
                cy={dotY}
                r={isSelected ? 9 : 6.5 * item.scale}
                fill={isSelected ? colors.nodeSelectedGlow : colors.nodeDefaultGlow}
              />
              <Circle
                cx={dotX}
                cy={dotY}
                r={isSelected ? 4.5 : 3.2 * item.scale}
                fill={isSelected ? colors.nodeSelected : colors.nodeDefault}
              />
              <Circle cx={dotX} cy={dotY} r={1.8} fill={colors.nodeCore} />
            </G>
          );
        })}
      </Svg>

      {/* Back Hemisphere Nodes (z <= 0) — pass cleanly behind YOU */}
      {backNodes.map(renderOrbitNode)}

      {/* Fixed Gravitational Core: Current User (YOU) strictly anchored at (0, 0, 0) */}
      <View
        pointerEvents="none"
        style={[styles.centerNode, { left: cx - 34, top: cy - 34, zIndex: 50 }]}
      >
        <View
          style={[
            styles.coreHalo,
            {
              backgroundColor: activeNode ? colors.nodeSelectedGlow : colors.nodeDefaultGlow,
            },
          ]}
        />
        <OrbitalAvatar
          name={currentUser?.displayName ?? 'YOU'}
          photoUrl={currentUser?.photoUrl}
          size={68}
          ringColor={activeNode ? colors.nodeSelected : colors.nodeDefault}
          ringWidth={2.2}
        />
        <View
          style={[
            styles.centerTag,
            { borderColor: activeNode ? colors.nodeSelected : colors.nodeDefault },
          ]}
        >
          <Text
            style={[
              styles.centerTagText,
              { color: activeNode ? colors.nodeSelected : colors.nodeDefault },
            ]}
          >
            YOU
          </Text>
        </View>
      </View>

      {/* Front Hemisphere Nodes (z > 0) — pass crisply in front of YOU */}
      {frontNodes.map(renderOrbitNode)}

      {/* Empty State Reticle */}
      {visibleNodes.length === 0 ? (
        <View style={styles.emptyOverlay} pointerEvents="none">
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
    overflow: 'visible',
  },
  centerNode: {
    position: 'absolute',
    width: 68,
    height: 68,
    alignItems: 'center',
    justifyContent: 'center',
  },
  coreHalo: {
    position: 'absolute',
    width: 92,
    height: 92,
    borderRadius: 46,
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
    backgroundColor: 'rgba(9, 14, 24, 0.86)',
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
