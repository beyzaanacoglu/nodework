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
import * as Haptics from 'expo-haptics';
import {
  Calendar,
  Crown,
  Handshake,
  MapPin,
  MessageSquare,
  Radar,
  Sparkles,
  User,
  Users,
  X,
} from 'lucide-react-native';
import { colors, fonts, radii, spacing, typography } from '../../theme/theme';
import { OrbitalAvatar, TelemetryBadge, TelemetryButton } from '../ui';
import { CelestialStarVisual } from '../CelestialStarVisual';
import { FocusNode, NodeworkEvent, SeniorityLevel } from '../../types/models';
import { useNetworkStore } from '../../store/useNetworkStore';
import { useEventArenaStore } from '../../store/useEventArenaStore';
import { useAuthStore } from '../../store/useAuthStore';
import { isSupabaseConfigured, supabase } from '../../services/supabase';
import { classifySeniority } from '../../services/eventArenaService';

export type EventIntelFilter = 'all' | SeniorityLevel;

interface EventIntelModalProps {
  visible: boolean;
  event: NodeworkEvent | null;
  initialFilter?: EventIntelFilter;
  isActive: boolean;
  busy?: boolean;
  onClose: () => void;
  onCheckIn: (event: NodeworkEvent) => void;
}

interface RosterAttendee {
  uid: string;
  displayName: string;
  photoUrl?: string;
  title: string;
  company: string;
  seniority: SeniorityLevel;
  starTier: 1 | 2 | 3 | 4 | 5;
  connectionId?: string; // Present if already in user's constellation
}

const ROLE_META: Record<
  SeniorityLevel,
  { label: string; subtitle: string; color: string }
> = {
  c_level: {
    label: 'C-LEVEL',
    subtitle: 'Founders, CEOs, CTOs, VPs & Partners',
    color: '#FACC15',
  },
  leadership: {
    label: 'LEADERS',
    subtitle: 'Directors, Engineering Managers, Leads & Academics',
    color: '#D8B4FE',
  },
  senior: {
    label: 'SENIOR',
    subtitle: 'Staff Engineers, Senior PMs, Architects & Specialists',
    color: colors.accentCyan,
  },
  peer: {
    label: 'PEERS',
    subtitle: 'Builders, Product Designers, Engineers, Analysts & Students',
    color: '#94A3B8',
  },
};

const SAMPLE_ROSTER_BY_ROLE: Record<
  SeniorityLevel,
  Array<{ name: string; title: string; company: string; tier: 1 | 2 | 3 | 4 | 5 }>
> = {
  c_level: [
    { name: 'Selin Arslan', title: 'CEO & Co-Founder', company: 'Aether Robotics', tier: 5 },
    { name: 'Mert Yıldız', title: 'CTO', company: 'OrbitPay', tier: 4 },
    { name: 'Kerem Demir', title: 'Managing Partner', company: 'Bosphorus Ventures', tier: 4 },
    { name: 'Defne Kaya', title: 'Founder', company: 'Verda Climate Tech', tier: 3 },
  ],
  leadership: [
    { name: 'Emre Çelik', title: 'Engineering Manager', company: 'Trendyol Tech', tier: 4 },
    { name: 'Derya Aydın', title: 'VP of Product', company: 'NovaCloud', tier: 4 },
    { name: 'Caner Yılmaz', title: 'Head of AI', company: 'Kinetik Labs', tier: 3 },
    { name: 'Sude Korkmaz', title: 'Design Lead', company: 'Studio Prism', tier: 3 },
  ],
  senior: [
    { name: 'Zeynep Kurt', title: 'Staff Mobile Engineer', company: 'Insider', tier: 4 },
    { name: 'Burak Özkan', title: 'Senior Product Manager', company: 'Getir', tier: 3 },
    { name: 'İrem Şen', title: 'ML Solutions Architect', company: 'DeepScale', tier: 3 },
    { name: 'Ozan Aktaş', title: 'Principal Backend Dev', company: 'ParamTech', tier: 2 },
  ],
  peer: [
    { name: 'Deniz Aksoy', title: 'Software Engineer', company: 'ITU Technopark', tier: 2 },
    { name: 'Elif Şahin', title: 'Product Designer', company: 'Freelance Studio', tier: 3 },
    { name: 'Kaan Öztürk', title: 'AI Researcher', company: 'Boğaziçi AI Lab', tier: 2 },
    { name: 'Ece Yavuz', title: 'Frontend Developer', company: 'CraftWorks', tier: 1 },
  ],
};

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

