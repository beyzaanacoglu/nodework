import React, { useEffect, useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router } from 'expo-router';
import {
  Calendar,
  Crown,
  MapPin,
  MessageSquare,
  Sparkles,
  User,
  Users,
  X,
} from 'lucide-react-native';
import { colors, fonts, radii, spacing, typography } from '../../theme/theme';
import { OrbitalAvatar, TelemetryBadge, TelemetryButton } from '../ui';
import { FocusNode, NodeworkEvent } from '../../types/models';
import { useNetworkStore } from '../../store/useNetworkStore';
import { useEventArenaStore } from '../../store/useEventArenaStore';
import { useAuthStore } from '../../store/useAuthStore';
import { isSupabaseConfigured, supabase } from '../../services/supabase';

interface EventIntelModalProps {
  visible: boolean;
  event: NodeworkEvent | null;
  isActive: boolean;
  busy?: boolean;
  onClose: () => void;
  onCheckIn: (event: NodeworkEvent) => void;
}

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function formatEventDateTime(ms: number): string {
  try {
    return new Date(ms).toLocaleString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
  } catch {
    return '';
  }
}

function formatMatchedHeadline(nodes: FocusNode[]): string {
  if (nodes.length === 1) {
    return `${nodes[0].peer.displayName} is also at this event`;
  }
  if (nodes.length === 2) {
    return `${nodes[0].peer.displayName} and ${nodes[1].peer.displayName} are also at this event`;
  }
  return `${nodes[0].peer.displayName}, ${nodes[1].peer.displayName} and +${nodes.length - 2} more are also at this event`;
}

