import React, { useEffect, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import {
  ArrowLeft,
  Bell,
  Coffee,
  Contact,
  ExternalLink,
  FileText,
  Lock,
  MapPin,
  MessageSquare,
  Mic,
  Pin,
  Play,
  Plus,
  Quote,
  Radio,
  Share2,
  Square,
} from 'lucide-react-native';
import { colors, fonts, radii, spacing, typography } from '../../theme/theme';
import {
  CosmosBackdrop,
  GlassBlockCard,
  LilacGlassToast,
  OrbitalAvatar,
  TelemetryBadge,
  TelemetryButton,
  TelemetryInput,
  TelemetryModal,
} from '../../components/ui';
import { useConnectionDetail } from '../../hooks/useConnectionDetail';
import { useAudioMemoRecorder } from '../../hooks/useAudioMemoRecorder';
import { useAuthStore } from '../../store/useAuthStore';
import { useActiveTheme } from '../../hooks/useActiveTheme';
import { useResponsiveLayout } from '../../hooks/useResponsiveLayout';
import { classifySeniority } from '../../services/eventArenaService';
import { formatProvenanceBadge } from '../../utils/qrParser';
import { triggerExchangeId } from '../../utils/exchangeId';
import { TimelineEventType } from '../../types/models';

type DetailTab = 'timeline' | 'vault' | 'reminders';

const INTERACTION_TYPES: Array<{
  type: TimelineEventType;
  label: string;
  defaultTitle: string;
}> = [
  { type: 'coffee', label: 'COFFEE / MEETUP', defaultTitle: 'Coffee / Meetup' },
  { type: 'event', label: 'EVENT CHAT', defaultTitle: 'Event Chat' },
  { type: 'meeting', label: 'FOLLOW-UP', defaultTitle: 'Follow-Up Sync' },
  { type: 'custom', label: 'NOTE', defaultTitle: 'Interaction Note' },
];

function getInteractionTypeLabel(type: TimelineEventType): string {
  switch (type) {
    case 'coffee':
      return 'COFFEE / MEETUP';
    case 'event':
      return 'EVENT CHAT';
    case 'meeting':
      return 'FOLLOW-UP';
    case 'met':
      return 'FIRST ORBIT';
    case 'milestone':
      return 'MILESTONE';
    case 'collaboration':
      return 'COLLAB';
    default:
      return 'NOTE';
  }
}

function formatDate(ts: number): string {
  return new Date(ts).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function formatTimestamp(ts: number): string {
  const datePart = formatDate(ts);
  const timePart = new Date(ts).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  return `${datePart} • ${timePart}`;
}

function formatMs(ms: number): string {
  const sec = Math.floor(ms / 1000);
  return `00:${String(sec).padStart(2, '0')}`;
}

export default function ContactDossierScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const isDemoMode = useAuthStore((s) => s.isDemoMode);
  const uid = useAuthStore((s) => s.firebaseUser?.id ?? s.profile?.uid ?? null);
  const active = useActiveTheme();
  const layout = useResponsiveLayout();

  const detail = useConnectionDetail(id ?? null);
  const audio = useAudioMemoRecorder();

  const [tab, setTab] = useState<DetailTab>('timeline');
  const [notesDraft, setNotesDraft] = useState('');
  const [quoteDraft, setQuoteDraft] = useState('');
  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [selectedType, setSelectedType] = useState<TimelineEventType>('coffee');
  const [interactionSummary, setInteractionSummary] = useState('');
  const [newEventShared, setNewEventShared] = useState(true);
  const [savingTimeline, setSavingTimeline] = useState(false);
  const [savingNotes, setSavingNotes] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    setNotesDraft(detail.privateData?.personalNotes ?? '');
  }, [detail.privateData?.personalNotes]);

  if (!detail.node) {
    return (
      <CosmosBackdrop>
        <SafeAreaView style={styles.safe}>
          <View style={styles.emptyWrap}>
            <Text style={typography.h2}>Node Not Found</Text>
            <TelemetryButton label="RETURN TO CONSTELLATION" onPress={() => router.back()} />
          </View>
        </SafeAreaView>
      </CosmosBackdrop>
    );
  }

  const { node } = detail;
  const isCLevel = classifySeniority(node.peer.title) === 'c_level';

  const handleSaveNotes = async () => {
    setSavingNotes(true);
    try {
      const reward = await detail.saveNotes(notesDraft);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      setToastMessage(reward?.toastText ?? 'Private Notes Saved to Vault');
    } finally {
      setSavingNotes(false);
    }
  };

  const handleAddQuote = async () => {
    if (!quoteDraft.trim()) return;
    await detail.addQuote(quoteDraft);
    setQuoteDraft('');
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    setToastMessage('Quote Saved to Private Vault');
  };

  const handleAddTimeline = async () => {
    const trimmed = interactionSummary.trim();
    if (!trimmed) {
      setToastMessage('Please write an interaction summary first.');
      return;
    }

    const typeMeta =
      INTERACTION_TYPES.find((item) => item.type === selectedType) ?? INTERACTION_TYPES[0];

    setSavingTimeline(true);
    try {
      const res = await detail.addTimelineEntry({
        isShared: newEventShared,
        type: selectedType,
        title: typeMeta.defaultTitle,
        description: trimmed,
        locationName:
          node.connection.metAtEventTitle ||
          node.connection.meetingLocation?.formattedAddress ||
          undefined,
      });
      setEventModalOpen(false);
      setInteractionSummary('');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      setToastMessage(res?.reward?.toastText ?? 'Interaction Logged to Timeline');
    } finally {
      setSavingTimeline(false);
    }
  };

  const handleToggleRecord = async () => {
    if (audio.isRecording) {
      const elapsed = audio.elapsedMs;
      if (isDemoMode || (id && id.startsWith('ext_conn_'))) {
        await audio.cancelRecording();
        await detail.addLocalAudioMemo(elapsed || 8000, 'Quick voice memo');
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        setToastMessage('Voice Memo Saved to Private Vault');
        return;
      }
      if (uid && id) {
        await audio.stopAndSaveMemo(uid, id, 'Quick voice memo');
        setToastMessage('Voice Memo Saved to Private Vault');
      }
    } else {
      await audio.startRecording();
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
              paddingBottom: layout.screenScrollBottomPadding,
              maxWidth: layout.contentMaxWidth,
              width: '100%',
              alignSelf: 'center',
            },
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Top Navigation Bar */}
          <View style={styles.topBar}>
            <Pressable onPress={() => router.back()} style={styles.iconBtn}>
              <ArrowLeft size={16} color={colors.textPrimary} />
            </Pressable>
            <Text style={typography.telemetryLabel}>RELATIONSHIP DOSSIER</Text>
            <View style={styles.inlineRow}>
              <Pressable
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  detail.setPinned(!node.isPinnedToFocus);
                  setToastMessage(
                    node.isPinnedToFocus ? 'Unpinned from Focus Sphere' : 'Pinned to Focus Sphere'
                  );
                }}
                style={[
                  styles.iconBtn,
                  node.isPinnedToFocus && {
                    borderColor: active.badgeBorder,
                    backgroundColor: active.primaryGlow,
                  },
                ]}
              >
                <Pin
                  size={14}
                  color={node.isPinnedToFocus ? active.primaryAccent : colors.textSecondary}
                />
              </Pressable>
              <Pressable onPress={detail.openPeerLinkedIn} style={styles.iconBtn}>
                <ExternalLink size={14} color={active.primaryAccent} />
              </Pressable>
            </View>
          </View>

          {/* Identity Card */}
          <GlassBlockCard rimColor={isCLevel ? colors.accentCrimson : active.glassRim}>
            <View style={styles.identityRow}>
              <OrbitalAvatar
                name={node.peer.displayName}
                photoUrl={node.peer.photoUrl}
                size={64}
                ringColor={isCLevel ? colors.accentCrimson : active.primaryAccent}
                ringWidth={2}
              />
              <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
                <View style={styles.inlineRow}>
                  <Text
                    style={[typography.h2, { fontSize: layout.h2FontSize, flexShrink: 1 }]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.75}
                  >
                    {node.peer.displayName}
                  </Text>
                  {isCLevel ? <TelemetryBadge label="C-LEVEL" tone="crimson" /> : null}
                </View>
                <Text style={typography.telemetryMeta} numberOfLines={1}>
                  {[node.peer.title, node.peer.company].filter(Boolean).join(' · ')}
                </Text>
                <View style={styles.inlineRow}>
                  <MapPin size={11} color={active.primaryAccent} />
                  <Text style={typography.telemetryMeta} numberOfLines={1}>
                    {node.connection.meetingLocation?.formattedAddress ||
                      node.connection.metAtEventTitle ||
                      'Verified Bilateral Node'}
                  </Text>
                </View>
              </View>
            </View>
            <View style={styles.statsStrip}>
              <TelemetryBadge label={`WARMTH ${node.warmthScore}%`} tone="cyan" />
              <TelemetryBadge label={`MET ${formatDate(node.connection.createdAt)}`} tone="neutral" />
              <TelemetryBadge label={formatProvenanceBadge(node.connection)} tone="neutral" />
            </View>
            <View style={{ marginTop: spacing.md }}>
              <TelemetryButton
                label="EXCHANGE ID"
                onPress={async () => {
                  const res = await triggerExchangeId({ peerNode: node });
                  setToastMessage(res.toastMessage);
                }}
                variant="cyan"
                size="sm"
                icon={<Contact size={13} color={active.primaryAccent} />}
              />
            </View>
          </GlassBlockCard>

          {/* Sub-Tabs */}
          <View style={styles.tabBar}>
            {(
              [
                { key: 'timeline', label: 'TIMELINE' },
                { key: 'vault', label: 'PRIVATE VAULT' },
                { key: 'reminders', label: 'FOLLOW-UP' },
              ] as const
            ).map((t) => (
              <Pressable
                key={t.key}
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  setTab(t.key);
                }}
                style={[
                  styles.tabBtn,
                  tab === t.key && {
                    backgroundColor: active.primaryGlow,
                    borderWidth: 1,
                    borderColor: active.badgeBorder,
                  },
                ]}
              >
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.75}
                  style={[
                    typography.telemetryLabel,
                    tab === t.key && { color: active.primaryAccent },
                  ]}
                >
                  {t.label}
                </Text>
              </Pressable>
            ))}
          </View>

          {/* TAB 1: RELATIONSHIP TIMELINE */}
          {tab === 'timeline' ? (
            <View style={{ gap: spacing.md }}>
              <TelemetryButton
                label="LOG NEW INTERACTION"
                onPress={() => setEventModalOpen(true)}
                variant="cyan"
                icon={<Plus size={13} color={active.primaryAccent} />}
              />

              {detail.mergedTimeline.length === 0 ? (
                <GlassBlockCard>
                  <View style={{ gap: 6 }}>
                    <Text style={typography.telemetryLabel}>TIMELINE READY</Text>
                    <Text style={typography.bodyMuted}>
                      Log your first coffee catch-up, event conversation, or follow-up note with{' '}
                      {node.peer.displayName}.
                    </Text>
                  </View>
                </GlassBlockCard>
              ) : (
                <View style={styles.timelineWrap}>
                  {detail.mergedTimeline.map((ev) => (
                    <View key={ev.id} style={styles.timelineRow}>
                      <View style={styles.timelineRail}>
                        <View
                          style={[
                            styles.timelineDot,
                            {
                              backgroundColor: ev.isShared
                                ? active.primaryAccent
                                : colors.accentCrimson,
                            },
                          ]}
                        />
                        <View style={styles.timelineLine} />
                      </View>
                      <View style={{ flex: 1, paddingBottom: spacing.md }}>
                        <GlassBlockCard
                          rimColor={ev.isShared ? active.glassRim : colors.crimsonBorder}
                        >
                          <View style={{ gap: 6 }}>
                            <View style={styles.rowBetween}>
                              <Text style={typography.telemetryLabel}>
                                {formatTimestamp(ev.date)}
                              </Text>
                              <View style={styles.inlineRow}>
                                <TelemetryBadge
                                  label={getInteractionTypeLabel(ev.type)}
                                  tone="neutral"
                                />
                                <TelemetryBadge
                                  label={ev.isShared ? 'SHARED' : 'PRIVATE'}
                                  tone={ev.isShared ? 'cyan' : 'crimson'}
                                  icon={
                                    ev.isShared ? (
                                      <Share2 size={9} color={active.primaryAccent} />
                                    ) : (
                                      <Lock size={9} color={colors.accentCrimson} />
                                    )
                                  }
                                />
                              </View>
                            </View>
                            <Text style={typography.h3}>{ev.title}</Text>
                            {ev.description ? (
                              <Text style={typography.body}>{ev.description}</Text>
                            ) : null}
                            {ev.locationName ? (
                              <View style={styles.inlineRow}>
                                <MapPin size={11} color={active.primaryAccent} />
                                <Text
                                  style={[
                                    typography.telemetryMeta,
                                    { color: active.primaryAccent },
                                  ]}
                                >
                                  {ev.locationName}
                                </Text>
                              </View>
                            ) : null}
                          </View>
                        </GlassBlockCard>
                      </View>
                    </View>
                  ))}
                </View>
              )}
            </View>
          ) : null}

          {/* TAB 2: STRICTLY PRIVATE VAULT (Notes + Quotes + 15s Audio Memos) */}
          {tab === 'vault' ? (
            <View style={{ gap: spacing.md }}>
              {/* Personal Notes (Prominent at top of Private Vault) */}
              <GlassBlockCard rimColor={active.glassRim}>
                <View style={{ gap: spacing.sm }}>
                  <View style={styles.rowBetween}>
                    <View style={styles.inlineRow}>
                      <Lock size={12} color={active.primaryAccent} />
                      <Text style={typography.telemetryLabel}>
                        PERSONAL NOTES // ONLY YOU CAN SEE
                      </Text>
                    </View>
                    <TelemetryBadge label="PERSISTENT" tone="cyan" />
                  </View>
                  <TelemetryInput
                    value={notesDraft}
                    onChangeText={setNotesDraft}
                    placeholder={`Write private takeaways, reminders, or shared topics for ${node.peer.displayName}...`}
                    multiline
                    style={{ minHeight: 108, textAlignVertical: 'top' }}
                  />
                  <TelemetryButton
                    label={savingNotes ? 'SAVING...' : 'SAVE PRIVATE NOTES'}
                    onPress={handleSaveNotes}
                    loading={savingNotes}
                    variant="cyan"
                    size="sm"
                  />
                </View>
              </GlassBlockCard>

              {/* Inspiration Quotes */}
              <GlassBlockCard>
                <View style={{ gap: spacing.sm }}>
                  <Text style={typography.telemetryLabel}>INSPIRATION QUOTES</Text>
                  {detail.quotes.map((q) => (
                    <View key={q.id} style={styles.quoteBox}>
                      <Quote size={12} color={active.primaryAccent} />
                      <Text style={[typography.body, { flex: 1 }]}>"{q.text}"</Text>
                    </View>
                  ))}
                  <TelemetryInput
                    value={quoteDraft}
                    onChangeText={setQuoteDraft}
                    placeholder="Save a memorable quote from this person..."
                  />
                  <TelemetryButton
                    label="ADD QUOTE"
                    onPress={handleAddQuote}
                    variant="carbon"
                    size="sm"
                  />
                </View>
              </GlassBlockCard>

              {/* Quick 15s Voice Memo Recorder */}
              <GlassBlockCard rimColor={colors.crimsonBorder}>
                <View style={{ gap: spacing.sm }}>
                  <View style={styles.rowBetween}>
                    <View style={styles.inlineRow}>
                      <Lock size={12} color={colors.accentCrimson} />
                      <Text style={[typography.telemetryLabel, { color: colors.accentCrimson }]}>
                        PRIVATE AUDIO MEMOS (MAX 15S)
                      </Text>
                    </View>
                    <Text style={[typography.telemetryValue, { color: colors.accentCrimson }]}>
                      {formatMs(audio.elapsedMs)} / 00:15
                    </Text>
                  </View>

                  <TelemetryButton
                    label={
                      audio.isUploading
                        ? 'UPLOADING ENCRYPTED MEMO...'
                        : audio.isRecording
                          ? 'STOP & SAVE VOICE MEMO'
                          : 'RECORD 15S VOICE MEMO'
                    }
                    onPress={handleToggleRecord}
                    loading={audio.isUploading}
                    variant="crimson"
                    icon={
                      audio.isRecording ? (
                        <Square size={13} color={colors.accentCrimson} />
                      ) : (
                        <Mic size={13} color={colors.accentCrimson} />
                      )
                    }
                  />

                  {detail.audioMemos.map((memo) => (
                    <View key={memo.id} style={styles.memoRow}>
                      <Pressable
                        onPress={() => audio.togglePlayMemo(memo)}
                        style={styles.playBtn}
                      >
                        <Play size={12} color={active.primaryAccent} />
                      </Pressable>
                      <View style={{ flex: 1 }}>
                        <Text style={typography.body}>{memo.label || 'Quick voice memo'}</Text>
                        <Text style={typography.telemetryMeta}>
                          {formatMs(memo.durationMs)} · {formatDate(memo.createdAt)}
                        </Text>
                      </View>
                    </View>
                  ))}
                </View>
              </GlassBlockCard>
            </View>
          ) : null}

          {/* TAB 3: SMART FOLLOW-UP SCHEDULER */}
          {tab === 'reminders' ? (
            <GlassBlockCard rimColor={active.glassRim}>
              <View style={{ gap: spacing.md }}>
                <View style={styles.inlineRow}>
                  <Bell size={14} color={active.primaryAccent} />
                  <Text style={typography.telemetryLabel}>SMART FOLLOW-UP ENGINE</Text>
                </View>
                <Text style={typography.bodyMuted}>
                  Schedule a local reminder to keep your relationship with {node.peer.displayName}{' '}
                  warm.
                </Text>
                <TelemetryButton
                  label="REMIND IN 3 DAYS (FOLLOW-UP)"
                  onPress={async () => {
                    await detail.scheduleReminder({
                      type: 'new_followup',
                      title: `Follow up with ${node.peer.displayName}`,
                      body: 'Send a quick message to keep the connection alive.',
                      scheduledFor: Date.now() + 3 * 86_400_000,
                    });
                    setToastMessage(`Follow-up reminder set for ${node.peer.displayName}`);
                  }}
                  variant="cyan"
                />
                <TelemetryButton
                  label="REMIND IN 6 MONTHS (MILESTONE)"
                  onPress={async () => {
                    await detail.scheduleReminder({
                      type: 'anniversary',
                      title: `6 months with ${node.peer.displayName}`,
                      body: 'Check in and celebrate your 6-month connection milestone!',
                      scheduledFor: Date.now() + 180 * 86_400_000,
                    });
                    setToastMessage('6-month milestone reminder scheduled');
                  }}
                  variant="carbon"
                />
                <TelemetryButton
                  label="OPEN EXTERNAL PROFILE"
                  onPress={detail.openPeerLinkedIn}
                  variant="crimson"
                  icon={<ExternalLink size={13} color={colors.accentCrimson} />}
                />
              </View>
            </GlassBlockCard>
          ) : null}
        </ScrollView>

        {/* Functional + LOG NEW INTERACTION Modal */}
        <TelemetryModal
          visible={eventModalOpen}
          title="Log New Interaction"
          subtitle={`TIMELINE ENTRY FOR ${node.peer.displayName.toUpperCase()}`}
          accent="cyan"
          onClose={() => setEventModalOpen(false)}
        >
          {/* Interaction Type Selector Pills */}
          <View style={{ gap: 6 }}>
            <Text style={typography.telemetryLabel}>INTERACTION TYPE</Text>
            <View style={styles.pillGrid}>
              {INTERACTION_TYPES.map((item) => {
                const isSelected = selectedType === item.type;
                const Icon =
                  item.type === 'coffee'
                    ? Coffee
                    : item.type === 'event'
                      ? Radio
                      : item.type === 'meeting'
                        ? MessageSquare
                        : FileText;
                return (
                  <Pressable
                    key={item.type}
                    onPress={() => {
                      Haptics.selectionAsync().catch(() => {});
                      setSelectedType(item.type);
                    }}
                    style={[
                      styles.typePill,
                      isSelected && {
                        borderColor: active.badgeBorder,
                        backgroundColor: active.primaryGlow,
                      },
                    ]}
                  >
                    <Icon
                      size={12}
                      color={isSelected ? active.primaryAccent : colors.textSecondary}
                    />
                    <Text
                      style={[
                        styles.typePillText,
                        isSelected && { color: active.primaryAccent },
                      ]}
                    >
                      {item.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Visibility Switch */}
          <View style={styles.tabBar}>
            <Pressable
              onPress={() => setNewEventShared(true)}
              style={[
                styles.tabBtn,
                newEventShared && {
                  backgroundColor: active.primaryGlow,
                  borderWidth: 1,
                  borderColor: active.badgeBorder,
                },
              ]}
            >
              <Text
                style={[
                  typography.telemetryLabel,
                  newEventShared && { color: active.primaryAccent },
                ]}
              >
                SHARED
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setNewEventShared(false)}
              style={[
                styles.tabBtn,
                !newEventShared && {
                  backgroundColor: colors.crimsonGlow,
                  borderWidth: 1,
                  borderColor: colors.crimsonBorder,
                },
              ]}
            >
              <Text
                style={[
                  typography.telemetryLabel,
                  !newEventShared && { color: colors.accentCrimson },
                ]}
              >
                PRIVATE ONLY
              </Text>
            </Pressable>
          </View>

          {/* Multiline Summary Input */}
          <TelemetryInput
            label="SUMMARY / CONTEXT"
            value={interactionSummary}
            onChangeText={setInteractionSummary}
            placeholder="Write interaction summary or context..."
            multiline
            style={{ minHeight: 100, textAlignVertical: 'top' }}
          />

          <TelemetryButton
            label={savingTimeline ? 'SAVING...' : 'SAVE TO TIMELINE'}
            onPress={handleAddTimeline}
            loading={savingTimeline}
            variant="cyan"
          />
        </TelemetryModal>

        {/* Subtle Non-Blocking Telemetry Toast */}
        <LilacGlassToast
          visible={Boolean(toastMessage)}
          message={toastMessage ?? ''}
          durationMs={3500}
          onDismiss={() => setToastMessage(null)}
        />
      </SafeAreaView>
    </CosmosBackdrop>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { paddingTop: spacing.md, gap: spacing.md },
  emptyWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    padding: spacing.lg,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.borderPearlescent,
    backgroundColor: 'rgba(19, 27, 46, 0.72)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  inlineRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  rowBetween: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  identityRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  statsStrip: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginTop: spacing.md },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: 'rgba(19, 27, 46, 0.72)',
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.borderPearlescent,
    padding: 3,
    gap: 3,
  },
  tabBtn: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: radii.xs },
  pillGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  typePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.borderPearlescent,
    backgroundColor: 'rgba(11, 16, 27, 0.65)',
  },
  typePillText: {
    fontFamily: fonts.mono,
    fontSize: 10,
    letterSpacing: 0.6,
    color: colors.textSecondary,
  },
  timelineWrap: { paddingLeft: 4 },
  timelineRow: { flexDirection: 'row', gap: spacing.md },
  timelineRail: { alignItems: 'center', width: 14 },
  timelineDot: { width: 10, height: 10, borderRadius: 3, marginTop: 14 },
  timelineLine: { width: 1, flex: 1, backgroundColor: colors.borderPearlescent, marginTop: 4 },
  memoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: 'rgba(11, 16, 27, 0.6)',
    borderWidth: 1,
    borderColor: colors.borderPearlescent,
    borderRadius: radii.sm,
    padding: spacing.sm,
  },
  playBtn: {
    width: 30,
    height: 30,
    borderRadius: radii.xs,
    borderWidth: 1,
    borderColor: colors.cyanBorder,
    backgroundColor: colors.cyanGlow,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quoteBox: {
    flexDirection: 'row',
    gap: spacing.sm,
    backgroundColor: 'rgba(11, 16, 27, 0.6)',
    borderLeftWidth: 2,
    borderLeftColor: colors.accentCyan,
    borderRadius: radii.xs,
    padding: spacing.sm,
  },
});
