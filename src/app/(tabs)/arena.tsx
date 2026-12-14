import React, { useEffect, useState } from 'react';
import {
  Alert,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Calendar,
  CalendarPlus,
  CheckCircle2,
  ExternalLink,
  Eye,
  MapPin,
  Plus,
  Radio,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react-native';
import {
  colors,
  fonts,
  radii,
  spacing,
  telemetryRankColors,
  typography,
} from '../../theme/theme';
import {
  CosmosBackdrop,
  GlassBlockCard,
  LilacGlassToast,
  OrbitalAvatar,
  TelemetryBadge,
  TelemetryButton,
  TelemetryCard,
  TelemetryInput,
  TelemetryModal,
} from '../../components/ui';
import { useEventArena } from '../../hooks/useEventArena';
import { useResponsiveLayout } from '../../hooks/useResponsiveLayout';
import { useAuthStore } from '../../store/useAuthStore';
import { useEventArenaStore } from '../../store/useEventArenaStore';
import { getTierMeta } from '../../services/eventArenaService';
import {
  generateLumaCompatibleICS,
  LUMA_DISCOVER_CITIES,
} from '../../services/lumaCalendarService';
import { ScoreBreakdownSheet } from '../../components/stellar';
import { TelemetryLeaderboardView } from '../../components/leaderboard/TelemetryLeaderboardView';
import { EventIntelModal } from '../../components/arena/EventIntelModal';
import { NodeworkEvent } from '../../types/models';

type ArenaTab = 'leaderboard' | 'verify' | 'discover';

export default function EventArenaScreen() {
  const isDemoMode = useAuthStore((s) => s.isDemoMode);
  const profile = useAuthStore((s) => s.profile);
  const layout = useResponsiveLayout();
  const {
    activeEvent,
    leaderboard,
    checkIns,
    verifiedCards,
    nearbyEvents,
    myLeaderboardEntry,
    busy,
    loadingNearby,
    selectedLumaCity,
    nearbyCityLabel,
    lumaLiveSynced,
    hasGpsFix,
    refreshNearbyEvents,
    selectLumaCity,
    syncLumaCalendar,
    createAndCheckIn,
    checkInDiscovered,
    joinByCode,
    checkOut,
    confirmPresence,
  } = useEventArena();

  const [tab, setTab] = useState<ArenaTab>('leaderboard');
  const [joinModalOpen, setJoinModalOpen] = useState(false);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [lumaSyncModalOpen, setLumaSyncModalOpen] = useState(false);
  const [inspectedEvent, setInspectedEvent] = useState<NodeworkEvent | null>(null);
  const [breakdownOpen, setBreakdownOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [eventCodeInput, setEventCodeInput] = useState('');
  const [newEventName, setNewEventName] = useState('');
  const [newEventVenue, setNewEventVenue] = useState('');
  const [lumaInput, setLumaInput] = useState('');
  const [syncingLuma, setSyncingLuma] = useState(false);
  const [confirmedLocalIds, setConfirmedLocalIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    refreshNearbyEvents().catch(() => {});
  }, [refreshNearbyEvents]);

  const handleJoinByCode = async () => {
    if (!eventCodeInput.trim()) return;
    if (isDemoMode) {
      const normalized = eventCodeInput.trim().toUpperCase();
      const matched = nearbyEvents.find((item) => item.event.code.toUpperCase() === normalized)?.event;
      if (matched) {
        useEventArenaStore.getState().enterDemoEvent(matched);
        setTab('leaderboard');
      } else if (nearbyEvents[0]?.event) {
        useEventArenaStore.getState().enterDemoEvent({
          ...nearbyEvents[0].event,
          code: normalized,
        });
        setTab('leaderboard');
      }
      setEventCodeInput('');
      setJoinModalOpen(false);
      Alert.alert('Demo Mode', `Checked in to ${normalized}.`);
      return;
    }
    try {
      await joinByCode(eventCodeInput);
      setEventCodeInput('');
      setJoinModalOpen(false);
    } catch (err) {
      Alert.alert('Join Failed', err instanceof Error ? err.message : 'Invalid event code.');
    }
  };

  const handleCreateEvent = async () => {
    if (!newEventName.trim()) return;
    if (isDemoMode) {
      const now = Date.now();
      const trimmedName = newEventName.trim();
      const codePrefix = trimmedName
        .replace(/[^a-zA-Z0-9]/g, '')
        .toUpperCase()
        .slice(0, 6);
      const code = `${codePrefix || 'NODE'}${Math.floor(10 + Math.random() * 90)}`;
      const createdEvent = {
        id: `demo_event_${now}`,
        code,
        name: trimmedName,
        description: 'Live demo event arena created from your device.',
        venueName: newEventVenue.trim() || 'Current GPS Venue',
        city: 'Istanbul',
        geofenceRadiusMeters: 500,
        startsAt: now,
        endsAt: now + 8 * 3_600_000,
        createdBy: profile?.uid ?? 'demo_user_01',
        attendeeCount: 1,
        roleBreakdown: { c_level: 0, leadership: 0, senior: 0, peer: 1 },
        createdAt: now,
      };

      const state = useEventArenaStore.getState();
      useEventArenaStore.setState({
        nearbyEvents: [
          { event: createdEvent, distanceMeters: 0, isWithinGeofence: true },
          ...state.nearbyEvents,
        ],
      });
      state.enterDemoEvent(createdEvent, {
        leaderboard: [
          {
            uid: profile?.uid ?? 'demo_user_01',
            displayName: profile?.displayName ?? 'Beyza Kaya',
            photoUrl: profile?.photoUrl,
            score: 0,
            tier: 'red_dwarf',
            connectionsCount: 0,
            cLevelCount: 0,
            updatedAt: now,
          },
        ],
        checkIns: [
          {
            uid: profile?.uid ?? 'demo_user_01',
            displayName: profile?.displayName ?? 'Beyza Kaya',
            photoUrl: profile?.photoUrl,
            title: profile?.title,
            company: profile?.company,
            seniority: 'peer',
            checkedInAt: now,
            gpsVerified: true,
            peerConfirmationsCount: 0,
            networkedCount: 0,
            isCrowdVerified: false,
          },
        ],
        verifiedCards: [],
      });

      setNewEventName('');
      setNewEventVenue('');
      setCreateModalOpen(false);
      setTab('leaderboard');
      return;
    }
    try {
      await createAndCheckIn({
        name: newEventName,
        venueName: newEventVenue || undefined,
      });
      setNewEventName('');
      setNewEventVenue('');
      setCreateModalOpen(false);
    } catch (err) {
      Alert.alert('Create Failed', err instanceof Error ? err.message : 'Could not create event.');
    }
  };

  const handleConfirmPresence = async (targetUid: string, targetName: string) => {
    if (confirmedLocalIds[targetUid]) return;
    if (isDemoMode) {
      setConfirmedLocalIds((prev) => ({ ...prev, [targetUid]: true }));
      const state = useEventArenaStore.getState();
      useEventArenaStore.setState({
        checkIns: state.checkIns.map((c) =>
          c.uid === targetUid
            ? { ...c, peerConfirmationsCount: c.peerConfirmationsCount + 1, isCrowdVerified: true }
            : c
        ),
        leaderboard: state.leaderboard
          .map((e) =>
            e.uid === profile?.uid
              ? { ...e, score: e.score + 5, tier: getTierMeta(e.score + 5).tier }
              : e
          )
          .sort((a, b) => b.score - a.score),
      });
      Alert.alert('Presence Verified', `Confirmed ${targetName} is here (+5 PTS).`);
      return;
    }
    try {
      const res = await confirmPresence(targetUid);
      if (res?.confirmed) {
        setConfirmedLocalIds((prev) => ({ ...prev, [targetUid]: true }));
        Alert.alert('Presence Verified', `Confirmed ${targetName} (+5 PTS).`);
      }
    } catch (err) {
      Alert.alert('Verification Error', err instanceof Error ? err.message : 'Failed.');
    }
  };

  const handleLeaveEvent = async () => {
    const eventTitle = activeEvent?.name ?? 'this event';
    await checkOut();
    setToastMessage(`You are no longer an attendee of ${eventTitle}.`);
  };

  const handleCheckInNearby = async (event: NodeworkEvent) => {
    try {
      await checkInDiscovered(event);
      setTab('leaderboard');
      setToastMessage(`Checked in to ${event.name}.`);
    } catch (err) {
      Alert.alert(
        'Check-In Failed',
        err instanceof Error ? err.message : 'Could not check in to this event.'
      );
    }
  };

  const handleSyncLuma = async () => {
    if (!lumaInput.trim()) return;
    setSyncingLuma(true);
    try {
      const res = await syncLumaCalendar(lumaInput);
      setLumaInput('');
      setLumaSyncModalOpen(false);
      setToastMessage(
        `Synced ${res.events.length} ${res.events.length === 1 ? 'event' : 'events'} from ${res.sourceLabel}.`
      );
    } catch (err) {
      Alert.alert(
        'Luma Sync Failed',
        err instanceof Error ? err.message : 'Could not import Luma calendar.'
      );
    } finally {
      setSyncingLuma(false);
    }
  };

  const handleExportICS = async (event: NodeworkEvent) => {
    const ics = generateLumaCompatibleICS(event);
    const filename = `${event.code.toLowerCase().replace(/[^a-z0-9-_]/g, '') || 'nodework-event'}.ics`;

    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      try {
        const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        setToastMessage(`Calendar invite downloaded (${filename}).`);
        return;
      } catch {
        // Fall through to Share
      }
    }

    try {
      await Share.share({
        title: event.name,
        message: event.lumaUrl
          ? `${event.name}\n${event.venueName}\n${event.lumaUrl}`
          : `${event.name}\n${event.venueName}\n\n${ics}`,
      });
    } catch {
      setToastMessage('Calendar invite ready.');
    }
  };

  const formatEventTime = (ms: number) => {
    try {
      return new Date(ms).toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      });
    } catch {
      return '';
    }
  };

  return (
    <CosmosBackdrop>
      <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
        <ScrollView
          contentContainerStyle={[
            styles.scroll,
            {
              paddingTop: layout.topHeaderPadding,
              paddingHorizontal: layout.horizontalPadding,
              paddingBottom: layout.tabScrollBottomPadding,
              maxWidth: layout.contentMaxWidth,
              width: '100%',
              alignSelf: 'center',
            },
          ]}
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <View style={styles.header}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={typography.telemetryLabel} numberOfLines={1}>
                EVENT ARENA
              </Text>
              <Text
                style={[typography.h1, { fontSize: layout.h1FontSize }]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.75}
              >
                Summit Arena
              </Text>
            </View>
            <View style={styles.headerActions}>
              <TelemetryButton
                label="CODE"
                onPress={() => setJoinModalOpen(true)}
                variant="carbon"
                size="sm"
              />
              <TelemetryButton
                label="NEW"
                onPress={() => setCreateModalOpen(true)}
                variant="cyan"
                size="sm"
                icon={<Plus size={12} color={colors.accentCyan} />}
              />
            </View>
          </View>

          {/* Active Event HUD Card */}
          {activeEvent ? (
            <GlassBlockCard rimColor="rgba(192, 132, 252, 0.36)">
              <View style={{ gap: spacing.sm + 2 }}>
                <View style={styles.eventTopRow}>
                  <View style={styles.liveRow}>
                    <Radio size={13} color={colors.accentCrimson} />
                    <TelemetryBadge label={activeEvent.code.toUpperCase()} tone="neutral" />
                    <TelemetryBadge
                      label={`${activeEvent.attendeeCount} ATTENDEES`}
                      tone="neutral"
                      icon={<Users size={10} color={colors.textSecondary} />}
                    />
                  </View>
                  <Pressable onPress={handleLeaveEvent} hitSlop={8}>
                    <Text style={[typography.telemetryLabel, { color: colors.textSecondary }]}>
                      LEAVE
                    </Text>
                  </Pressable>
                </View>

                <View style={{ gap: 3 }}>
                  <Text style={[typography.h2, { fontSize: layout.h2FontSize }]}>
                    {activeEvent.name}
                  </Text>
                  <View style={styles.venueRow}>
                    <MapPin size={12} color={colors.accentCyan} />
                    <Text style={typography.telemetryMeta} numberOfLines={1}>
                      {activeEvent.venueName}
                    </Text>
                  </View>
                </View>

                {/* Compact Role Breakdown */}
                <View style={styles.roleGrid}>
                  <View style={[styles.roleBox, { borderColor: colors.crimsonBorder }]}>
                    <Text style={[styles.roleCount, { color: colors.accentCrimson }]}>
                      {activeEvent.roleBreakdown.c_level}
                    </Text>
                    <Text style={typography.telemetryLabel}>C-LEVEL</Text>
                  </View>
                  <View style={styles.roleBox}>
                    <Text style={[styles.roleCount, { color: colors.accentCyan }]}>
                      {activeEvent.roleBreakdown.leadership}
                    </Text>
                    <Text style={typography.telemetryLabel}>LEADERS</Text>
                  </View>
                  <View style={styles.roleBox}>
                    <Text style={styles.roleCount}>{activeEvent.roleBreakdown.senior}</Text>
                    <Text style={typography.telemetryLabel}>SENIOR</Text>
                  </View>
                  <View style={styles.roleBox}>
                    <Text style={styles.roleCount}>{activeEvent.roleBreakdown.peer}</Text>
                    <Text style={typography.telemetryLabel}>PEERS</Text>
                  </View>
                </View>
              </View>
            </GlassBlockCard>
          ) : (
            <GlassBlockCard>
              <View style={{ gap: spacing.xs }}>
                <Text style={typography.h3}>Join an Event</Text>
                <Text style={typography.bodyMuted}>
                  Check in to a nearby event or enter an access code to join.
                </Text>
              </View>
            </GlassBlockCard>
          )}

          {/* Sub-Tabs */}
          <View style={styles.tabBar}>
            {(
              [
                { key: 'leaderboard', label: 'LEADERBOARD' },
                { key: 'verify', label: 'ATTENDEES' },
                { key: 'discover', label: 'CHECK-IN' },
              ] as const
            ).map((item) => (
            <Pressable
              key={item.key}
              onPress={() => setTab(item.key)}
              style={[styles.tabBtn, tab === item.key && styles.tabBtnActive]}
            >
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.75}
                style={[
                  typography.telemetryLabel,
                  tab === item.key && { color: colors.accentCyan },
                ]}
              >
                {item.label}
              </Text>
            </Pressable>
          ))}
        </View>

        {/* Tab 1: Telemetry Leaderboard & Animated Tier Badge Evolution */}
        {tab === 'leaderboard' ? <TelemetryLeaderboardView /> : null}

        {/* Tab 2: Crowd Verification Radar ("Bu kişi kesinlikle burada!") */}
        {tab === 'verify' ? (
          <View style={{ gap: spacing.md }}>
            <Text style={typography.telemetryLabel}>CHECKED-IN ATTENDEES // PEER VERIFY</Text>
            {checkIns.map((person) => {
              const isMe = person.uid === profile?.uid;
              const alreadyConfirmed =
                Boolean(confirmedLocalIds[person.uid]) ||
                Boolean(profile && person.confirmedBy?.[profile.uid]);

              return (
                <TelemetryCard
                  key={person.uid}
                  accent={person.seniority === 'c_level' ? 'crimson' : 'titanium'}
                >
                  <View style={{ gap: spacing.sm }}>
                    <View style={styles.inlineRow}>
                      <OrbitalAvatar
                        name={person.displayName}
                        photoUrl={person.photoUrl}
                        size={42}
                        ringColor={
                          person.seniority === 'c_level' ? colors.accentCrimson : colors.accentCyan
                        }
                      />
                      <View style={{ flex: 1 }}>
                        <Text style={typography.planetTitle}>{person.displayName}</Text>
                        <Text style={typography.telemetryMeta}>
                          {[person.title, person.company].filter(Boolean).join(' · ') || 'Attendee'}
                        </Text>
                      </View>
                      {person.isCrowdVerified ? (
                        <TelemetryBadge
                          label="VERIFIED HERE"
                          tone="cyan"
                          icon={<ShieldCheck size={10} color={colors.accentCyan} />}
                        />
                      ) : null}
                    </View>

                    <View style={styles.verifyFooter}>
                      <Text style={typography.telemetryMeta}>
                        {person.peerConfirmationsCount} CONFIRMED · {person.networkedCount} NETWORKED
                      </Text>
                      {!isMe ? (
                        <TelemetryButton
                          label={alreadyConfirmed ? 'CONFIRMED' : 'VERIFY +5'}
                          onPress={() => handleConfirmPresence(person.uid, person.displayName)}
                          disabled={alreadyConfirmed}
                          variant={alreadyConfirmed ? 'carbon' : 'cyan'}
                          size="sm"
                          icon={<CheckCircle2 size={11} color={colors.accentCyan} />}
                        />
                      ) : null}
                    </View>
                  </View>
                </TelemetryCard>
              );
            })}

            {verifiedCards.length > 0 ? (
              <>
                <Text style={typography.telemetryLabel}>OCR CROWD-SPOTTED LEADERS</Text>
                {verifiedCards.map((card) => (
                  <TelemetryCard key={card.cardHash} accent="crimson">
                    <View style={styles.inlineRow}>
                      <View style={{ flex: 1, gap: 2 }}>
                        <Text style={typography.planetTitle}>{card.displayName}</Text>
                        <Text style={typography.telemetryMeta}>
                          {[card.title, card.company].filter(Boolean).join(' · ')}
                        </Text>
                        <Text style={[typography.telemetryMeta, { color: colors.accentCyan }]}>
                          {card.verifiedByCount} SCANNED · {card.addedToNetworkCount} ADDED TO NETWORK
                        </Text>
                      </View>
                      <TelemetryBadge
                        label={card.isCrowdVerified ? 'CONFIRMED HERE' : 'SPOTTED'}
                        tone={card.isCrowdVerified ? 'crimson' : 'neutral'}
                      />
                    </View>
                  </TelemetryCard>
                ))}
              </>
            ) : null}
          </View>
        ) : null}

        {/* Tab 3: Event Check-In (GPS + Luma Calendar Sync) */}
        {tab === 'discover' ? (
          <View style={{ gap: spacing.sm + 2 }}>
            {/* Luma Calendar & GPS Control Strip */}
            <GlassBlockCard rimColor="rgba(192, 132, 252, 0.34)">
              <View style={{ gap: spacing.sm }}>
                <View style={styles.lumaHeaderStack}>
                  <View style={{ gap: 2 }}>
                    <View style={styles.inlineRow}>
                      <Sparkles size={13} color="#D8B4FE" />
                      <Text
                        style={[typography.telemetryLabel, { flexShrink: 1 }]}
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        minimumFontScale={0.78}
                      >
                        {lumaLiveSynced
                          ? `LUMA LIVE · ${nearbyCityLabel.toUpperCase()}`
                          : `LUMA CALENDAR · ${nearbyCityLabel.toUpperCase()}`}
                      </Text>
                    </View>
                    <Text
                      style={[typography.telemetryMeta, { flexShrink: 1 }]}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.78}
                    >
                      {hasGpsFix ? 'GPS active · ' : ''}
                      {nearbyEvents.length} {nearbyEvents.length === 1 ? 'event' : 'events'} ready
                    </Text>
                  </View>
                  <View style={styles.lumaActionRow}>
                    <TelemetryButton
                      label={loadingNearby ? 'SYNCING' : 'REFRESH'}
                      onPress={() => refreshNearbyEvents(80, selectedLumaCity)}
                      variant="carbon"
                      size="sm"
                      disabled={loadingNearby}
                      style={{ flex: 1 }}
                      icon={<RefreshCw size={11} color={colors.textSecondary} />}
                    />
                    <TelemetryButton
                      label="LUMA SYNC"
                      onPress={() => setLumaSyncModalOpen(true)}
                      variant="cyan"
                      size="sm"
                      style={{ flex: 1 }}
                      icon={<CalendarPlus size={11} color={colors.accentCyan} />}
                    />
                  </View>
                </View>

                {/* Luma Discover City Pills */}
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.cityPillsRow}
                >
                  {LUMA_DISCOVER_CITIES.map((city) => {
                    const isSelected = selectedLumaCity === city.slug;
                    return (
                      <Pressable
                        key={city.slug}
                        onPress={() => selectLumaCity(city.slug)}
                        style={[
                          styles.cityPill,
                          isSelected && styles.cityPillActive,
                        ]}
                      >
                        <Text
                          style={[
                            styles.cityPillText,
                            isSelected && styles.cityPillTextActive,
                          ]}
                        >
                          {city.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </View>
            </GlassBlockCard>

            {nearbyEvents.length === 0 && !loadingNearby ? (
              <GlassBlockCard>
                <View style={{ gap: spacing.xs }}>
                  <Text style={typography.h3}>No Nearby Events Found</Text>
                  <Text style={typography.bodyMuted}>
                    Switch city above or sync any Luma Calendar link or .ics feed.
                  </Text>
                </View>
              </GlassBlockCard>
            ) : null}

            {nearbyEvents.map(({ event, distanceMeters, isWithinGeofence }) => {
              const isActive =
                activeEvent?.id === event.id ||
                (activeEvent?.code &&
                  activeEvent.code.toUpperCase() === event.code.toUpperCase());
              const isLuma = event.source === 'luma' || event.source === 'luma_ics';
              const distLabel =
                distanceMeters === undefined
                  ? event.city || 'ONLINE'
                  : distanceMeters < 1000
                    ? `${distanceMeters}M AWAY`
                    : `${(distanceMeters / 1000).toFixed(1)}KM AWAY`;
              const timeLabel = formatEventTime(event.startsAt);

              return (
                <GlassBlockCard
                  key={event.id}
                  rimColor={
                    isActive
                      ? 'rgba(192, 132, 252, 0.58)'
                      : isLuma
                        ? 'rgba(165, 216, 230, 0.28)'
                        : undefined
                  }
                >
                  <View style={{ gap: spacing.sm }}>
                    <View style={styles.eventTopRow}>
                      <View style={styles.badgeWrap}>
                        {isLuma ? (
                          <TelemetryBadge label="LUMA" tone="cyan" />
                        ) : (
                          <TelemetryBadge label="NODEWORK" tone="neutral" />
                        )}
                        <TelemetryBadge
                          label={distLabel}
                          tone={isWithinGeofence ? 'cyan' : 'neutral'}
                        />
                        <TelemetryBadge label={event.code.toUpperCase()} tone="neutral" />
                      </View>
                    </View>

                    <View style={{ gap: 3 }}>
                      <Text style={typography.h3}>{event.name}</Text>
                      <View style={styles.venueRow}>
                        <MapPin size={12} color={colors.accentCyan} />
                        <Text
                          style={[typography.telemetryMeta, { flex: 1 }]}
                          numberOfLines={1}
                        >
                          {event.venueName}
                        </Text>
                      </View>
                      <View style={styles.venueRow}>
                        <Calendar size={12} color="#D8B4FE" />
                        <Text
                          style={[typography.telemetryMeta, { flex: 1 }]}
                          numberOfLines={1}
                        >
                          {[
                            timeLabel,
                            event.lumaCalendarName || event.lumaHosts?.[0],
                            `${event.attendeeCount} attendees`,
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.nearbyActionRow}>
                      <TelemetryButton
                        label={isActive ? 'CHECKED IN' : 'CHECK IN'}
                        onPress={() => handleCheckInNearby(event)}
                        disabled={Boolean(isActive) || busy}
                        variant={isActive ? 'carbon' : 'cyan'}
                        size="sm"
                        style={{ flex: 1, minWidth: 92 }}
                      />
                      <Pressable
                        onPress={() => setInspectedEvent(event)}
                        accessibilityLabel="Inspect Event"
                        accessibilityRole="button"
                        style={styles.inspectIconBtn}
                      >
                        <Eye size={15} color="#D8B4FE" />
                      </Pressable>
                      {event.lumaUrl ? (
                        <TelemetryButton
                          label="LUMA"
                          onPress={() => Linking.openURL(event.lumaUrl!).catch(() => {})}
                          variant="carbon"
                          size="sm"
                          icon={<ExternalLink size={11} color={colors.textSecondary} />}
                        />
                      ) : null}
                      <TelemetryButton
                        label=".ICS"
                        onPress={() => handleExportICS(event)}
                        variant="ghost"
                        size="sm"
                        icon={<CalendarPlus size={11} color={colors.textSecondary} />}
                      />
                    </View>
                  </View>
                </GlassBlockCard>
              );
            })}
          </View>
        ) : null}
      </ScrollView>

      {/* Join by Event Code Modal */}
      <TelemetryModal
        visible={joinModalOpen}
        title="Join Event Arena"
        subtitle="ENTER EVENT ACCESS CODE"
        onClose={() => setJoinModalOpen(false)}
      >
        <TelemetryInput
          label="EVENT CODE"
          value={eventCodeInput}
          onChangeText={setEventCodeInput}
          placeholder="SUMMIT26"
          autoCapitalize="characters"
        />
        <TelemetryButton
          label="CHECK IN TO ARENA"
          onPress={handleJoinByCode}
          loading={busy}
          variant="cyan"
        />
      </TelemetryModal>

      {/* Create Event Modal */}
      <TelemetryModal
        visible={createModalOpen}
        title="Launch Event Arena"
        subtitle="AUTO-TAGS YOUR CURRENT GPS COORDINATES"
        accent="crimson"
        onClose={() => setCreateModalOpen(false)}
      >
        <TelemetryInput
          label="EVENT NAME"
          value={newEventName}
          onChangeText={setNewEventName}
          placeholder="Istanbul Tech Summit 2026"
        />
        <TelemetryInput
          label="VENUE NAME (OPTIONAL)"
          value={newEventVenue}
          onChangeText={setNewEventVenue}
          placeholder="Zorlu PSM, Istanbul"
        />
        <TelemetryButton
          label="CREATE & CHECK IN"
          onPress={handleCreateEvent}
          loading={busy}
          variant="crimson"
        />
      </TelemetryModal>

      {/* Sync Luma Calendar / Event / .ics Modal */}
      <TelemetryModal
        visible={lumaSyncModalOpen}
        title="Sync Luma Calendar"
        subtitle="LU.MA LINK, CALENDAR SLUG, OR .ICS FEED"
        onClose={() => setLumaSyncModalOpen(false)}
      >
        <TelemetryInput
          label="LUMA URL, SLUG, OR .ICS"
          value={lumaInput}
          onChangeText={setLumaInput}
          placeholder="https://lu.ma/istanbul or https://api.lu.ma/ics/..."
          autoCapitalize="none"
          autoCorrect={false}
        />
        <TelemetryButton
          label={syncingLuma ? 'SYNCING LUMA...' : 'IMPORT TO NEARBY'}
          onPress={handleSyncLuma}
          loading={syncingLuma}
          variant="cyan"
        />
      </TelemetryModal>

      {/* Event Intel Inspection Modal */}
      <EventIntelModal
        visible={Boolean(inspectedEvent)}
        event={inspectedEvent}
        isActive={Boolean(
          inspectedEvent &&
            (activeEvent?.id === inspectedEvent.id ||
              (activeEvent?.code &&
                activeEvent.code.toUpperCase() === inspectedEvent.code.toUpperCase()))
        )}
        busy={busy}
        onClose={() => setInspectedEvent(null)}
        onCheckIn={handleCheckInNearby}
      />

      {/* Stellar Evolution & Scoring Engine Breakdown Drawer */}
      <ScoreBreakdownSheet
        visible={breakdownOpen}
        currentScore={myLeaderboardEntry?.score ?? 0}
        onClose={() => setBreakdownOpen(false)}
      />

      {/* Lilac Glass-Block Telemetry Toast (5s auto-dismiss + close ×) */}
      <LilacGlassToast
        visible={Boolean(toastMessage)}
        message={toastMessage ?? ''}
        durationMs={5000}
        onDismiss={() => setToastMessage(null)}
      />
    </SafeAreaView>
    </CosmosBackdrop>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { paddingTop: spacing.md, gap: spacing.md },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  headerActions: { flexDirection: 'row', gap: spacing.xs },
  eventTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  liveRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  venueRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  badgeWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  roleGrid: { flexDirection: 'row', gap: spacing.xs },
  roleBox: {
    flex: 1,
    backgroundColor: colors.bgCarbon,
    borderWidth: 1,
    borderColor: colors.borderTitanium,
    borderRadius: radii.sm,
    paddingVertical: 8,
    alignItems: 'center',
    gap: 2,
  },
  roleCount: {
    fontFamily: fonts.heading,
    fontSize: 18,
    color: colors.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  tierBox: {
    backgroundColor: colors.bgCarbon,
    borderWidth: 1,
    borderColor: colors.borderTitanium,
    borderRadius: radii.sm,
    padding: spacing.md,
    gap: 6,
  },
  tierHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  progressTrack: {
    height: 6,
    backgroundColor: colors.bgObsidian,
    borderRadius: radii.xs,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.borderTitanium,
  },
  progressFill: { height: '100%', borderRadius: radii.xs },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: colors.bgCarbon,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.borderTitanium,
    padding: 3,
  },
  tabBtn: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: radii.xs },
  tabBtnActive: {
    backgroundColor: colors.cyanGlow,
    borderWidth: 1,
    borderColor: colors.cyanBorder,
  },
  lbRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    gap: spacing.sm,
  },
  rankNum: {
    fontFamily: fonts.mono,
    fontSize: 14,
    color: colors.textSecondary,
    width: 24,
    fontVariant: ['tabular-nums'],
  },
  inlineRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  scoreCol: { alignItems: 'flex-end', gap: 2 },
  verifyFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: colors.borderTitanium,
  },
  lumaHeaderStack: {
    gap: spacing.xs + 2,
  },
  lumaActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  cityPillsRow: {
    flexDirection: 'row',
    gap: 6,
    paddingVertical: 2,
  },
  cityPill: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: radii.orbitalCircle,
    borderWidth: 1,
    borderColor: colors.borderPearlescent,
    backgroundColor: 'rgba(11, 16, 27, 0.55)',
  },
  cityPillActive: {
    borderColor: 'rgba(192, 132, 252, 0.65)',
    backgroundColor: 'rgba(168, 85, 247, 0.18)',
  },
  cityPillText: {
    fontFamily: fonts.mono,
    fontSize: 11,
    color: colors.textSecondary,
  },
  cityPillTextActive: {
    color: '#D8B4FE',
  },
  nearbyActionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.xs,
  },
  inspectIconBtn: {
    width: 34,
    height: 34,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: 'rgba(192, 132, 252, 0.45)',
    backgroundColor: 'rgba(168, 85, 247, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
