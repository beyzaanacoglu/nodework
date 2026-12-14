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
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import { Crown, Zap } from 'lucide-react-native';
import { colors, fonts, radii, spacing, typography } from '../../theme/theme';
import { GlassBlockCard, OrbitalAvatar, TelemetryBadge, TelemetryButton } from '../ui';
import { CelestialStarVisual } from '../CelestialStarVisual';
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

const LILAC_BORDER = 'rgba(192, 132, 252, 0.58)';
const LILAC_BRIGHT = '#D8B4FE';

function getRankColor(rank: number): string {
  if (rank === 1) return '#D8B4FE';
  if (rank === 2) return 'rgba(192, 132, 252, 0.85)';
  if (rank === 3) return 'rgba(192, 132, 252, 0.58)';
  return 'rgba(168, 85, 247, 0.36)';
}

// ============================================================================
// Rolling Odometer Telemetry Counter
// ============================================================================

interface OdometerNumberProps {
  value: number;
  suffix?: string;
  durationMs?: number;
  style?: StyleProp<TextStyle>;
}

function OdometerNumber({ value, suffix = '', durationMs = 540, style }: OdometerNumberProps) {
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
// Celestial Badge with Level-Up Shockwave Animation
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
  const prevKeyRef = useRef(shockwaveKey);

  useEffect(() => {
    if (shockwaveKey === prevKeyRef.current) return;
    prevKeyRef.current = shockwaveKey;

    badgeScale.setValue(0.75);
    shockScale.setValue(1);
    shockOpacity.setValue(0.85);

    Animated.parallel([
      Animated.sequence([
        Animated.timing(badgeScale, {
          toValue: 1.14,
          duration: 200,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(badgeScale, {
          toValue: 1.0,
          duration: 200,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),
      Animated.timing(shockScale, {
        toValue: 2.25,
        duration: 720,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(shockOpacity, {
        toValue: 0,
        duration: 720,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
    ]).start();
  }, [shockwaveKey, badgeScale, shockScale, shockOpacity]);

  const half = size / 2;

  return (
    <View style={[styles.badgeWrap, { width: size, height: size }]}>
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
      <Animated.View style={{ transform: [{ scale: badgeScale }] }}>
        <CelestialStarVisual tier={tier.tierNumber} size={size} />
      </Animated.View>
    </View>
  );
}

// ============================================================================
// Ranked Row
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
      slideY.setValue(12);
      Animated.timing(slideY, {
        toValue: 0,
        duration: 220,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    }
  }, [row.rank, rankDelta, slideY]);

  useEffect(() => {
    if (!row.isMe || highlightTrigger === 0) return;
    glowAnim.setValue(1);
    Animated.timing(glowAnim, {
      toValue: 0,
      duration: 700,
      easing: Easing.out(Easing.quad),
      useNativeDriver: false,
    }).start();
  }, [row.isMe, highlightTrigger, glowAnim]);

  const highlightBorder = glowAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [row.isMe ? LILAC_BORDER : colors.borderPearlescent, LILAC_BRIGHT],
  });

  const rankColor = getRankColor(row.rank);

  return (
    <Animated.View style={{ transform: [{ translateY: slideY }] }}>
      <Animated.View
        style={[
          styles.rowOuter,
          row.isMe && styles.myRowGlow,
          {
            borderColor: row.isMe ? highlightBorder : colors.borderPearlescent,
            backgroundColor: row.isMe ? 'rgba(30, 26, 48, 0.84)' : 'rgba(24, 33, 48, 0.56)',
          },
        ]}
      >
        <View style={styles.rankCol}>
          <Text
            style={[
              styles.rankNum,
              { color: rankColor },
              row.rank === 1 && styles.rankNumTop,
            ]}
          >
            {row.rank}
          </Text>
          {rankDelta > 0 ? (
            <View style={styles.deltaPill}>
              <Text style={styles.deltaText}>▲ +{rankDelta}</Text>
            </View>
          ) : null}
        </View>

        <CelestialEvolutionBadge tier={row.tier} size={32} />

        <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
          <View style={styles.inlineRow}>
            <Text style={[typography.planetTitle, { flexShrink: 1 }]} numberOfLines={1}>
              {row.displayName}
            </Text>
            {row.isMe ? <TelemetryBadge label="You" tone="cyan" /> : null}
          </View>
          <Text style={styles.rowMetaText} numberOfLines={1}>
            {row.nodeCount} contacts · {row.avgWarmth}% warmth
          </Text>
        </View>

        <View style={styles.scoreCol}>
          <OdometerNumber
            value={row.orbitScore}
            style={[styles.scoreVal, { color: row.tier.primaryColor }]}
          />
          <Text style={[styles.ptsLabel, { color: row.tier.primaryColor, opacity: 0.72 }]}>
            pts
          </Text>
        </View>
      </Animated.View>
    </Animated.View>
  );
}

// ============================================================================
// Main Leaderboard View
// ============================================================================

export function TelemetryLeaderboardView() {
  const profile = useAuthStore((s) => s.profile);
  const isDemoMode = useAuthStore((s) => s.isDemoMode);
  const allNodes = useNetworkStore((s) => s.allNodes);
  const eventLeaderboard = useEventArenaStore((s) => s.leaderboard);
  const active = useActiveTheme();

  const [scope, setScope] = useState<LeaderboardScope>('event');
  const [simBonusNodes, setSimBonusNodes] = useState(0);
  const [simBonusWarmth, setSimBonusWarmth] = useState(0);
  const [shockwaveKey, setShockwaveKey] = useState(0);
  const [highlightTrigger, setHighlightTrigger] = useState(0);
  const [rankDeltas, setRankDeltas] = useState<Record<string, number>>({});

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
      {/* Clean Segmented Toggle: EVENT | ALL-TIME */}
      <View style={styles.scopeBar}>
        {(
          [
            { key: 'event', label: 'EVENT' },
            { key: 'global', label: 'ALL-TIME' },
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
                  backgroundColor: 'rgba(192, 132, 252, 0.16)',
                  borderWidth: 1,
                  borderColor: LILAC_BORDER,
                },
              ]}
            >
              <Text
                numberOfLines={1}
                style={[
                  typography.telemetryLabel,
                  isActive && { color: LILAC_BRIGHT },
                ]}
              >
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Top 3 Podium */}
      {podiumFirst ? (
        <View style={styles.podiumRow}>
          {podiumSecond ? (
            <View style={styles.podiumSide}>
              <GlassBlockCard rimColor="rgba(192, 132, 252, 0.38)" padded={false}>
                <View style={styles.podiumInner}>
                  <Text style={[styles.podiumRank, { color: getRankColor(2) }]}>2</Text>
                  <View style={styles.podiumAvatarWrap}>
                    <OrbitalAvatar
                      name={podiumSecond.displayName}
                      photoUrl={podiumSecond.photoUrl}
                      size={42}
                      ringColor={podiumSecond.tier.primaryColor}
                      ringWidth={1.8}
                    />
                    <View style={styles.podiumTierPin}>
                      <CelestialStarVisual tier={podiumSecond.tier.tierNumber} size={22} />
                    </View>
                  </View>
                  <Text style={styles.podiumName} numberOfLines={1}>
                    {podiumSecond.displayName.split(' ')[0]}
                  </Text>
                  <OdometerNumber
                    value={podiumSecond.orbitScore}
                    style={[styles.podiumScore, { color: podiumSecond.tier.primaryColor }]}
                  />
                </View>
              </GlassBlockCard>
            </View>
          ) : (
            <View style={styles.podiumSide} />
          )}

          <View style={styles.podiumCenter}>
            <GlassBlockCard rimColor={LILAC_BORDER} padded={false} style={styles.lilacCardGlow}>
              <View style={[styles.podiumInner, { paddingVertical: spacing.md }]}>
                <View style={styles.crownRow}>
                  <Crown size={12} color={LILAC_BRIGHT} />
                  <Text style={[styles.podiumRank, { color: getRankColor(1) }]}>1</Text>
                </View>
                <View style={styles.podiumAvatarWrap}>
                  <OrbitalAvatar
                    name={podiumFirst.displayName}
                    photoUrl={podiumFirst.photoUrl}
                    size={52}
                    ringColor={podiumFirst.tier.primaryColor}
                    ringWidth={2.2}
                  />
                  <View style={styles.podiumTierPinHero}>
                    <CelestialStarVisual tier={podiumFirst.tier.tierNumber} size={26} />
                  </View>
                </View>
                <Text style={styles.podiumName} numberOfLines={1}>
                  {podiumFirst.displayName.split(' ')[0]}
                </Text>
                <OdometerNumber
                  value={podiumFirst.orbitScore}
                  style={[styles.podiumScoreHero, { color: podiumFirst.tier.primaryColor }]}
                />
              </View>
            </GlassBlockCard>
          </View>

          {podiumThird ? (
            <View style={styles.podiumSide}>
              <GlassBlockCard rimColor="rgba(192, 132, 252, 0.28)" padded={false}>
                <View style={styles.podiumInner}>
                  <Text style={[styles.podiumRank, { color: getRankColor(3) }]}>3</Text>
                  <View style={styles.podiumAvatarWrap}>
                    <OrbitalAvatar
                      name={podiumThird.displayName}
                      photoUrl={podiumThird.photoUrl}
                      size={42}
                      ringColor={podiumThird.tier.primaryColor}
                      ringWidth={1.8}
                    />
                    <View style={styles.podiumTierPin}>
                      <CelestialStarVisual tier={podiumThird.tier.tierNumber} size={22} />
                    </View>
                  </View>
                  <Text style={styles.podiumName} numberOfLines={1}>
                    {podiumThird.displayName.split(' ')[0]}
                  </Text>
                  <OdometerNumber
                    value={podiumThird.orbitScore}
                    style={[styles.podiumScore, { color: podiumThird.tier.primaryColor }]}
                  />
                </View>
              </GlassBlockCard>
            </View>
          ) : (
            <View style={styles.podiumSide} />
          )}
        </View>
      ) : null}

      {/* Personal Rank & Progress Card */}
      {myRow ? (
        <GlassBlockCard rimColor={LILAC_BORDER} style={styles.lilacCardGlow}>
          <View style={{ gap: spacing.md }}>
            <View style={styles.myTopRow}>
              <CelestialEvolutionBadge
                tier={myRow.tier}
                size={48}
                shockwaveKey={shockwaveKey}
              />
              <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                <View style={styles.inlineRow}>
                  <Text style={typography.h3} numberOfLines={1}>
                    Rank #{myRow.rank}
                  </Text>
                  {rankDeltas[myRow.uid] ? (
                    <View style={styles.deltaPill}>
                      <Text style={styles.deltaText}>▲ +{rankDeltas[myRow.uid]}</Text>
                    </View>
                  ) : null}
                </View>
                <Text
                  style={[typography.telemetryMeta, { color: myRow.tier.primaryColor }]}
                  numberOfLines={1}
                >
                  {myRow.tier.name}
                </Text>
              </View>
              <View style={styles.scoreCol}>
                <OdometerNumber
                  value={myRow.orbitScore}
                  style={[styles.myHeroScore, { color: myRow.tier.primaryColor }]}
                />
                <Text style={styles.ptsLabel}>pts</Text>
              </View>
            </View>

            {/* Compact 2-Column Stat Strip */}
            <View style={styles.statsTrio}>
              <View style={styles.statBox}>
                <OdometerNumber value={myRow.nodeCount} style={styles.statVal} />
                <Text style={styles.statCaption}>Contacts</Text>
              </View>
              <View style={styles.statBox}>
                <OdometerNumber
                  value={myRow.avgWarmth}
                  suffix="%"
                  style={[styles.statVal, { color: colors.nodeSelected }]}
                />
                <Text style={styles.statCaption}>Avg Warmth</Text>
              </View>
            </View>

            {/* Tier Progress Bar */}
            <View style={{ gap: 6 }}>
              <View style={styles.progressHeader}>
                <Text style={styles.progressText} numberOfLines={1}>
                  {evolution.next
                    ? `${evolution.percentToNext}% to ${evolution.next.name} · +${evolution.nodesNeeded} ${evolution.nodesNeeded === 1 ? 'contact' : 'contacts'}`
                    : `${myRow.tier.name} · Top Tier`}
                </Text>
              </View>
              <View style={styles.progressTrack}>
                <Svg width="100%" height={7}>
                  <Defs>
                    <LinearGradient id="evoProgressGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                      <Stop offset="0%" stopColor={LILAC_BRIGHT} stopOpacity="1" />
                      <Stop
                        offset="100%"
                        stopColor={evolution.next?.primaryColor ?? myRow.tier.primaryColor}
                        stopOpacity="1"
                      />
                    </LinearGradient>
                  </Defs>
                  <Rect
                    x={0}
                    y={0}
                    width={`${Math.max(4, evolution.percentToNext)}%`}
                    height={7}
                    rx={3.5}
                    fill="url(#evoProgressGrad)"
                  />
                </Svg>
              </View>
            </View>

            {/* Demo-Only Boost Trigger */}
            {isDemoMode ? (
              <View style={styles.boostRow}>
                <TelemetryButton
                  label="SIMULATE BOOST"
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
            ) : null}
          </View>
        </GlassBlockCard>
      ) : null}

      {/* Standings List */}
      <View style={{ gap: spacing.sm }}>
        <Text style={[typography.telemetryLabel, { paddingHorizontal: 2 }]}>STANDINGS</Text>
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
  },
  podiumInner: {
    paddingVertical: spacing.sm + 2,
    paddingHorizontal: 6,
    alignItems: 'center',
    gap: 5,
  },
  podiumAvatarWrap: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  podiumTierPin: {
    position: 'absolute',
    bottom: -5,
    right: -7,
    backgroundColor: 'rgba(11, 16, 27, 0.92)',
    borderRadius: 12,
    padding: 1,
  },
  podiumTierPinHero: {
    position: 'absolute',
    bottom: -6,
    right: -8,
    backgroundColor: 'rgba(11, 16, 27, 0.94)',
    borderRadius: 14,
    padding: 1,
  },
  crownRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  podiumRank: {
    fontFamily: fonts.mono,
    fontSize: 12,
    fontWeight: '700',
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
  myTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  myHeroScore: {
    fontFamily: fonts.mono,
    fontSize: 19,
    fontVariant: ['tabular-nums'],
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
  statsTrio: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  statBox: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.borderPearlescent,
    backgroundColor: 'rgba(11, 16, 27, 0.52)',
    alignItems: 'center',
    gap: 2,
  },
  statVal: {
    fontFamily: fonts.mono,
    fontSize: 16,
    color: colors.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  statCaption: {
    fontSize: 11,
    color: colors.textSecondary,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  progressText: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  progressTrack: {
    height: 7,
    borderRadius: 3.5,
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
  rowOuter: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    borderRadius: radii.card,
    borderWidth: 1.25,
    gap: spacing.sm,
  },
  myRowGlow: {
    shadowColor: '#A855F7',
    shadowOpacity: 0.28,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 0 },
    elevation: 4,
  },
  lilacCardGlow: {
    shadowColor: '#A855F7',
    shadowOpacity: 0.24,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  rankCol: {
    width: 28,
    alignItems: 'center',
    gap: 2,
  },
  rankNum: {
    fontFamily: fonts.mono,
    fontSize: 15,
    color: colors.textSecondary,
    fontVariant: ['tabular-nums'],
  },
  rankNumTop: {
    fontWeight: '700',
    textShadowColor: 'rgba(192, 132, 252, 0.55)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 8,
  },
  rowMetaText: {
    fontSize: 12,
    color: colors.textSecondary,
    flexShrink: 1,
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
    fontSize: 10,
    color: colors.textSecondary,
  },
  odometerBase: {
    fontVariant: ['tabular-nums'],
  },
});
