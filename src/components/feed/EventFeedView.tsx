import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import * as Haptics from 'expo-haptics';
import {
  Archive,
  ArrowLeft,
  Camera,
  Lock,
  MapPin,
  MessageSquare,
  Orbit,
  Plus,
  Radio,
  Sparkles,
} from 'lucide-react-native';
import { colors, fonts, radii, spacing, typography } from '../../theme/theme';
import {
  CornerBrackets,
  CosmosBackdrop,
  GlassBlockCard,
  LilacGlassToast,
  OrbitalAvatar,
  TelemetryBadge,
  TelemetryButton,
  TelemetryInput,
  TelemetryModal,
} from '../ui';
import { StellarPlanetOrb } from '../stellar';
import { useAuthStore } from '../../store/useAuthStore';
import { useEventArenaStore } from '../../store/useEventArenaStore';
import { useNetworkStore } from '../../store/useNetworkStore';
import { useActiveTheme } from '../../hooks/useActiveTheme';
import { useResponsiveLayout } from '../../hooks/useResponsiveLayout';
import { isSupabaseConfigured } from '../../services/supabase';
import {
  publishFeedPost,
  subscribeToEventFeedPosts,
  toggleFeedResonate,
} from '../../services/feedService';
import { EventFeedPost, NodeworkEvent } from '../../types/models';
import {
  formatEventDate,
  formatFeedPostTimestamp,
  isEventArchived,
} from '../../utils/eventLifecycle';
import {
  NETWORK_POINTS_REWARDS,
  ORGANIC_WARMTH_DELTAS,
} from '../../utils/warmthAndPoints';

export interface EventFeedViewProps {
  event: NodeworkEvent | null;
  isAttendee: boolean;
  /** Explicitly force read-only archive mode (e.g. when opened from Profile Past Events). */
  isArchived?: boolean;
  showBackButton?: boolean;
  onBack?: () => void;
}

