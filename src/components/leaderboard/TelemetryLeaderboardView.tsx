import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  TextStyle,
  View,
} from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import { Crown, Flame, Sparkles, TrendingUp, Users, Zap } from 'lucide-react-native';
import { colors, fonts, radii, spacing, typography } from '../../theme/theme';
import { GlassBlockCard, OrbitalAvatar, TelemetryBadge, TelemetryButton } from '../ui';
import { useAuthStore } from '../../store/useAuthStore';
import { useNetworkStore } from '../../store/useNetworkStore';
import { useEventArenaStore } from '../../store/useEventArenaStore';
import { useActiveTheme } from '../../hooks/useActiveTheme';
import {
  buildOrbitLeaderboard,
  getOrbitTierEvolution,
  LeaderboardScope,
  OrbitLeaderboardRow,
  OrbitTierConfig,
} from '../../utils/orbitLeaderboard';

// ============================================================================
// Rolling Odometer Telemetry Counter
// ============================================================================

interface OdometerNumberProps {
  value: number;
  suffix?: string;
  durationMs?: number;
  style?: StyleProp<TextStyle>;
}

function OdometerNumber({ value, suffix = '', durationMs = 620, style }: OdometerNumberProps) {
  const [display, setDisplay] = useState(0);
  const currentRef = useRef(0);

  useEffect(() => {
    const startVal = currentRef.current;
    const endVal = Math.round(value);
    if (startVal === endVal) {
      setDisplay(endVal);
      return;
    }

    const startTime = Date.now();
    let rafId = 0;

    const step = () => {
      const elapsed = Date.now() - startTime;
      const t = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      const next = Math.round(startVal + (endVal - startVal) * eased);
      currentRef.current = next;
      setDisplay(next);
      if (t < 1) {
        rafId = requestAnimationFrame(step);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [value, durationMs]);

  return (
    <Text style={[styles.odometerBase, style]}>
      {display.toLocaleString()}
      {suffix}
    </Text>
  );
}

// ============================================================================
// 5-Tier Celestial Badge with Orbital Shockwave & Spring Morph Animation
// ============================================================================

interface CelestialBadgeProps {
  tier: OrbitTierConfig;
  size?: number;
  shockwaveKey?: number;
}

function CelestialEvolutionBadge({ tier, size = 44, shockwaveKey = 0 }: CelestialBadgeProps) {
  const badgeScale = useRef(new Animated.Value(1)).current;
  const shockScale = useRef(new Animated.Value(1)).current;
  const shockOpacity = useRef(new Animated.Value(0)).current;
  const chromaticPulse = useRef(new Animated.Value(0)).current;
  const prevKeyRef = useRef(shockwaveKey);

  // Continuous gentle pulse for Tier 5 Supernova chromatic ring
  useEffect(() => {
    if (!tier.isChromatic) {
      chromaticPulse.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(chromaticPulse, {
          toValue: 1,
          duration: 1800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(chromaticPulse, {
          toValue: 0,
          duration: 1800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [tier.isChromatic, chromaticPulse]);

  // Orbital Shockwave & Spring Morph (scale: 0.7 -> 1.15 -> 1.0) on tier level-up
  useEffect(() => {
    if (shockwaveKey === prevKeyRef.current) return;
    prevKeyRef.current = shockwaveKey;

    badgeScale.setValue(0.7);
    shockScale.setValue(1);
    shockOpacity.setValue(0.9);

    Animated.parallel([
      Animated.sequence([
        Animated.spring(badgeScale, {
          toValue: 1.15,
          friction: 5,
          tension: 140,
          useNativeDriver: true,
        }),
        Animated.spring(badgeScale, {
          toValue: 1.0,
          friction: 6,
          tension: 110,
          useNativeDriver: true,
        }),
      ]),
      Animated.timing(shockScale, {
        toValue: 2.35,
        duration: 780,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(shockOpacity, {
        toValue: 0,
        duration: 780,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
    ]).start();
  }, [shockwaveKey, badgeScale, shockScale, shockOpacity]);

  const gradId = `tierGrad_${tier.id}_${size}`;
  const half = size / 2;

  return (
    <View style={[styles.badgeWrap, { width: size, height: size }]}>
      {/* Expanding Orbital Shockwave Ring */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.shockwaveRing,
          {
            width: size,
            height: size,
            borderRadius: half,
            borderColor: tier.primaryColor,
            opacity: shockOpacity,
            transform: [{ scale: shockScale }],
          },
        ]}
      />

      {/* Tier 5 Supernova Iridescent Outer Pulse */}
      {tier.isChromatic ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.chromaticHalo,
            {
              width: size + 10,
              height: size + 10,
              borderRadius: (size + 10) / 2,
              borderColor: colors.nodeSelected,
              opacity: chromaticPulse.interpolate({
                inputRange: [0, 1],
                outputRange: [0.32, 0.82],
              }),
              transform: [
                {
                  scale: chromaticPulse.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.96, 1.08],
                  }),
                },
              ],
            },
          ]}
        />
      ) : null}

      <Animated.View style={{ transform: [{ scale: badgeScale }] }}>
        <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <Defs>
            <LinearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <Stop offset="0%" stopColor={tier.primaryColor} stopOpacity="1" />
              <Stop
                offset="50%"
                stopColor={tier.isChromatic ? '#C4B5FD' : tier.primaryColor}
                stopOpacity="1"
              />
              <Stop offset="100%" stopColor={tier.secondaryColor} stopOpacity="0.85" />
            </LinearGradient>
          </Defs>
          <Circle
            cx={half}
            cy={half}
            r={half - 2}
            fill={tier.glowFill}
            stroke={`url(#${gradId})`}
            strokeWidth={tier.isChromatic ? 2.2 : 1.7}
          />
          <Circle
            cx={half}
            cy={half}
            r={half - 7}
            fill="none"
            stroke={tier.primaryColor}
            strokeOpacity={0.45}
            strokeWidth={1}
            strokeDasharray={tier.tierNumber >= 3 ? '3 3' : undefined}
          />
          <Circle cx={half} cy={half} r={Math.max(4, size * 0.14)} fill={`url(#${gradId})`} />
        </Svg>
        <View style={styles.badgeNumOverlay} pointerEvents="none">
          <Text style={[styles.badgeNumText, { color: colors.bgObsidian }]}>
            {tier.tierNumber}
          </Text>
        </View>
      </Animated.View>
    </View>
  );
}

// ============================================================================
// Animated Ranked Row with Rank Shift Slide & 1.5s Glow Highlight
// ============================================================================

interface AnimatedLeaderboardRowProps {
  row: OrbitLeaderboardRow;
  rankDelta: number;
  highlightTrigger: number;
}

function AnimatedLeaderboardRow({
  row,
  rankDelta,
  highlightTrigger,
}: AnimatedLeaderboardRowProps) {
  const slideY = useRef(new Animated.Value(0)).current;
  const glowAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (rankDelta > 0) {
      slideY.setValue(14);
      Animated.spring(slideY, {
        toValue: 0,
        friction: 7,
        tension: 120,
        useNativeDriver: true,
      }).start();
    }
  }, [row.rank, rankDelta, slideY]);

  useEffect(() => {
    if (!row.isMe || highlightTrigger === 0) return;
    glowAnim.setValue(1);
    Animated.timing(glowAnim, {
      toValue: 0,
      duration: 1500,
      easing: Easing.out(Easing.quad),
      useNativeDriver: false,
    }).start();
  }, [row.isMe, highlightTrigger, glowAnim]);

  const highlightBorder = glowAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [row.isMe ? row.tier.borderColor : colors.borderPearlescent, colors.nodeSelected],
  });

  return (
    <Animated.View style={{ transform: [{ translateY: slideY }] }}>
      <Animated.View
        style={[
          styles.rowOuter,
          {
            borderColor: row.isMe ? highlightBorder : colors.borderPearlescent,
            backgroundColor: row.isMe ? 'rgba(28, 37, 54, 0.84)' : 'rgba(24, 33, 48, 0.62)',
          },
        ]}
      >
        <View style={styles.rankCol}>
          <Text
            style={[
              styles.rankNum,
              row.rank <= 3 && { color: row.tier.primaryColor },
            ]}
          >
            {String(row.rank).padStart(2, '0')}
          </Text>
          {rankDelta > 0 ? (
            <View style={styles.deltaPill}>
              <Text style={styles.deltaText}>▲ +{rankDelta}</Text>
            </View>
          ) : null}
        </View>

        <CelestialEvolutionBadge tier={row.tier} size={38} />

        <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
          <View style={styles.inlineRow}>
            <Text style={typography.planetTitle} numberOfLines={1}>
              {row.displayName}
            </Text>
            {row.isMe ? <TelemetryBadge label="YOU" tone="cyan" /> : null}
          </View>
          <View style={styles.rowMetrics}>
            <Text style={typography.telemetryMeta} numberOfLines={1}>
              {row.nodeCount} NODES · {row.avgWarmth}% WARMTH · {row.tier.name.toUpperCase()}
            </Text>
          </View>
        </View>

        <View style={styles.scoreCol}>
          <OdometerNumber
            value={row.orbitScore}
            style={[styles.scoreVal, { color: row.tier.primaryColor }]}
          />
          <Text style={styles.ptsLabel}>PTS</Text>
        </View>
      </Animated.View>
    </Animated.View>
  );
}

// ============================================================================
// Main Telemetry Leaderboard View
// ============================================================================

export function TelemetryLeaderboardView() {
  const profile = useAuthStore((s) => s.profile);
  const allNodes = useNetworkStore((s) => s.allNodes);
  const eventLeaderboard = useEventArenaStore((s) => s.leaderboard);
  const activeEvent = useEventArenaStore((s) => s.activeEvent);
  const active = useActiveTheme();

  const [scope, setScope] = useState<LeaderboardScope>('event');
  const [simBonusNodes, setSimBonusNodes] = useState(0);
  const [simBonusWarmth, setSimBonusWarmth] = useState(0);
  const [shockwaveKey, setShockwaveKey] = useState(0);
  const [highlightTrigger, setHighlightTrigger] = useState(0);
  const [rankDeltas, setRankDeltas] = useState<Record<string, number>>({});

  // Breathing halo animation for #1 Podium Card
  const haloAnim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(haloAnim, {
          toValue: 1,
          duration: 2100,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(haloAnim, {
          toValue: 0,
          duration: 2100,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [haloAnim]);

  const rows = useMemo(
    () =>
      buildOrbitLeaderboard({
        scope,
        eventEntries: eventLeaderboard,
        allNodes,
        profile,
        simulatedBonusNodes: simBonusNodes,
        simulatedBonusWarmth: simBonusWarmth,
      }),
    [scope, eventLeaderboard, allNodes, profile, simBonusNodes, simBonusWarmth]
  );

  const myRow = useMemo(() => rows.find((r) => r.isMe) ?? null, [rows]);
  const evolution = useMemo(
    () => getOrbitTierEvolution(myRow?.orbitScore ?? 0),
    [myRow?.orbitScore]
  );

  // Track rank shifts & tier level-ups cleanly
  const prevRanksRef = useRef<Record<string, number>>({});
  const prevTierRef = useRef<number | null>(null);
  const prevScopeRef = useRef<LeaderboardScope>(scope);

  useEffect(() => {
    if (prevScopeRef.current !== scope) {
      prevScopeRef.current = scope;
      const fresh: Record<string, number> = {};
      for (const r of rows) fresh[r.uid] = r.rank;
      prevRanksRef.current = fresh;
      setRankDeltas({});
      return;
    }

    const deltas: Record<string, number> = {};
    let myClimbed = false;
    for (const r of rows) {
      const prev = prevRanksRef.current[r.uid];
      if (prev !== undefined && prev > r.rank) {
        deltas[r.uid] = prev - r.rank;
        if (r.isMe) myClimbed = true;
      }
      prevRanksRef.current[r.uid] = r.rank;
    }

    if (Object.keys(deltas).length > 0) {
      setRankDeltas(deltas);
    }
    if (myClimbed) {
      setHighlightTrigger((k) => k + 1);
    }
  }, [rows, scope]);

  useEffect(() => {
    const currentTierNum = myRow?.tier.tierNumber ?? null;
    if (currentTierNum === null) return;
    if (prevTierRef.current !== null && currentTierNum > prevTierRef.current) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      setShockwaveKey((k) => k + 1);
      setHighlightTrigger((k) => k + 1);
    }
    prevTierRef.current = currentTierNum;
  }, [myRow?.tier.tierNumber]);

  const handleSimulateBoost = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    setSimBonusNodes((n) => n + 5);
    setSimBonusWarmth((w) => Math.min(28, w + 4));
    setHighlightTrigger((k) => k + 1);
  };

  const podiumFirst = rows[0] ?? null;
  const podiumSecond = rows[1] ?? null;
  const podiumThird = rows[2] ?? null;

  return (
    <View style={{ gap: spacing.md }}>
      {/* Segmented Scope Toggle: EVENT ORBIT | ALL-TIME CONSTELLATION */}
      <View style={styles.scopeBar}>
        {(
          [
            { key: 'event', label: 'EVENT ORBIT' },
            { key: 'global', label: 'ALL-TIME CONSTELLATION' },
          ] as const
        ).map((item) => {
          const isActive = scope === item.key;
          return (
            <Pressable
              key={item.key}
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                setScope(item.key);
              }}
              style={[
                styles.scopeBtn,
                isActive && {
                  backgroundColor: active.primaryGlow,
                  borderWidth: 1,
                  borderColor: active.badgeBorder,
                },
              ]}
            >
              <Text
                numberOfLines={1}
                style={[
                  typography.telemetryLabel,
                  isActive && { color: active.primaryAccent },
                ]}
              >
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Top 3 Orbital Podium Cards */}
      {podiumFirst ? (
        <View style={styles.podiumRow}>
          {/* #2 Podium */}
          {podiumSecond ? (
            <View style={styles.podiumSide}>
              <GlassBlockCard rimColor={podiumSecond.tier.borderColor} padded={false}>
                <View style={styles.podiumInner}>
                  <Text style={[styles.podiumRank, { color: podiumSecond.tier.primaryColor }]}>
                    #02
                  </Text>
                  <OrbitalAvatar
                    name={podiumSecond.displayName}
                    photoUrl={podiumSecond.photoUrl}
                    size={42}
                    ringColor={podiumSecond.tier.primaryColor}
                    ringWidth={1.8}
                  />
                  <Text style={styles.podiumName} numberOfLines={1}>
                    {podiumSecond.displayName.split(' ')[0]}
                  </Text>
                  <OdometerNumber
                    value={podiumSecond.orbitScore}
                    style={[styles.podiumScore, { color: podiumSecond.tier.primaryColor }]}
                  />
                  <Text style={styles.podiumMeta} numberOfLines={1}>
                    {podiumSecond.nodeCount}N · {podiumSecond.avgWarmth}%
                  </Text>
                </View>
              </GlassBlockCard>
            </View>
          ) : (
            <View style={styles.podiumSide} />
          )}

          {/* #1 Center Elevated Podium with Breathing Halo */}
          <View style={styles.podiumCenter}>
            <Animated.View
              pointerEvents="none"
              style={[
                styles.podiumBreathHalo,
                {
                  borderColor: podiumFirst.tier.primaryColor,
                  opacity: haloAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.22, 0.68],
                  }),
                  transform: [
                    {
                      scale: haloAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0.98, 1.03],
                      }),
                    },
                  ],
                },
              ]}
            />
            <GlassBlockCard rimColor={podiumFirst.tier.primaryColor} padded={false}>
              <View style={[styles.podiumInner, { paddingVertical: spacing.md }]}>
                <View style={styles.crownRow}>
                  <Crown size={12} color={podiumFirst.tier.primaryColor} />
                  <Text style={[styles.podiumRank, { color: podiumFirst.tier.primaryColor }]}>
                    #01
                  </Text>
                </View>
                <OrbitalAvatar
                  name={podiumFirst.displayName}
                  photoUrl={podiumFirst.photoUrl}
                  size={52}
                  ringColor={podiumFirst.tier.primaryColor}
                  ringWidth={2.2}
                />
                <Text style={styles.podiumName} numberOfLines={1}>
                  {podiumFirst.displayName.split(' ')[0]}
                </Text>
                <OdometerNumber
                  value={podiumFirst.orbitScore}
                  style={[styles.podiumScoreHero, { color: podiumFirst.tier.primaryColor }]}
                />
                <Text style={styles.podiumMeta} numberOfLines={1}>
                  {podiumFirst.nodeCount}N · {podiumFirst.avgWarmth}%
                </Text>
              </View>
            </GlassBlockCard>
          </View>

          {/* #3 Podium */}
          {podiumThird ? (
            <View style={styles.podiumSide}>
              <GlassBlockCard rimColor={podiumThird.tier.borderColor} padded={false}>
                <View style={styles.podiumInner}>
                  <Text style={[styles.podiumRank, { color: podiumThird.tier.primaryColor }]}>
                    #03
                  </Text>
                  <OrbitalAvatar
                    name={podiumThird.displayName}
                    photoUrl={podiumThird.photoUrl}
                    size={42}
                    ringColor={podiumThird.tier.primaryColor}
                    ringWidth={1.8}
                  />
                  <Text style={styles.podiumName} numberOfLines={1}>
                    {podiumThird.displayName.split(' ')[0]}
                  </Text>
                  <OdometerNumber
                    value={podiumThird.orbitScore}
                    style={[styles.podiumScore, { color: podiumThird.tier.primaryColor }]}
                  />
                  <Text style={styles.podiumMeta} numberOfLines={1}>
                    {podiumThird.nodeCount}N · {podiumThird.avgWarmth}%
                  </Text>
                </View>
              </GlassBlockCard>
            </View>
          ) : (
            <View style={styles.podiumSide} />
          )}
        </View>
      ) : null}

      {/* Personal Tier Evolution & Progress Card */}
      {myRow ? (
        <GlassBlockCard rimColor={myRow.tier.borderColor}>
          <View style={{ gap: spacing.md }}>
            <View style={styles.myTopRow}>
              <CelestialEvolutionBadge
                tier={myRow.tier}
                size={52}
                shockwaveKey={shockwaveKey}
              />
              <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                <Text style={typography.telemetryLabel} numberOfLines={1}>
                  TIER 0{myRow.tier.tierNumber} · {myRow.tier.name.toUpperCase()}
                </Text>
                <View style={styles.inlineRow}>
                  <Text style={typography.h3} numberOfLines={1}>
                    Rank #{String(myRow.rank).padStart(2, '0')}
                  </Text>
                  {rankDeltas[myRow.uid] ? (
                    <View style={styles.deltaPill}>
                      <Text style={styles.deltaText}>▲ +{rankDeltas[myRow.uid]}</Text>
                    </View>
                  ) : null}
                </View>
                <Text style={typography.telemetryMeta} numberOfLines={1}>
                  {scope === 'event'
                    ? activeEvent?.name ?? 'Active Event Orbit'
                    : 'All-Time Constellation Standing'}
                </Text>
              </View>
            </View>

            {/* Rolling Odometer Trio: Nodes · Avg Warmth % · Orbit Score */}
            <View style={styles.statsTrio}>
              <View style={styles.statBox}>
                <View style={styles.statLabelRow}>
                  <Users size={11} color={active.primaryAccent} />
                  <Text style={typography.telemetryLabel}>NODES</Text>
                </View>
                <OdometerNumber value={myRow.nodeCount} style={styles.statVal} />
              </View>
              <View style={styles.statBox}>
                <View style={styles.statLabelRow}>
                  <Flame size={11} color={colors.nodeSelected} />
                  <Text style={typography.telemetryLabel}>WARMTH</Text>
                </View>
                <OdometerNumber
                  value={myRow.avgWarmth}
                  suffix="%"
                  style={[styles.statVal, { color: colors.nodeSelected }]}
                />
              </View>
              <View style={styles.statBox}>
                <View style={styles.statLabelRow}>
                  <Sparkles size={11} color={myRow.tier.primaryColor} />
                  <Text style={typography.telemetryLabel}>ORBIT</Text>
                </View>
                <OdometerNumber
                  value={myRow.orbitScore}
                  style={[styles.statVal, { color: myRow.tier.primaryColor }]}
                />
              </View>
            </View>

            {/* Sleek Tier Evolution Progress Bar */}
            <View style={{ gap: 6 }}>
              <View style={styles.progressHeader}>
                <Text style={typography.telemetryMeta} numberOfLines={1}>
                  {evolution.next
                    ? `${evolution.percentToNext}% to ${evolution.next.name} • +${evolution.nodesNeeded} ${evolution.nodesNeeded === 1 ? 'Node' : 'Nodes'} needed`
                    : 'MAX CELESTIAL TIER • SUPERNOVA ACHIEVED'}
                </Text>
              </View>
              <View style={styles.progressTrack}>
                <Svg width="100%" height={8}>
                  <Defs>
                    <LinearGradient id="evoProgressGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                      <Stop offset="0%" stopColor={myRow.tier.primaryColor} stopOpacity="1" />
                      <Stop
                        offset="100%"
                        stopColor={evolution.next?.primaryColor ?? colors.nodeSelected}
                        stopOpacity="1"
                      />
                    </LinearGradient>
                  </Defs>
                  <Rect
                    x={0}
                    y={0}
                    width={`${Math.max(4, evolution.percentToNext)}%`}
                    height={8}
                    rx={4}
                    fill="url(#evoProgressGrad)"
                  />
                </Svg>
              </View>
            </View>

            {/* Presentation / Live Demo Boost Trigger */}
            <View style={styles.boostRow}>
              <TelemetryButton
                label="SIMULATE NODE + WARMTH BOOST"
                onPress={handleSimulateBoost}
                variant="cyan"
                size="sm"
                style={{ flex: 1 }}
                icon={<Zap size={12} color={active.primaryAccent} />}
              />
              {simBonusNodes > 0 ? (
                <TelemetryButton
                  label="RESET"
                  onPress={() => {
                    setSimBonusNodes(0);
                    setSimBonusWarmth(0);
                    setRankDeltas({});
                  }}
                  variant="ghost"
                  size="sm"
                />
              ) : null}
            </View>
          </View>
        </GlassBlockCard>
      ) : null}

      {/* Full Ranked Standings List */}
      <View style={{ gap: spacing.sm }}>
        <View style={styles.listHeader}>
          <TrendingUp size={13} color={active.primaryAccent} />
          <Text style={typography.telemetryLabel}>
            {scope === 'event' ? 'LIVE EVENT ORBIT STANDINGS' : 'ALL-TIME CONSTELLATION RANKINGS'}
          </Text>
        </View>

        {rows.map((row) => (
          <AnimatedLeaderboardRow
            key={`${scope}_${row.uid}`}
            row={row}
            rankDelta={rankDeltas[row.uid] ?? 0}
            highlightTrigger={highlightTrigger}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  scopeBar: {
    flexDirection: 'row',
    backgroundColor: 'rgba(19, 27, 46, 0.72)',
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.borderPearlescent,
    padding: 4,
    gap: 4,
  },
  scopeBtn: {
    flex: 1,
    paddingVertical: 9,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.sm,
  },
  podiumRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.xs,
    paddingTop: spacing.xs,
  },
  podiumSide: {
    flex: 1,
    minWidth: 0,
  },
  podiumCenter: {
    flex: 1.15,
    minWidth: 0,
    position: 'relative',
  },
  podiumBreathHalo: {
    position: 'absolute',
    top: -3,
    left: -3,
    right: -3,
    bottom: -3,
    borderRadius: radii.card + 3,
    borderWidth: 1.5,
  },
  podiumInner: {
    paddingVertical: spacing.sm,
    paddingHorizontal: 6,
    alignItems: 'center',
    gap: 4,
  },
  crownRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  podiumRank: {
    fontFamily: fonts.mono,
    fontSize: 11,
    letterSpacing: 0.8,
    fontVariant: ['tabular-nums'],
  },
  podiumName: {
    fontFamily: fonts.heading,
    fontSize: 13,
    color: colors.textPrimary,
    marginTop: 2,
  },
  podiumScore: {
    fontFamily: fonts.mono,
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
  podiumScoreHero: {
    fontFamily: fonts.mono,
    fontSize: 15,
    fontVariant: ['tabular-nums'],
  },
  podiumMeta: {
    fontFamily: fonts.mono,
    fontSize: 9,
    color: colors.textSecondary,
    fontVariant: ['tabular-nums'],
  },
  myTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  badgeWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  shockwaveRing: {
    position: 'absolute',
    borderWidth: 2,
  },
  chromaticHalo: {
    position: 'absolute',
    borderWidth: 1.5,
  },
  badgeNumOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeNumText: {
    fontFamily: fonts.mono,
    fontSize: 10,
    fontWeight: '700',
  },
  statsTrio: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  statBox: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.borderPearlescent,
    backgroundColor: 'rgba(11, 16, 27, 0.55)',
    alignItems: 'center',
    gap: 3,
  },
  statLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  statVal: {
    fontFamily: fonts.mono,
    fontSize: 15,
    color: colors.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  progressTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(11, 16, 27, 0.72)',
    borderWidth: 1,
    borderColor: colors.borderPearlescent,
    overflow: 'hidden',
  },
  boostRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  listHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 2,
  },
  rowOuter: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: 11,
    borderRadius: radii.card,
    borderWidth: 1.2,
    gap: spacing.sm,
  },
  rankCol: {
    width: 34,
    alignItems: 'center',
    gap: 2,
  },
  rankNum: {
    fontFamily: fonts.mono,
    fontSize: 14,
    color: colors.textSecondary,
    fontVariant: ['tabular-nums'],
  },
  deltaPill: {
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
    backgroundColor: 'rgba(110, 231, 183, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(110, 231, 183, 0.48)',
  },
  deltaText: {
    fontFamily: fonts.mono,
    fontSize: 9,
    color: colors.nodeSelected,
    fontVariant: ['tabular-nums'],
  },
  inlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  rowMetrics: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  scoreCol: {
    alignItems: 'flex-end',
  },
  scoreVal: {
    fontFamily: fonts.mono,
    fontSize: 15,
    fontVariant: ['tabular-nums'],
  },
  ptsLabel: {
    fontFamily: fonts.mono,
    fontSize: 9,
    color: colors.textSecondary,
    letterSpacing: 0.6,
  },
  odometerBase: {
    fontVariant: ['tabular-nums'],
  },
});