function seniorityToStarTier(seniority: SeniorityLevel): 1 | 2 | 3 | 4 | 5 {
  if (seniority === 'c_level') return 4;
  if (seniority === 'leadership') return 3;
  if (seniority === 'senior') return 3;
  return 2;
}

export function EventIntelModal({
  visible,
  event,
  initialFilter = 'all',
  isActive,
  busy = false,
  onClose,
  onCheckIn,
}: EventIntelModalProps) {
  const allNodes = useNetworkStore((s) => s.allNodes);
  const activeEvent = useEventArenaStore((s) => s.activeEvent);
  const activeCheckIns = useEventArenaStore((s) => s.checkIns);
  const isDemoMode = useAuthStore((s) => s.isDemoMode);

  const [activeFilter, setActiveFilter] = useState<EventIntelFilter>(initialFilter);
  const [handshakeSentIds, setHandshakeSentIds] = useState<Record<string, boolean>>({});
  const [remoteAttendees, setRemoteAttendees] = useState<RosterAttendee[] | null>(null);

  useEffect(() => {
    if (visible) {
      setActiveFilter(initialFilter);
      setHandshakeSentIds({});
    }
  }, [visible, initialFilter]);

  useEffect(() => {
    if (!visible || !event) {
      setRemoteAttendees(null);
      return;
    }

    if (isDemoMode || !isSupabaseConfigured() || !supabase) {
      setRemoteAttendees(null);
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        let targetEventId = event.id;
        const isUuid =
          /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(event.id);
        if (!isUuid) {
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
          .select('uid, display_name, photo_url, title, company, seniority')
          .eq('event_id', targetEventId);

        if (cancelled || !Array.isArray(rows) || rows.length === 0) return;

        const mapped: RosterAttendee[] = rows.map((r: any) => {
          const seniority = (r.seniority as SeniorityLevel) || classifySeniority(r.title);
          const existingNode = allNodes.find((n) => n.peer.uid === r.uid);
          return {
            uid: r.uid,
            displayName: r.display_name || 'Attendee',
            photoUrl: r.photo_url || undefined,
            title: r.title || 'Attendee',
            company: r.company || '',
            seniority,
            starTier: seniorityToStarTier(seniority),
            connectionId: existingNode?.connectionId,
          };
        });
        setRemoteAttendees(mapped);
      } catch {
        // Fallback to event metadata cleanly
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [visible, event, isDemoMode, allNodes]);

  const roleCounts = useMemo(() => {
    if (!event) {
      return { total: 0, c_level: 0, leadership: 0, senior: 0, peer: 0 };
    }
    if (remoteAttendees && remoteAttendees.length > 0) {
      const c_level = remoteAttendees.filter((a) => a.seniority === 'c_level').length;
      const leadership = remoteAttendees.filter((a) => a.seniority === 'leadership').length;
      const senior = remoteAttendees.filter((a) => a.seniority === 'senior').length;
      const peer = remoteAttendees.filter((a) => a.seniority === 'peer').length;
      return { total: remoteAttendees.length, c_level, leadership, senior, peer };
    }
    const { c_level, leadership, senior, peer } = event.roleBreakdown;
    const sum = c_level + leadership + senior + peer;
    const total = Math.max(event.attendeeCount, sum);
    const adjustedPeer = total > sum ? peer + (total - sum) : peer;
    return { total, c_level, leadership, senior, peer: adjustedPeer };
  }, [event, remoteAttendees]);

  const cLevelPct =
    roleCounts.total > 0 ? Math.round((roleCounts.c_level / roleCounts.total) * 100) : 0;
  const peersCombinedCount = Math.max(0, roleCounts.total - roleCounts.c_level);
  const peersPct = roleCounts.total > 0 ? Math.max(0, 100 - cLevelPct) : 0;

  const matchedNodes = useMemo<FocusNode[]>(() => {
    if (!event || allNodes.length === 0) return [];

    if (remoteAttendees && remoteAttendees.length > 0) {
      const uidSet = new Set(remoteAttendees.map((a) => a.uid));
      return allNodes.filter((n) => uidSet.has(n.peer.uid));
    }

    const isSameAsActive =
      activeEvent?.id === event.id ||
      (activeEvent?.code && activeEvent.code.toUpperCase() === event.code.toUpperCase());
    if (isSameAsActive && activeCheckIns.length > 0) {
      const activeUidSet = new Set(activeCheckIns.map((c) => c.uid));
      const direct = allNodes.filter((n) => activeUidSet.has(n.peer.uid));
      if (direct.length > 0) return direct;
    }

    if (isDemoMode) {
      const seed = hashString(event.id || event.code);
      const count = Math.min(allNodes.length, (seed % 2) + 1);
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
  }, [event, allNodes, remoteAttendees, activeEvent, activeCheckIns, isDemoMode]);

  const filteredMatchedNodes = useMemo(() => {
    if (activeFilter === 'all') return matchedNodes;
    return matchedNodes.filter(
      (n) => classifySeniority(n.peer.title) === activeFilter
    );
  }, [matchedNodes, activeFilter]);

  const filteredRoster = useMemo<RosterAttendee[]>(() => {
    if (!event || activeFilter === 'all') return [];

    // 1. Live Supabase attendees for this tier
    if (remoteAttendees && remoteAttendees.length > 0) {
      return remoteAttendees.filter((a) => a.seniority === activeFilter);
    }

    // 2. Active event check-ins for this tier
    const isSameAsActive =
      activeEvent?.id === event.id ||
      (activeEvent?.code && activeEvent.code.toUpperCase() === event.code.toUpperCase());
    const fromCheckIns: RosterAttendee[] = isSameAsActive
      ? activeCheckIns
          .filter((c) => c.seniority === activeFilter)
          .map((c) => {
            const existing = allNodes.find((n) => n.peer.uid === c.uid);
            return {
              uid: c.uid,
              displayName: c.displayName,
              photoUrl: c.photoUrl,
              title: c.title || ROLE_META[activeFilter].label,
              company: c.company || '',
              seniority: c.seniority,
              starTier: seniorityToStarTier(c.seniority),
              connectionId: existing?.connectionId,
            };
          })
      : [];

    if (fromCheckIns.length > 0) return fromCheckIns;

    // 3. Representative attendee roster matched to event role count (capped for clean scrolling)
    const tierCount = roleCounts[activeFilter];
    if (tierCount <= 0) return [];
    const samples = SAMPLE_ROSTER_BY_ROLE[activeFilter];
    const displayCount = Math.min(tierCount, samples.length);
    return samples.slice(0, displayCount).map((s, idx) => {
      const matched = allNodes.find(
        (n) => n.peer.displayName.toLowerCase() === s.name.toLowerCase()
      );
      return {
        uid: matched?.peer.uid ?? `${event.id}_${activeFilter}_${idx}`,
        displayName: s.name,
        photoUrl: matched?.peer.photoUrl,
        title: s.title,
        company: s.company,
        seniority: activeFilter,
        starTier: s.tier,
        connectionId: matched?.connectionId,
      };
    });
  }, [event, activeFilter, remoteAttendees, activeEvent, activeCheckIns, allNodes, roleCounts]);

  if (!event) return null;

  const handleOpenNode = (connectionId: string) => {
    onClose();
    router.push(`/contact/${connectionId}` as never);
  };

  const handleOpenChat = (connectionId: string) => {
    onClose();
    router.push(`/chat/${connectionId}` as never);
  };

  const handleSelectFilter = (next: EventIntelFilter) => {
    Haptics.selectionAsync().catch(() => {});
    setActiveFilter(next);
  };

  const handleQuickHandshake = (attendee: RosterAttendee) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    setHandshakeSentIds((prev) => ({ ...prev, [attendee.uid]: true }));
  };

  const radiusLabel =
    event.geofenceRadiusMeters >= 10000
      ? 'OPEN / REMOTE'
      : `${event.geofenceRadiusMeters}M GEOFENCE`;

  const filterPills: Array<{ key: EventIntelFilter; label: string }> = [
    { key: 'all', label: `ALL (${roleCounts.total})` },
    { key: 'c_level', label: `C-LEVEL (${roleCounts.c_level})` },
    { key: 'leadership', label: `LEADERS (${roleCounts.leadership})` },
    { key: 'senior', label: `SENIOR (${roleCounts.senior})` },
    { key: 'peer', label: `PEERS (${roleCounts.peer})` },
  ];

  const selectedTierCount = activeFilter === 'all' ? roleCounts.total : roleCounts[activeFilter];
  const selectedTierShare =
    roleCounts.total > 0 ? ((selectedTierCount / roleCounts.total) * 100).toFixed(1) : '0.0';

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
                <TelemetryBadge label={`${roleCounts.total} CHECKED IN`} tone="neutral" />
                <TelemetryBadge
                  label={radiusLabel}
                  tone="neutral"
                  icon={<Radar size={10} color={colors.textSecondary} />}
                />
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

          {/* Horizontal Role Filter Bar */}
          <View style={styles.filterBarWrap}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filterBar}
            >
              {filterPills.map((pill) => {
                const isSelected = activeFilter === pill.key;
                return (
                  <Pressable
                    key={pill.key}
                    onPress={() => handleSelectFilter(pill.key)}
                    style={[styles.filterPill, isSelected && styles.filterPillActive]}
                  >
                    <Text
                      style={[
                        styles.filterPillText,
                        isSelected && styles.filterPillTextActive,
                      ]}
                    >
                      {pill.label}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>

          {/* Bounded Scrollable Body */}
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator
            nestedScrollEnabled
          >
            {/* Existing Connections Highlight Callout */}
            {filteredMatchedNodes.length > 0 ? (
              <View style={styles.nodesCallout}>
                <View style={styles.calloutHeader}>
                  <Sparkles size={14} color="#D8B4FE" />
                  <Text style={styles.calloutTitle}>
                    {formatMatchedHeadline(filteredMatchedNodes)}
                  </Text>
                </View>

                <View style={{ gap: spacing.xs + 2 }}>
                  {filteredMatchedNodes.map((node) => (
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
            ) : activeFilter === 'all' ? (
              <View style={styles.emptyNodesBox}>
                <Sparkles size={13} color={colors.textSecondary} />
                <Text style={styles.emptyNodesText}>
                  None of your existing nodes have checked in yet.
                </Text>
              </View>
            ) : null}

            {/* VIEW A: Full Overview ('all') */}
            {activeFilter === 'all' ? (
              <>
                <View style={{ gap: spacing.xs + 2 }}>
                  <Text style={typography.telemetryLabel}>CHECKED-IN BREAKDOWN</Text>

                  <View style={styles.breakdownGrid}>
                    <Pressable
                      onPress={() => handleSelectFilter('c_level')}
                      style={[styles.breakdownCard, styles.cLevelCard]}
                    >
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
                        {roleCounts.c_level} C-LEVEL
                      </Text>
                      <Text style={styles.breakdownSub}>
                        Founders, CEOs, CTOs, VPs &amp; Partners
                      </Text>
                    </Pressable>

                    <Pressable
                      onPress={() => handleSelectFilter('peer')}
                      style={[styles.breakdownCard, styles.peersCard]}
                    >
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
                        {peersCombinedCount} PEERS
                      </Text>
                      <Text style={styles.breakdownSub}>
                        Builders, PMs, Engineers &amp; Analysts
                      </Text>
                    </Pressable>
                  </View>

                  <View style={styles.distTrack}>
                    <View style={[styles.distFillGold, { width: `${Math.max(4, cLevelPct)}%` }]} />
                    <View style={[styles.distFillCyan, { width: `${Math.max(4, peersPct)}%` }]} />
                  </View>
                </View>

                <View style={styles.subRolesRow}>
                  <Pressable
                    onPress={() => handleSelectFilter('leadership')}
                    style={styles.subRolePill}
                  >
                    <Text style={styles.subRoleVal}>{roleCounts.leadership}</Text>
                    <Text style={styles.subRoleLabel}>LEADERS</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => handleSelectFilter('senior')}
                    style={styles.subRolePill}
                  >
                    <Text style={styles.subRoleVal}>{roleCounts.senior}</Text>
                    <Text style={styles.subRoleLabel}>SENIOR</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => handleSelectFilter('peer')}
                    style={styles.subRolePill}
                  >
                    <Text style={styles.subRoleVal}>{roleCounts.peer}</Text>
                    <Text style={styles.subRoleLabel}>PEERS</Text>
                  </Pressable>
                </View>
              </>
            ) : (
              /* VIEW B: Filtered Role Tier Drill-Down */
              <View style={{ gap: spacing.sm + 2 }}>
                <View style={styles.tierSummaryCard}>
                  <View style={styles.tierSummaryHeader}>
                    <Text
                      style={[
                        styles.tierSummaryTitle,
                        { color: ROLE_META[activeFilter].color },
                      ]}
                    >
                      {selectedTierCount} {ROLE_META[activeFilter].label}
                    </Text>
                    <TelemetryBadge label={`${selectedTierShare}% OF ROOM`} tone="cyan" />
                  </View>
                  <Text style={styles.tierSummarySub}>
                    {selectedTierShare}% of checked-in attendees — {ROLE_META[activeFilter].subtitle}
                  </Text>
                </View>

                <Text style={typography.telemetryLabel}>
                  CHECKED-IN {ROLE_META[activeFilter].label}
                </Text>

                {filteredRoster.length === 0 ? (
                  <View style={styles.emptyNodesBox}>
                    <Users size={13} color={colors.textSecondary} />
                    <Text style={styles.emptyNodesText}>
                      No attendees checked into this tier yet.
                    </Text>
                  </View>
                ) : (
                  <View style={{ gap: spacing.xs + 2 }}>
                    {filteredRoster.map((person) => {
                      const sent = Boolean(handshakeSentIds[person.uid]);
                      return (
                        <View key={person.uid} style={styles.rosterRow}>
                          <OrbitalAvatar
                            name={person.displayName}
                            photoUrl={person.photoUrl}
                            size={38}
                            ringColor={ROLE_META[activeFilter].color}
                            ringWidth={1.6}
                          />
                          <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                            <View style={styles.rosterNameRow}>
                              <Text style={styles.nodeName} numberOfLines={1}>
                                {person.displayName}
                              </Text>
                              <CelestialStarVisual tier={person.starTier} size={18} />
                            </View>
                            <Text style={styles.nodeRole} numberOfLines={1}>
                              {[person.title, person.company].filter(Boolean).join(' · ')}
                            </Text>
                          </View>
                          {person.connectionId ? (
                            <Pressable
                              onPress={() => handleOpenNode(person.connectionId!)}
                              style={styles.miniActionBtn}
                            >
                              <User size={12} color={colors.accentCyan} />
                              <Text style={styles.miniActionText}>VIEW NODE</Text>
                            </Pressable>
                          ) : (
                            <Pressable
                              onPress={() => handleQuickHandshake(person)}
                              disabled={sent}
                              style={[
                                styles.miniActionBtn,
                                styles.miniActionLilac,
                                sent && styles.miniActionSent,
                              ]}
                            >
                              <Handshake size={12} color={sent ? colors.nodeSelected : '#D8B4FE'} />
                              <Text
                                style={[
                                  styles.miniActionText,
                                  { color: sent ? colors.nodeSelected : '#D8B4FE' },
                                ]}
                              >
                                {sent ? 'PINGED ✓' : 'HANDSHAKE'}
                              </Text>
                            </Pressable>
                          )}
                        </View>
                      );
                    })}
                  </View>
                )}
              </View>
            )}

            {/* Bottom Check-In CTA */}
            <TelemetryButton
              label={isActive ? 'CHECKED IN ✓' : 'CHECK IN TO THIS EVENT'}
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
    paddingBottom: spacing.sm + 2,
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
    fontSize: 17,
    lineHeight: 22,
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
  filterBarWrap: {
    borderBottomWidth: 1,
    borderBottomColor: colors.borderPearlescent,
    backgroundColor: 'rgba(11, 16, 27, 0.48)',
  },
  filterBar: {
    flexDirection: 'row',
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 4,
  },
  filterPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radii.orbitalCircle,
    borderWidth: 1,
    borderColor: colors.borderPearlescent,
    backgroundColor: 'rgba(19, 27, 46, 0.72)',
  },
  filterPillActive: {
    borderColor: 'rgba(192, 132, 252, 0.65)',
    backgroundColor: 'rgba(168, 85, 247, 0.22)',
  },
  filterPillText: {
    fontFamily: fonts.mono,
    fontSize: 10,
    color: colors.textSecondary,
    letterSpacing: 0.4,
    fontVariant: ['tabular-nums'],
  },
  filterPillTextActive: {
    color: '#EDE9FE',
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
  rosterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: 'rgba(11, 16, 27, 0.55)',
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.borderPearlescent,
    padding: 9,
  },
  rosterNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  nodeName: {
    fontFamily: fonts.heading,
    fontSize: 13,
    color: colors.textPrimary,
    flexShrink: 1,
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
  miniActionSent: {
    borderColor: 'rgba(110, 231, 183, 0.48)',
    backgroundColor: 'rgba(110, 231, 183, 0.12)',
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
  tierSummaryCard: {
    backgroundColor: 'rgba(11, 16, 27, 0.6)',
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: 'rgba(192, 132, 252, 0.35)',
    padding: spacing.sm + 4,
    gap: 6,
  },
  tierSummaryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  tierSummaryTitle: {
    fontFamily: fonts.heading,
    fontSize: 16,
    letterSpacing: -0.2,
    fontVariant: ['tabular-nums'],
  },
  tierSummarySub: {
    fontSize: 12,
    lineHeight: 17,
    color: colors.textSecondary,
  },
});