export function EventFeedView({
  event,
  isAttendee,
  isArchived,
  showBackButton = false,
  onBack,
}: EventFeedViewProps) {
  const router = useRouter();
  const profile = useAuthStore((s) => s.profile);
  const isDemoMode = useAuthStore((s) => s.isDemoMode);
  const awardNetworkPoints = useAuthStore((s) => s.awardNetworkPoints);
  const active = useActiveTheme();
  const layout = useResponsiveLayout();

  const allNodes = useNetworkStore((s) => s.allNodes);
  const boostWarmthForPeer = useNetworkStore((s) => s.boostWarmthForPeer);
  const demoFeedPostsByEventId = useEventArenaStore((s) => s.demoFeedPostsByEventId);
  const addDemoFeedPost = useEventArenaStore((s) => s.addDemoFeedPost);
  const toggleDemoFeedResonate = useEventArenaStore((s) => s.toggleDemoFeedResonate);

  const [livePosts, setLivePosts] = useState<EventFeedPost[]>([]);
  const [verifiedAttendee, setVerifiedAttendee] = useState<boolean>(isAttendee);
  const [composerOpen, setComposerOpen] = useState(false);
  const [draftBody, setDraftBody] = useState('');
  const [draftPhoto, setDraftPhoto] = useState<string | undefined>(undefined);
  const [publishing, setPublishing] = useState(false);
  const [matchToast, setMatchToast] = useState<{
    message: string;
    connectionId: string;
  } | null>(null);

  const effectiveArchived = useMemo(() => {
    if (isArchived) return true;
    if (!event) return false;
    return isEventArchived(event);
  }, [isArchived, event]);

  useEffect(() => {
    setVerifiedAttendee(isAttendee);
  }, [isAttendee, event?.id]);

  // Subscribe to event-scoped posts in Supabase mode
  useEffect(() => {
    if (isDemoMode || !isSupabaseConfigured() || !event?.id || !profile?.uid) {
      setLivePosts([]);
      return;
    }
    return subscribeToEventFeedPosts(event.id, profile.uid, (res) => {
      setVerifiedAttendee(res.isAttendee);
      setLivePosts(res.posts);
    });
  }, [isDemoMode, event?.id, profile?.uid]);

  // Map peerUid -> connectionId so users can jump straight to node details or 1-on-1 chat
  const connectionByPeerUid = useMemo(() => {
    const map = new Map<string, string>();
    for (const node of allNodes) {
      map.set(node.peer.uid, node.connectionId);
    }
    return map;
  }, [allNodes]);

  const posts: EventFeedPost[] = useMemo(() => {
    if (!event || !verifiedAttendee) return [];
    if (isDemoMode) {
      return demoFeedPostsByEventId[event.id] ?? [];
    }
    return livePosts;
  }, [event, verifiedAttendee, isDemoMode, demoFeedPostsByEventId, livePosts]);

  const handleToggleResonate = (post: EventFeedPost) => {
    if (effectiveArchived || !event) return;
    Haptics.selectionAsync().catch(() => {});
    const isResonatingNow = !post.resonatedByMe;

    if (isDemoMode) {
      toggleDemoFeedResonate(event.id, post.id);
    } else {
      setLivePosts((prev) =>
        prev.map((p) =>
          p.id === post.id
            ? {
                ...p,
                resonatedByMe: !p.resonatedByMe,
                resonatesCount: p.resonatedByMe
                  ? Math.max(0, p.resonatesCount - 1)
                  : p.resonatesCount + 1,
              }
            : p
        )
      );
      if (isSupabaseConfigured() && profile?.uid) {
        toggleFeedResonate(post.id, profile.uid, post.resonatedByMe, post.resonatesCount).catch(
          () => {}
        );
      }
    }

    // Organic Warmth % Growth (+5%) & Network Pts (+5 PTS) on Resonate
    if (isResonatingNow && post.authorUid !== profile?.uid) {
      const reward = awardNetworkPoints(NETWORK_POINTS_REWARDS.feed_resonate);
      const { node, unlockedMilestone } = boostWarmthForPeer(
        post.authorUid,
        ORGANIC_WARMTH_DELTAS.feed_resonate,
        event.name
      );
      if (unlockedMilestone && node) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        setMatchToast({
          message: `High Frequency Match with ${post.authorName} • Direct Chat Unlocked`,
          connectionId: node.connectionId,
        });
      } else {
        setMatchToast({
          message: reward.toastText,
          connectionId: node?.connectionId ?? '',
        });
      }
    }
  };

  const handlePickPhoto = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return;
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.75,
    });
    if (!res.canceled && res.assets?.[0]?.uri) {
      setDraftPhoto(res.assets[0].uri);
    }
  };

  const handlePublish = async () => {
    if (!draftBody.trim() || !event || !verifiedAttendee || effectiveArchived) return;

    if (!isDemoMode && isSupabaseConfigured() && profile) {
      setPublishing(true);
      try {
        await publishFeedPost({
          event,
          author: profile,
          authorTier: active.tier.id,
          body: draftBody,
          localPhotoUri: draftPhoto,
        });
      } catch (err) {
        Alert.alert('Publish Error', err instanceof Error ? err.message : 'Could not publish.');
        setPublishing(false);
        return;
      } finally {
        setPublishing(false);
      }
    } else {
      const newPost: EventFeedPost = {
        id: `post_${Date.now()}`,
        eventId: event.id,
        authorUid: profile?.uid ?? 'demo_user_01',
        authorName: profile?.displayName ?? 'Beyza Kaya',
        authorTitle: profile?.title ?? 'CS Junior',
        authorCompany: profile?.company ?? 'Nodework',
        authorTier: active.tier.id,
        eventTag: event.name,
        body: draftBody.trim(),
        photoUrl: draftPhoto,
        resonatesCount: 1,
        resonatedByMe: true,
        commentsCount: 0,
        createdAt: Date.now(),
      };
      addDemoFeedPost(event.id, newPost);
    }

    setDraftBody('');
    setDraftPhoto(undefined);
    setComposerOpen(false);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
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
              paddingBottom: showBackButton
                ? layout.screenScrollBottomPadding
                : layout.tabScrollBottomPadding,
              maxWidth: layout.contentMaxWidth,
              width: '100%',
              alignSelf: 'center',
            },
          ]}
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              {showBackButton ? (
                <Pressable
                  onPress={onBack ?? (() => router.back())}
                  style={styles.backBtn}
                  hitSlop={8}
                >
                  <ArrowLeft size={16} color={colors.textPrimary} />
                </Pressable>
              ) : null}
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={typography.telemetryLabel} numberOfLines={1}>
                  {effectiveArchived
                    ? 'ORBIT ARCHIVE // READ-ONLY FEED'
                    : 'EVENT FEED // ATTENDEE ORBIT'}
                </Text>
                <Text
                  style={[typography.h1, { fontSize: layout.h1FontSize }]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.75}
                >
                  {effectiveArchived ? 'Event Archive' : 'Orbit Feed'}
                </Text>
              </View>
            </View>

            {event && verifiedAttendee && !effectiveArchived ? (
              <TelemetryButton
                label="POST"
                onPress={() => setComposerOpen(true)}
                variant="cyan"
                size="sm"
                icon={<Plus size={12} color={active.primaryAccent} />}
              />
            ) : null}
          </View>

          {/* Gate: Not Checked In / Non-Attendee */}
          {!event || !verifiedAttendee ? (
            <GlassBlockCard>
              <View style={styles.gateCard}>
                <View
                  style={[
                    styles.gateIconWrap,
                    { borderColor: active.badgeBorder, backgroundColor: active.primaryGlow },
                  ]}
                >
                  <Lock size={22} color={active.primaryAccent} />
                </View>
                <TelemetryBadge
                  label="ATTENDEE-EXCLUSIVE ORBIT"
                  tone="neutral"
                  icon={<Radio size={10} color={active.steelSlate} />}
                />
                <Text style={typography.h2}>Join an Event to Unlock Feed</Text>
                <Text style={typography.bodyMuted}>
                  Orbit Feed streams are strictly isolated to verified attendees checked into an
                  active event. Check in at Summit Arena to view live updates and post until 23:59.
                </Text>
                <TelemetryButton
                  label="GO TO SUMMIT ARENA"
                  onPress={() => router.push('/(tabs)/arena')}
                  variant="cyan"
                  icon={<Radio size={13} color={active.primaryAccent} />}
                />
              </View>
            </GlassBlockCard>
          ) : (
            <>
              {/* Event Context & Time-Bound Status Banner */}
              {effectiveArchived ? (
                <GlassBlockCard>
                  <View style={styles.statusBanner}>
                    <View style={styles.statusTopRow}>
                      <TelemetryBadge
                        label={`ARCHIVED · ${formatEventDate(event.endsAt)}`}
                        tone="neutral"
                        icon={<Archive size={10} color={active.steelSlate} />}
                      />
                      <TelemetryBadge label={event.code} tone="neutral" />
                    </View>
                    <Text style={typography.h3}>{event.name}</Text>
                    <View style={styles.venueRow}>
                      <MapPin size={12} color={active.steelSlate} />
                      <Text style={typography.telemetryMeta}>{event.venueName}</Text>
                    </View>
                    <View style={styles.archiveNoticeBox}>
                      <Lock size={13} color={active.steelSlate} />
                      <Text style={styles.archiveNoticeText}>
                        Event Orbit Concluded • Viewing Read-Only Feed Archive
                      </Text>
                    </View>
                  </View>
                </GlassBlockCard>
              ) : (
                <GlassBlockCard>
                  <View style={styles.statusBanner}>
                    <View style={styles.statusTopRow}>
                      <TelemetryBadge
                        label="LIVE ORBIT • POSTING OPEN UNTIL 23:59"
                        tone="cyan"
                        icon={<Radio size={10} color={active.primaryAccent} />}
                      />
                      <TelemetryBadge label={event.code} tone="neutral" />
                    </View>
                    <Text style={typography.h3}>{event.name}</Text>
                    <View style={styles.venueRow}>
                      <MapPin size={12} color={active.primaryAccent} />
                      <Text style={typography.telemetryMeta}>{event.venueName}</Text>
                    </View>
                  </View>
                </GlassBlockCard>
              )}

              {/* Empty State */}
              {posts.length === 0 ? (
                <GlassBlockCard>
                  <View style={styles.emptyState}>
                    <Text style={typography.telemetryLabel}>
                      {effectiveArchived ? 'ARCHIVE EMPTY' : 'ORBIT STREAM READY'}
                    </Text>
                    <Text style={typography.bodyMuted}>
                      {effectiveArchived
                        ? 'No posts were shared during this event day.'
                        : 'No updates shared in this event orbit yet. Be the first attendee to post a reflection or session takeaway.'}
                    </Text>
                    {!effectiveArchived ? (
                      <TelemetryButton
                        label="SHARE FIRST UPDATE"
                        onPress={() => setComposerOpen(true)}
                        variant="cyan"
                        size="sm"
                        icon={<Plus size={12} color={active.primaryAccent} />}
                      />
                    ) : null}
                  </View>
                </GlassBlockCard>
              ) : null}

              {/* Event-Scoped Feed Posts */}
              {posts.map((post) => {
                const resolvedConnectionId =
                  post.connectionId ?? connectionByPeerUid.get(post.authorUid);
                const timestampLabel = formatFeedPostTimestamp(post.createdAt, effectiveArchived);

                return (
                  <GlassBlockCard key={post.id}>
                    <View style={styles.postInner}>
                      {/* Author Header — tap to inspect participant node if connected */}
                      <Pressable
                        onPress={() => {
                          if (resolvedConnectionId) {
                            router.push(`/contact/${resolvedConnectionId}`);
                          }
                        }}
                        style={styles.authorRow}
                      >
                        <OrbitalAvatar
                          name={post.authorName}
                          size={42}
                          ringColor={active.glassRim}
                        />
                        <View style={{ flex: 1, gap: 2 }}>
                          <View style={styles.nameRow}>
                            <Text style={typography.planetTitle} numberOfLines={1}>
                              {post.authorName}
                            </Text>
                            <StellarPlanetOrb tierId={post.authorTier} size={22} />
                          </View>
                          <Text style={typography.telemetryMeta} numberOfLines={1}>
                            {[post.authorTitle, post.authorCompany].filter(Boolean).join(' · ')}
                          </Text>
                        </View>
                        <Text style={typography.telemetryLabel}>{timestampLabel}</Text>
                      </Pressable>

                      {post.eventTag ? (
                        <TelemetryBadge
                          label={post.eventTag}
                          tone="neutral"
                          icon={<MapPin size={10} color={active.steelSlate} />}
                        />
                      ) : null}

                      {/* Post Body */}
                      <Text style={typography.body}>{post.body}</Text>

                      {/* Event Photo */}
                      {post.photoUrl ? (
                        <View style={styles.photoFrame}>
                          <Image
                            source={{ uri: post.photoUrl }}
                            style={styles.photo}
                            resizeMode="cover"
                          />
                          <CornerBrackets color={active.glassRim} size={10} inset={6} />
                        </View>
                      ) : null}

                      {/* Engagement Actions */}
                      <View style={styles.actionRow}>
                        <Pressable
                          onPress={() => handleToggleResonate(post)}
                          disabled={effectiveArchived}
                          style={[
                            styles.actionBtn,
                            post.resonatedByMe && {
                              borderColor: active.badgeBorder,
                              backgroundColor: active.primaryGlow,
                            },
                            effectiveArchived && styles.actionBtnReadOnly,
                          ]}
                        >
                          <Sparkles
                            size={13}
                            color={
                              post.resonatedByMe ? active.primaryAccent : colors.textSecondary
                            }
                          />
                          <Text
                            style={[
                              styles.actionText,
                              post.resonatedByMe && { color: active.primaryAccent },
                            ]}
                          >
                            RESONATE ({post.resonatesCount})
                          </Text>
                        </Pressable>

                        <Pressable
                          onPress={() =>
                            Alert.alert(
                              'Peer Reflections',
                              `${post.commentsCount} attendee reflections recorded on this update.`
                            )
                          }
                          style={styles.actionBtn}
                        >
                          <MessageSquare size={13} color={colors.textSecondary} />
                          <Text style={styles.actionText}>{post.commentsCount}</Text>
                        </Pressable>

                        <Pressable
                          onPress={() =>
                            resolvedConnectionId
                              ? router.push(`/chat/${resolvedConnectionId}`)
                              : Alert.alert(
                                  'Link Orbit',
                                  'Use the Connect tab to establish a mutual handshake before starting a 1-on-1 chat.'
                                )
                          }
                          style={styles.actionBtn}
                        >
                          <Orbit size={13} color={active.steelSlate} />
                          <Text style={[styles.actionText, { color: active.steelSlate }]}>
                            {resolvedConnectionId ? 'OPEN CHAT' : 'LINK ORBIT'}
                          </Text>
                        </Pressable>
                      </View>
                    </View>
                  </GlassBlockCard>
                );
              })}
            </>
          )}
        </ScrollView>

        {/* Share Update Modal (Active Event Only) */}
        <TelemetryModal
          visible={composerOpen && !effectiveArchived && Boolean(event) && verifiedAttendee}
          title="Share Orbit Update"
          subtitle={event ? `SCOPED TO ${event.code} • OPEN UNTIL 23:59` : 'EVENT ORBIT'}
          onClose={() => setComposerOpen(false)}
        >
          <TelemetryInput
            label="UPDATE / REFLECTION"
            value={draftBody}
            onChangeText={setDraftBody}
            placeholder="Share a keynote takeaway, booth invite, or reflection with fellow attendees..."
            multiline
            style={{ minHeight: 96, textAlignVertical: 'top' }}
          />
          {draftPhoto ? (
            <View style={styles.photoFrame}>
              <Image source={{ uri: draftPhoto }} style={[styles.photo, { height: 120 }]} />
            </View>
          ) : null}
          <View style={styles.composerBtns}>
            <TelemetryButton
              label={draftPhoto ? 'CHANGE PHOTO' : 'ATTACH PHOTO'}
              onPress={handlePickPhoto}
              variant="carbon"
              size="sm"
              style={{ flex: 1 }}
              icon={<Camera size={12} color={colors.textPrimary} />}
            />
            <TelemetryButton
              label="PUBLISH"
              onPress={handlePublish}
              loading={publishing}
              variant="cyan"
              size="sm"
              style={{ flex: 1 }}
            />
          </View>
        </TelemetryModal>

        <LilacGlassToast
          visible={Boolean(matchToast)}
          message={matchToast?.message ?? ''}
          actionLabel={matchToast?.connectionId ? 'OPEN CHAT' : undefined}
          onAction={
            matchToast?.connectionId
              ? () => router.push(`/chat/${matchToast.connectionId}`)
              : undefined
          }
          durationMs={5000}
          onDismiss={() => setMatchToast(null)}
        />
      </SafeAreaView>
    </CosmosBackdrop>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { paddingTop: spacing.md, gap: spacing.md },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flex: 1 },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.borderPearlescent,
    backgroundColor: 'rgba(28, 37, 54, 0.65)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  gateCard: {
    gap: spacing.md,
    alignItems: 'flex-start',
  },
  gateIconWrap: {
    width: 44,
    height: 44,
    borderRadius: radii.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusBanner: {
    gap: spacing.xs,
  },
  statusTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  venueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  archiveNoticeBox: {
    marginTop: spacing.xs,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: 8,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.borderPearlescent,
    backgroundColor: 'rgba(11, 16, 27, 0.62)',
  },
  archiveNoticeText: {
    fontFamily: fonts.mono,
    fontSize: 11,
    color: colors.textSecondary,
    flex: 1,
  },
  emptyState: {
    gap: spacing.sm,
    alignItems: 'flex-start',
  },
  postInner: { gap: spacing.sm },
  authorRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  photoFrame: {
    borderRadius: radii.md,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.borderPearlescent,
    position: 'relative',
  },
  photo: { width: '100%', height: 185 },
  actionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.xs,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.borderPearlescent,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.borderPearlescent,
    backgroundColor: 'rgba(9, 14, 24, 0.48)',
  },
  actionBtnReadOnly: {
    opacity: 0.72,
  },
  actionText: {
    fontFamily: fonts.mono,
    fontSize: 10,
    letterSpacing: 0.6,
    color: colors.textSecondary,
    fontVariant: ['tabular-nums'],
  },
  composerBtns: { flexDirection: 'row', gap: spacing.sm },
});