export function EventIntelModal({
  visible,
  event,
  isActive,
  busy = false,
  onClose,
  onCheckIn,
}: EventIntelModalProps) {
  const allNodes = useNetworkStore((s) => s.allNodes);
  const activeEvent = useEventArenaStore((s) => s.activeEvent);
  const activeCheckIns = useEventArenaStore((s) => s.checkIns);
  const isDemoMode = useAuthStore((s) => s.isDemoMode);

  const [remoteCheckedInUids, setRemoteCheckedInUids] = useState<string[] | null>(null);
  const [remoteBreakdown, setRemoteBreakdown] = useState<{
    total: number;
    cLevel: number;
    peers: number;
  } | null>(null);

  useEffect(() => {
    if (!visible || !event) {
      setRemoteCheckedInUids(null);
      setRemoteBreakdown(null);
      return;
    }

    if (isDemoMode || !isSupabaseConfigured() || !supabase) {
      setRemoteCheckedInUids(null);
      setRemoteBreakdown(null);
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        let targetEventId = event.id;
        // If this is a Luma event not yet mapped to a Supabase UUID, look up by code
        if (event.source === 'luma' || event.source === 'luma_ics') {
          const { data: evRow } = await supabase
            .from('events')
            .select('id')
            .eq('code', event.code.toUpperCase())
            .maybeSingle();
          if (!evRow?.id) return;
          targetEventId = evRow.id;
        }

        const { data: rows } = await supabase
          .from('event_checkins')
          .select('uid, seniority')
          .eq('event_id', targetEventId);

        if (cancelled || !Array.isArray(rows) || rows.length === 0) return;

        const uids = rows.map((r: { uid: string }) => r.uid);
        const cLevel = rows.filter((r: { seniority: string }) => r.seniority === 'c_level').length;
        const total = rows.length;
        setRemoteCheckedInUids(uids);
        setRemoteBreakdown({
          total,
          cLevel,
          peers: Math.max(0, total - cLevel),
        });
      } catch {
        // Fallback to event metadata cleanly
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [visible, event, isDemoMode]);

  const { totalCheckedIn, cLevelCount, peersCount, cLevelPct, peersPct } = useMemo(() => {
    if (!event) {
      return { totalCheckedIn: 0, cLevelCount: 0, peersCount: 0, cLevelPct: 0, peersPct: 0 };
    }

    if (remoteBreakdown && remoteBreakdown.total > 0) {
      const total = remoteBreakdown.total;
      const cLevel = remoteBreakdown.cLevel;
      const peers = remoteBreakdown.peers;
      const cPct = Math.round((cLevel / total) * 100);
      return {
        totalCheckedIn: total,
        cLevelCount: cLevel,
        peersCount: peers,
        cLevelPct: cPct,
        peersPct: Math.max(0, 100 - cPct),
      };
    }

    const total = Math.max(
      event.attendeeCount,
      event.roleBreakdown.c_level +
        event.roleBreakdown.leadership +
        event.roleBreakdown.senior +
        event.roleBreakdown.peer
    );
    const cLevel = event.roleBreakdown.c_level;
    const peers = Math.max(0, total - cLevel);
    const cPct = total > 0 ? Math.round((cLevel / total) * 100) : 0;
    const pPct = total > 0 ? Math.max(0, 100 - cPct) : 0;

    return {
      totalCheckedIn: total,
      cLevelCount: cLevel,
      peersCount: peers,
      cLevelPct: cPct,
      peersPct: pPct,
    };
  }, [event, remoteBreakdown]);

  const matchedNodes = useMemo<FocusNode[]>(() => {
    if (!event || allNodes.length === 0) return [];

    // 1. Live Supabase check-ins match
    if (remoteCheckedInUids && remoteCheckedInUids.length > 0) {
      const uidSet = new Set(remoteCheckedInUids);
      return allNodes.filter((n) => uidSet.has(n.peer.uid));
    }

    // 2. Active event check-ins match
    const isSameAsActive =
      activeEvent?.id === event.id ||
      (activeEvent?.code && activeEvent.code.toUpperCase() === event.code.toUpperCase());
    if (isSameAsActive && activeCheckIns.length > 0) {
      const activeUidSet = new Set(activeCheckIns.map((c) => c.uid));
      const direct = allNodes.filter((n) => activeUidSet.has(n.peer.uid));
      if (direct.length > 0) return direct;
    }

    // 3. Demo Mode realistic deterministic match so presentation attendees are always testable
    if (isDemoMode) {
      const seed = hashString(event.id || event.code);
      const count = Math.min(allNodes.length, (seed % 2) + 1); // 1 or 2 nodes
      const picked: FocusNode[] = [];
      for (let i = 0; i < count; i++) {
        const idx = (seed + i * 3) % allNodes.length;
        const candidate = allNodes[idx];
        if (candidate && !picked.some((p) => p.connectionId === candidate.connectionId)) {
          picked.push(candidate);
        }
      }
      return picked;
    }

    return [];
  }, [event, allNodes, remoteCheckedInUids, activeEvent, activeCheckIns, isDemoMode]);

  if (!event) return null;

  const isLuma = event.source === 'luma' || event.source === 'luma_ics';

  const handleOpenNode = (connectionId: string) => {
    onClose();
    router.push(`/contact/${connectionId}` as never);
  };

  const handleOpenChat = (connectionId: string) => {
    onClose();
    router.push(`/chat/${connectionId}` as never);
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdropWrap}>
        {/* Separate sibling backdrop so touch/wheel scrolling inside the card is never blocked */}
        <Pressable style={styles.backdropDismiss} onPress={onClose} />

        <View style={styles.sheet}>
          {/* Fixed Header */}
          <View style={styles.header}>
            <View style={{ flex: 1, minWidth: 0, gap: 6 }}>
              <View style={styles.badgeRow}>
                <TelemetryBadge label="EVENT INTEL" tone="cyan" />
                {isLuma ? <TelemetryBadge label="LUMA" tone="neutral" /> : null}
                <TelemetryBadge label={`${totalCheckedIn} CHECKED IN`} tone="neutral" />
              </View>
              <Text
                style={styles.title}
                numberOfLines={2}
                adjustsFontSizeToFit
                minimumFontScale={0.82}
              >
                {event.name}
              </Text>
              <View style={styles.metaStack}>
                <View style={styles.metaRow}>
                  <MapPin size={12} color={colors.accentCyan} />
                  <Text style={styles.metaText} numberOfLines={1}>
                    {event.venueName}
                  </Text>
                </View>
                <View style={styles.metaRow}>
                  <Calendar size={12} color="#D8B4FE" />
                  <Text style={styles.metaText} numberOfLines={1}>
                    {formatEventDateTime(event.startsAt)}
                  </Text>
                </View>
              </View>
            </View>
            <Pressable
              onPress={onClose}
              hitSlop={10}
              accessibilityLabel="Close Event Intel"
              style={styles.closeBtn}
            >
              <X size={16} color={colors.textSecondary} />
            </Pressable>
          </View>

          {/* Bounded Scrollable Body */}
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator
            nestedScrollEnabled
          >
            {/* 1. Your Nodes at This Event Highlight Callout */}
            {matchedNodes.length > 0 ? (
              <View style={styles.nodesCallout}>
                <View style={styles.calloutHeader}>
                  <Sparkles size={14} color="#D8B4FE" />
                  <Text style={styles.calloutTitle}>
                    {formatMatchedHeadline(matchedNodes)}
                  </Text>
                </View>

                <View style={{ gap: spacing.xs + 2 }}>
                  {matchedNodes.map((node) => (
                    <View key={node.connectionId} style={styles.matchedNodeRow}>
                      <OrbitalAvatar
                        name={node.peer.displayName}
                        photoUrl={node.peer.photoUrl}
                        size={38}
                        ringColor="#D8B4FE"
                        ringWidth={1.6}
                      />
                      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                        <Text style={styles.nodeName} numberOfLines={1}>
                          {node.peer.displayName}
                        </Text>
                        <Text style={styles.nodeRole} numberOfLines={1}>
                          {[node.peer.title, node.peer.company].filter(Boolean).join(' · ') ||
                            `${node.warmthScore}% warmth`}
                        </Text>
                      </View>
                      <View style={styles.nodeActions}>
                        <Pressable
                          onPress={() => handleOpenNode(node.connectionId)}
                          style={styles.miniActionBtn}
                          accessibilityLabel={`View ${node.peer.displayName}`}
                        >
                          <User size={12} color={colors.accentCyan} />
                          <Text style={styles.miniActionText}>NODE</Text>
                        </Pressable>
                        <Pressable
                          onPress={() => handleOpenChat(node.connectionId)}
                          style={[styles.miniActionBtn, styles.miniActionLilac]}
                          accessibilityLabel={`Message ${node.peer.displayName}`}
                        >
                          <MessageSquare size={12} color="#D8B4FE" />
                          <Text style={[styles.miniActionText, { color: '#D8B4FE' }]}>
                            CHAT
                          </Text>
                        </Pressable>
                      </View>
                    </View>
                  ))}
                </View>
              </View>
            ) : (
              <View style={styles.emptyNodesBox}>
                <Sparkles size={13} color={colors.textSecondary} />
                <Text style={styles.emptyNodesText}>
                  None of your existing nodes have checked in yet.
                </Text>
              </View>
            )}

            {/* 2. Checked-In Breakdown Cards (2-Column Telemetry Grid) */}
            <View style={{ gap: spacing.xs + 2 }}>
              <Text style={typography.telemetryLabel}>CHECKED-IN BREAKDOWN</Text>

              <View style={styles.breakdownGrid}>
                {/* C-LEVEL CHECKED IN */}
                <View style={[styles.breakdownCard, styles.cLevelCard]}>
                  <View style={styles.breakdownCardTop}>
                    <Crown size={14} color="#FACC15" />
                    <View style={styles.pctBadgeGold}>
                      <Text style={styles.pctTextGold}>{cLevelPct}%</Text>
                    </View>
                  </View>
                  <Text
                    style={[styles.breakdownCount, { color: '#FACC15' }]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.75}
                  >
                    {cLevelCount} C-LEVEL
                  </Text>
                  <Text style={styles.breakdownSub}>
                    Founders, CEOs, CTOs, VPs & Partners
                  </Text>
                </View>

                {/* PEERS CHECKED IN */}
                <View style={[styles.breakdownCard, styles.peersCard]}>
                  <View style={styles.breakdownCardTop}>
                    <Users size={14} color={colors.accentCyan} />
                    <View style={styles.pctBadgeCyan}>
                      <Text style={styles.pctTextCyan}>{peersPct}%</Text>
                    </View>
                  </View>
                  <Text
                    style={[styles.breakdownCount, { color: colors.accentCyan }]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.75}
                  >
                    {peersCount} PEERS
                  </Text>
                  <Text style={styles.breakdownSub}>
                    Builders, PMs, Engineers & Analysts
                  </Text>
                </View>
              </View>

              {/* Proportional Visual Distribution Bar */}
              <View style={styles.distTrack}>
                <View style={[styles.distFillGold, { width: `${Math.max(4, cLevelPct)}%` }]} />
                <View style={[styles.distFillCyan, { width: `${Math.max(4, peersPct)}%` }]} />
              </View>
            </View>

            {/* 3. Secondary Role Distribution */}
            <View style={styles.subRolesRow}>
              <View style={styles.subRolePill}>
                <Text style={styles.subRoleVal}>{event.roleBreakdown.leadership}</Text>
                <Text style={styles.subRoleLabel}>LEADERS</Text>
              </View>
              <View style={styles.subRolePill}>
                <Text style={styles.subRoleVal}>{event.roleBreakdown.senior}</Text>
                <Text style={styles.subRoleLabel}>SENIOR</Text>
              </View>
              <View style={styles.subRolePill}>
                <Text style={styles.subRoleVal}>{event.roleBreakdown.peer}</Text>
                <Text style={styles.subRoleLabel}>BUILDERS</Text>
              </View>
            </View>

            {/* 4. Check-In Action */}
            <TelemetryButton
              label={isActive ? 'ALREADY CHECKED IN' : 'CHECK IN TO THIS EVENT'}
              onPress={() => {
                onClose();
                onCheckIn(event);
              }}
              disabled={isActive || busy}
              variant={isActive ? 'carbon' : 'cyan'}
            />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdropWrap: {
    flex: 1,
    backgroundColor: 'rgba(6, 10, 18, 0.78)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.md,
  },
  backdropDismiss: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  sheet: {
    width: '100%',
    maxWidth: 460,
    maxHeight: '82%',
    backgroundColor: 'rgba(19, 27, 46, 0.96)',
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: 'rgba(192, 132, 252, 0.42)',
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm + 4,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderPearlescent,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  title: {
    fontFamily: fonts.heading,
    fontSize: 18,
    lineHeight: 23,
    color: colors.textPrimary,
    letterSpacing: -0.3,
  },
  metaStack: {
    gap: 3,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  metaText: {
    fontFamily: fonts.mono,
    fontSize: 11,
    color: colors.textSecondary,
    flex: 1,
  },
  closeBtn: {
    width: 30,
    height: 30,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.borderPearlescent,
    backgroundColor: 'rgba(11, 16, 27, 0.7)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: {
    flexGrow: 0,
  },
  scrollContent: {
    padding: spacing.md,
    paddingBottom: 24,
    gap: spacing.md,
  },
  nodesCallout: {
    backgroundColor: 'rgba(168, 85, 247, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(192, 132, 252, 0.52)',
    borderRadius: radii.md,
    padding: spacing.sm + 4,
    gap: spacing.sm,
  },
  calloutHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  calloutTitle: {
    fontFamily: fonts.heading,
    fontSize: 13.5,
    color: '#EDE9FE',
    flex: 1,
    flexShrink: 1,
  },
  matchedNodeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: 'rgba(11, 16, 27, 0.55)',
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: 'rgba(226, 238, 242, 0.12)',
    padding: 8,
  },
  nodeName: {
    fontFamily: fonts.heading,
    fontSize: 13,
    color: colors.textPrimary,
  },
  nodeRole: {
    fontFamily: fonts.mono,
    fontSize: 10.5,
    color: colors.textSecondary,
  },
  nodeActions: {
    flexDirection: 'row',
    gap: 5,
  },
  miniActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: radii.xs + 2,
    borderWidth: 1,
    borderColor: 'rgba(165, 216, 230, 0.35)',
    backgroundColor: 'rgba(165, 216, 230, 0.1)',
  },
  miniActionLilac: {
    borderColor: 'rgba(192, 132, 252, 0.45)',
    backgroundColor: 'rgba(168, 85, 247, 0.14)',
  },
  miniActionText: {
    fontFamily: fonts.mono,
    fontSize: 9.5,
    color: colors.accentCyan,
    letterSpacing: 0.4,
  },
  emptyNodesBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: spacing.sm + 2,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.borderPearlescent,
    backgroundColor: 'rgba(11, 16, 27, 0.45)',
  },
  emptyNodesText: {
    fontFamily: fonts.mono,
    fontSize: 11,
    color: colors.textSecondary,
    flex: 1,
  },
  breakdownGrid: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  breakdownCard: {
    flex: 1,
    minWidth: 0,
    borderRadius: radii.md,
    borderWidth: 1,
    padding: spacing.sm + 4,
    gap: 6,
  },
  cLevelCard: {
    backgroundColor: 'rgba(250, 204, 21, 0.07)',
    borderColor: 'rgba(250, 204, 21, 0.32)',
  },
  peersCard: {
    backgroundColor: 'rgba(165, 216, 230, 0.07)',
    borderColor: 'rgba(165, 216, 230, 0.28)',
  },
  breakdownCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pctBadgeGold: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radii.xs,
    backgroundColor: 'rgba(250, 204, 21, 0.16)',
  },
  pctTextGold: {
    fontFamily: fonts.mono,
    fontSize: 10,
    color: '#FACC15',
    fontVariant: ['tabular-nums'],
  },
  pctBadgeCyan: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radii.xs,
    backgroundColor: 'rgba(165, 216, 230, 0.16)',
  },
  pctTextCyan: {
    fontFamily: fonts.mono,
    fontSize: 10,
    color: colors.accentCyan,
    fontVariant: ['tabular-nums'],
  },
  breakdownCount: {
    fontFamily: fonts.heading,
    fontSize: 17,
    letterSpacing: -0.3,
    fontVariant: ['tabular-nums'],
  },
  breakdownSub: {
    fontFamily: fonts.mono,
    fontSize: 10,
    lineHeight: 14,
    color: colors.textSecondary,
  },
  distTrack: {
    flexDirection: 'row',
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
    backgroundColor: 'rgba(11, 16, 27, 0.72)',
    gap: 2,
  },
  distFillGold: {
    height: '100%',
    backgroundColor: '#FACC15',
    borderRadius: 3,
  },
  distFillCyan: {
    height: '100%',
    backgroundColor: colors.accentCyan,
    borderRadius: 3,
  },
  subRolesRow: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  subRolePill: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.borderPearlescent,
    backgroundColor: 'rgba(11, 16, 27, 0.5)',
    gap: 2,
  },
  subRoleVal: {
    fontFamily: fonts.mono,
    fontSize: 14,
    color: colors.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  subRoleLabel: {
    fontFamily: fonts.mono,
    fontSize: 9.5,
    color: colors.textSecondary,
    letterSpacing: 0.4,
  },
});
