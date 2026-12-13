import React, { useEffect, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  ArrowLeft,
  Bell,
  ExternalLink,
  Lock,
  MapPin,
  Mic,
  Pin,
  Play,
  Plus,
  Quote,
  Share2,
  Square,
} from 'lucide-react-native';
import { colors, fonts, radii, spacing, typography } from '../../theme/theme';
import {
  OrbitalAvatar,
  TelemetryBadge,
  TelemetryButton,
  TelemetryCard,
  TelemetryInput,
  TelemetryModal,
} from '../../components/ui';
import { useConnectionDetail } from '../../hooks/useConnectionDetail';
import { useAudioMemoRecorder } from '../../hooks/useAudioMemoRecorder';
import { useAuthStore } from '../../store/useAuthStore';
import { classifySeniority } from '../../services/eventArenaService';
import { TimelineEventType } from '../../types/models';

type DetailTab = 'timeline' | 'vault' | 'reminders';

function formatDate(ts: number): string {
  return new Date(ts).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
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

  const detail = useConnectionDetail(id ?? null);
  const audio = useAudioMemoRecorder();

  const [tab, setTab] = useState<DetailTab>('timeline');
  const [notesDraft, setNotesDraft] = useState('');
  const [quoteDraft, setQuoteDraft] = useState('');
  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [newEventTitle, setNewEventTitle] = useState('');
  const [newEventDesc, setNewEventDesc] = useState('');
  const [newEventShared, setNewEventShared] = useState(true);

  useEffect(() => {
    setNotesDraft(detail.privateData?.personalNotes ?? '');
  }, [detail.privateData?.personalNotes]);

  if (!detail.node) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.emptyWrap}>
          <Text style={typography.h2}>Node Not Found</Text>
          <TelemetryButton label="RETURN TO CONSTELLATION" onPress={() => router.back()} />
        </View>
      </SafeAreaView>
    );
  }

  const { node } = detail;
  const isCLevel = classifySeniority(node.peer.title) === 'c_level';

  const handleSaveNotes = async () => {
    if (isDemoMode) {
      Alert.alert('Saved (Demo)', 'Private notes updated locally.');
      return;
    }
    await detail.saveNotes(notesDraft);
    Alert.alert('Saved', 'Private notes encrypted & stored in your private vault.');
  };

  const handleAddQuote = async () => {
    if (!quoteDraft.trim()) return;
    if (isDemoMode) {
      setQuoteDraft('');
      Alert.alert('Quote Stored (Demo)', 'Added to your strictly private vault.');
      return;
    }
    await detail.addQuote(quoteDraft);
    setQuoteDraft('');
  };

  const handleAddTimeline = async () => {
    if (!newEventTitle.trim()) return;
    if (isDemoMode) {
      setEventModalOpen(false);
      setNewEventTitle('');
      setNewEventDesc('');
      Alert.alert('Timeline Updated (Demo)', 'Interaction appended to timeline.');
      return;
    }
    await detail.addTimelineEntry({
      isShared: newEventShared,
      type: 'meeting' as TimelineEventType,
      title: newEventTitle.trim(),
      description: newEventDesc.trim(),
    });
    setEventModalOpen(false);
    setNewEventTitle('');
    setNewEventDesc('');
  };

  const handleToggleRecord = async () => {
    if (audio.isRecording) {
      if (isDemoMode) {
        await audio.cancelRecording();
        Alert.alert('Demo Voice Memo', '15s private audio memo recorded!');
        return;
      }
      if (uid && id) {
        await audio.stopAndSaveMemo(uid, id, 'Quick voice memo');
      }
    } else {
      await audio.startRecording();
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Top Navigation Bar */}
        <View style={styles.topBar}>
          <Pressable onPress={() => router.back()} style={styles.iconBtn}>
            <ArrowLeft size={16} color={colors.textPrimary} />
          </Pressable>
          <Text style={typography.telemetryLabel}>RELATIONSHIP DOSSIER</Text>
          <View style={styles.inlineRow}>
            <Pressable
              onPress={() => !isDemoMode && detail.setPinned(!node.isPinnedToFocus)}
              style={[
                styles.iconBtn,
                node.isPinnedToFocus && { borderColor: colors.accentCyan, backgroundColor: colors.cyanGlow },
              ]}
            >
              <Pin size={14} color={node.isPinnedToFocus ? colors.accentCyan : colors.textSecondary} />
            </Pressable>
            <Pressable onPress={detail.openPeerLinkedIn} style={styles.iconBtn}>
              <ExternalLink size={14} color={colors.accentCyan} />
            </Pressable>
          </View>
        </View>

        {/* Identity Card */}
        <TelemetryCard accent={isCLevel ? 'crimson' : 'cyan'}>
          <View style={styles.identityRow}>
            <OrbitalAvatar
              name={node.peer.displayName}
              photoUrl={node.peer.photoUrl}
              size={64}
              ringColor={isCLevel ? colors.accentCrimson : colors.accentCyan}
              ringWidth={2}
            />
            <View style={{ flex: 1, gap: 3 }}>
              <View style={styles.inlineRow}>
                <Text style={typography.h2}>{node.peer.displayName}</Text>
                {isCLevel ? <TelemetryBadge label="C-LEVEL" tone="crimson" /> : null}
              </View>
              <Text style={typography.telemetryMeta}>
                {[node.peer.title, node.peer.company].filter(Boolean).join(' · ')}
              </Text>
              <View style={styles.inlineRow}>
                <MapPin size={11} color={colors.accentCyan} />
                <Text style={typography.telemetryMeta}>
                  {node.connection.meetingLocation?.formattedAddress || 'Verified Bilateral Node'}
                </Text>
              </View>
            </View>
          </View>
          <View style={styles.statsStrip}>
            <TelemetryBadge label={`WARMTH ${node.warmthScore}%`} tone="cyan" />
            <TelemetryBadge label={`MET ${formatDate(node.connection.createdAt)}`} tone="neutral" />
            <TelemetryBadge label={node.connection.handshakeMethod.toUpperCase()} tone="neutral" />
          </View>
        </TelemetryCard>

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
              onPress={() => setTab(t.key)}
              style={[styles.tabBtn, tab === t.key && styles.tabBtnActive]}
            >
              <Text
                style={[
                  typography.telemetryLabel,
                  tab === t.key && { color: colors.accentCyan },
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
              icon={<Plus size={13} color={colors.accentCyan} />}
            />

            <View style={styles.timelineWrap}>
              {detail.mergedTimeline.map((ev) => (
                <View key={ev.id} style={styles.timelineRow}>
                  <View style={styles.timelineRail}>
                    <View
                      style={[
                        styles.timelineDot,
                        { backgroundColor: ev.isShared ? colors.accentCyan : colors.accentCrimson },
                      ]}
                    />
                    <View style={styles.timelineLine} />
                  </View>
                  <View style={{ flex: 1, paddingBottom: spacing.md }}>
                    <TelemetryCard accent={ev.isShared ? 'cyan' : 'crimson'}>
                      <View style={{ gap: 4 }}>
                        <View style={styles.rowBetween}>
                          <Text style={typography.telemetryLabel}>{formatDate(ev.date)}</Text>
                          <TelemetryBadge
                            label={ev.isShared ? 'SHARED' : 'PRIVATE'}
                            tone={ev.isShared ? 'cyan' : 'crimson'}
                            icon={
                              ev.isShared ? (
                                <Share2 size={9} color={colors.accentCyan} />
                              ) : (
                                <Lock size={9} color={colors.accentCrimson} />
                              )
                            }
                          />
                        </View>
                        <Text style={typography.h3}>{ev.title}</Text>
                        {ev.description ? (
                          <Text style={typography.bodyMuted}>{ev.description}</Text>
                        ) : null}
                        {ev.locationName ? (
                          <Text style={[typography.telemetryMeta, { color: colors.accentCyan }]}>
                            📍 {ev.locationName}
                          </Text>
                        ) : null}
                      </View>
                    </TelemetryCard>
                  </View>
                </View>
              ))}
            </View>
          </View>
        ) : null}

        {/* TAB 2: STRICTLY PRIVATE VAULT (Notes + Quotes + 15s Audio Memos) */}
        {tab === 'vault' ? (
          <View style={{ gap: spacing.md }}>
            {/* Quick 15s Voice Memo Recorder */}
            <TelemetryCard accent="crimson">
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
                      <Play size={12} color={colors.accentCyan} />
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
            </TelemetryCard>

            {/* Personal Notes */}
            <TelemetryCard>
              <View style={{ gap: spacing.sm }}>
                <Text style={typography.telemetryLabel}>PERSONAL NOTES // ONLY YOU CAN SEE</Text>
                <TelemetryInput
                  value={notesDraft}
                  onChangeText={setNotesDraft}
                  placeholder="Write private thoughts, follow-up hooks, or context..."
                  multiline
                  style={{ minHeight: 90, textAlignVertical: 'top' }}
                />
                <TelemetryButton label="SAVE PRIVATE NOTES" onPress={handleSaveNotes} variant="cyan" size="sm" />
              </View>
            </TelemetryCard>

            {/* Inspiration Quotes */}
            <TelemetryCard>
              <View style={{ gap: spacing.sm }}>
                <Text style={typography.telemetryLabel}>INSPIRATION QUOTES</Text>
                {detail.quotes.map((q) => (
                  <View key={q.id} style={styles.quoteBox}>
                    <Quote size={12} color={colors.accentCyan} />
                    <Text style={[typography.body, { flex: 1 }]}>"{q.text}"</Text>
                  </View>
                ))}
                <TelemetryInput
                  value={quoteDraft}
                  onChangeText={setQuoteDraft}
                  placeholder="Save a memorable quote from this person..."
                />
                <TelemetryButton label="ADD QUOTE" onPress={handleAddQuote} variant="carbon" size="sm" />
              </View>
            </TelemetryCard>
          </View>
        ) : null}

        {/* TAB 3: SMART FOLLOW-UP SCHEDULER */}
        {tab === 'reminders' ? (
          <TelemetryCard accent="cyan">
            <View style={{ gap: spacing.md }}>
              <View style={styles.inlineRow}>
                <Bell size={14} color={colors.accentCyan} />
                <Text style={typography.telemetryLabel}>SMART FOLLOW-UP ENGINE</Text>
              </View>
              <Text style={typography.bodyMuted}>
                Schedule a local push notification to keep your relationship with {node.peer.displayName} warm.
              </Text>
              <TelemetryButton
                label="REMIND IN 3 DAYS (FOLLOW-UP)"
                onPress={async () => {
                  if (!isDemoMode) {
                    await detail.scheduleReminder({
                      type: 'new_followup',
                      title: `Follow up with ${node.peer.displayName}`,
                      body: 'Send a quick message to keep the connection alive.',
                      scheduledFor: Date.now() + 3 * 86_400_000,
                    });
                  }
                  Alert.alert('Scheduled', `Follow-up reminder set for ${node.peer.displayName} in 3 days.`);
                }}
                variant="cyan"
              />
              <TelemetryButton
                label="REMIND IN 6 MONTHS (MILESTONE)"
                onPress={async () => {
                  if (!isDemoMode) {
                    await detail.scheduleReminder({
                      type: 'anniversary',
                      title: `6 months with ${node.peer.displayName}`,
                      body: 'Check in and celebrate your 6-month connection milestone!',
                      scheduledFor: Date.now() + 180 * 86_400_000,
                    });
                  }
                  Alert.alert('Scheduled', '6-month milestone reminder scheduled.');
                }}
                variant="carbon"
              />
              <TelemetryButton
                label="CHECK LINKEDIN UPDATES"
                onPress={detail.openPeerLinkedIn}
                variant="crimson"
                icon={<ExternalLink size={13} color={colors.accentCrimson} />}
              />
            </View>
          </TelemetryCard>
        ) : null}
      </ScrollView>

      {/* Add Timeline Event Modal */}
      <TelemetryModal
        visible={eventModalOpen}
        title="Log Interaction"
        subtitle="SHARED SYNC OR STRICTLY PRIVATE"
        onClose={() => setEventModalOpen(false)}
      >
        <View style={styles.tabBar}>
          <Pressable
            onPress={() => setNewEventShared(true)}
            style={[styles.tabBtn, newEventShared && styles.tabBtnActive]}
          >
            <Text style={[typography.telemetryLabel, newEventShared && { color: colors.accentCyan }]}>
              SHARED
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setNewEventShared(false)}
            style={[styles.tabBtn, !newEventShared && styles.tabBtnActive]}
          >
            <Text style={[typography.telemetryLabel, !newEventShared && { color: colors.accentCrimson }]}>
              PRIVATE ONLY
            </Text>
          </Pressable>
        </View>
        <TelemetryInput
          label="TITLE"
          value={newEventTitle}
          onChangeText={setNewEventTitle}
          placeholder="First coffee catch-up"
        />
        <TelemetryInput
          label="DETAILS (OPTIONAL)"
          value={newEventDesc}
          onChangeText={setNewEventDesc}
          placeholder="Discussed mobile app internship & startup ideas"
          multiline
        />
        <TelemetryButton label="APPEND TO TIMELINE" onPress={handleAddTimeline} variant="cyan" />
      </TelemetryModal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bgObsidian },
  scroll: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxl },
  emptyWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md, padding: spacing.lg },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.borderTitanium,
    backgroundColor: colors.bgCarbon,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inlineRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  identityRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  statsStrip: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.md },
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
  timelineWrap: { paddingLeft: 4 },
  timelineRow: { flexDirection: 'row', gap: spacing.md },
  timelineRail: { alignItems: 'center', width: 14 },
  timelineDot: { width: 10, height: 10, borderRadius: 2, marginTop: 14 },
  timelineLine: { width: 1, flex: 1, backgroundColor: colors.borderTitanium, marginTop: 4 },
  memoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.bgCarbon,
    borderWidth: 1,
    borderColor: colors.borderTitanium,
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
    backgroundColor: colors.bgCarbon,
    borderLeftWidth: 2,
    borderLeftColor: colors.accentCyan,
    borderRadius: radii.xs,
    padding: spacing.sm,
  },
});
