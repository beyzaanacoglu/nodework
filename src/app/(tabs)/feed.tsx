import React, { useEffect, useState } from 'react';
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
  Camera,
  MapPin,
  MessageSquare,
  Orbit,
  Plus,
  Sparkles,
} from 'lucide-react-native';
import { colors, fonts, radii, spacing, typography } from '../../theme/theme';
import {
  CornerBrackets,
  CosmosBackdrop,
  GlassBlockCard,
  OrbitalAvatar,
  TelemetryBadge,
  TelemetryButton,
  TelemetryInput,
  TelemetryModal,
} from '../../components/ui';
import { useAuthStore } from '../../store/useAuthStore';
import { useActiveTheme } from '../../hooks/useActiveTheme';
import { StellarTierId } from '../../constants/stellarTiers';
import { StellarPlanetOrb } from '../../components/stellar';
import { isSupabaseConfigured } from '../../services/supabase';
import {
  publishFeedPost,
  subscribeToFeedPosts,
  toggleFeedResonate,
} from '../../services/feedService';

interface FeedPost {
  id: string;
  authorName: string;
  authorTitle: string;
  authorCompany: string;
  authorTier: StellarTierId;
  connectionId?: string;
  eventTag?: string;
  timestampLabel: string;
  body: string;
  photoUri?: string;
  resonates: number;
  resonatedByMe: boolean;
  commentsCount: number;
}

const INITIAL_FEED: FeedPost[] = [
  {
    id: 'post_1',
    authorName: 'Selin Arslan',
    authorTitle: 'CEO & Co-Founder',
    authorCompany: 'Aether Robotics',
    authorTier: 'blue_white_giant',
    connectionId: 'demo_conn_1',
    eventTag: 'Istanbul Tech & Founders Summit 2026',
    timestampLabel: '18M AGO',
    body: 'Just wrapped our keynote on autonomous edge robotics at Zorlu PSM. Met incredible student builders in the lobby — love seeing authentic face-to-face connections replace cold LinkedIn spam.',
    photoUri: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=900&q=80',
    resonates: 42,
    resonatedByMe: false,
    commentsCount: 7,
  },
  {
    id: 'post_2',
    authorName: 'Mert Yıldız',
    authorTitle: 'CTO',
    authorCompany: 'OrbitPay',
    authorTier: 'white_star',
    connectionId: 'demo_conn_3',
    eventTag: 'FinTech Founders Night · Levent',
    timestampLabel: '2H AGO',
    body: 'Opening 3 summer mobile engineering internships for juniors building real production React Native apps. Ping me via Direct Chat with your verified Nodework payload.',
    resonates: 29,
    resonatedByMe: true,
    commentsCount: 11,
  },
  {
    id: 'post_3',
    authorName: 'Zeynep Kurt',
    authorTitle: 'Founder',
    authorCompany: 'Vela AI',
    authorTier: 'white_star',
    connectionId: 'demo_conn_6',
    eventTag: 'AI Builders Hackathon · Teknopark',
    timestampLabel: '5H AGO',
    body: 'Shipped our OCR business card pipeline prototype in 14 hours. Huge thanks to everyone who checked in and stress-tested our live leaderboard!',
    photoUri: 'https://images.unsplash.com/photo-1515187029135-18ee286d815b?w=900&q=80',
    resonates: 36,
    resonatedByMe: false,
    commentsCount: 5,
  },
];

export default function NetworkFeedScreen() {
  const router = useRouter();
  const profile = useAuthStore((s) => s.profile);
  const isDemoMode = useAuthStore((s) => s.isDemoMode);
  const active = useActiveTheme();

  const [posts, setPosts] = useState<FeedPost[]>(INITIAL_FEED);
  const [composerOpen, setComposerOpen] = useState(false);
  const [draftBody, setDraftBody] = useState('');
  const [draftEvent, setDraftEvent] = useState('');
  const [draftPhoto, setDraftPhoto] = useState<string | undefined>(undefined);

  useEffect(() => {
    if (isDemoMode || !isSupabaseConfigured()) return;
    return subscribeToFeedPosts(profile?.uid, (livePosts) => {
      if (livePosts.length > 0) {
        setPosts(
          livePosts.map((p) => ({
            id: p.id,
            authorName: p.authorName,
            authorTitle: p.authorTitle,
            authorCompany: p.authorCompany,
            authorTier: p.authorTier,
            eventTag: p.eventTag,
            timestampLabel: new Date(p.createdAt).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            }),
            body: p.body,
            photoUri: p.photoUrl,
            resonates: p.resonatesCount,
            resonatedByMe: p.resonatedByMe,
            commentsCount: p.commentsCount,
          }))
        );
      }
    });
  }, [isDemoMode, profile?.uid]);

  const toggleResonate = (postId: string) => {
    Haptics.selectionAsync().catch(() => {});
    const target = posts.find((p) => p.id === postId);
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? {
              ...p,
              resonatedByMe: !p.resonatedByMe,
              resonates: p.resonatedByMe ? p.resonates - 1 : p.resonates + 1,
            }
          : p
      )
    );
    if (!isDemoMode && isSupabaseConfigured() && profile?.uid && target) {
      toggleFeedResonate(postId, profile.uid, target.resonatedByMe, target.resonates).catch(
        () => {}
      );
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
    if (!draftBody.trim()) return;
    if (!isDemoMode && isSupabaseConfigured() && profile) {
      try {
        await publishFeedPost({
          author: profile,
          authorTier: active.tier.id,
          body: draftBody,
          eventTag: draftEvent,
          localPhotoUri: draftPhoto,
        });
      } catch (err) {
        Alert.alert('Publish Error', err instanceof Error ? err.message : 'Could not publish.');
        return;
      }
    } else {
      const newPost: FeedPost = {
        id: `post_${Date.now()}`,
        authorName: profile?.displayName ?? 'Beyza Kaya',
        authorTitle: profile?.title ?? 'CS Junior',
        authorCompany: profile?.company ?? 'Nodework',
        authorTier: active.tier.id,
        eventTag: draftEvent.trim() || undefined,
        timestampLabel: 'JUST NOW',
        body: draftBody.trim(),
        photoUri: draftPhoto,
        resonates: 1,
        resonatedByMe: true,
        commentsCount: 0,
      };
      setPosts((prev) => [newPost, ...prev]);
    }
    setDraftBody('');
    setDraftEvent('');
    setDraftPhoto(undefined);
    setComposerOpen(false);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  };

  return (
    <CosmosBackdrop>
      <SafeAreaView style={styles.safe} edges={['top']}>
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          {/* Header */}
          <View style={styles.header}>
            <View>
              <Text style={typography.telemetryLabel}>NETWORK FEED // ORBIT STREAM</Text>
              <Text style={typography.h1}>Orbit Feed</Text>
            </View>
            <TelemetryButton
              label="POST"
              onPress={() => setComposerOpen(true)}
              variant="cyan"
              size="sm"
              icon={<Plus size={12} color={active.primaryAccent} />}
            />
          </View>

          {/* Feed Posts in 3D Architectural Glass-Block Cards */}
          {posts.map((post) => (
            <GlassBlockCard key={post.id}>
              <View style={styles.postInner}>
                {/* Author Header */}
                <View style={styles.authorRow}>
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
                      {post.authorTitle} · {post.authorCompany}
                    </Text>
                  </View>
                  <Text style={typography.telemetryLabel}>{post.timestampLabel}</Text>
                </View>

                {post.eventTag ? (
                  <TelemetryBadge
                    label={post.eventTag}
                    tone="neutral"
                    icon={<MapPin size={10} color={active.steelSlate} />}
                  />
                ) : null}

                {/* Post Body */}
                <Text style={typography.body}>{post.body}</Text>

                {/* Conference / Event Photo with Subtle Corner Framing */}
                {post.photoUri ? (
                  <View style={styles.photoFrame}>
                    <Image source={{ uri: post.photoUri }} style={styles.photo} resizeMode="cover" />
                    <CornerBrackets color={active.glassRim} size={10} inset={6} />
                  </View>
                ) : null}

                {/* Minimalist Engagement Actions: Resonate, Comment, Link Orbit */}
                <View style={styles.actionRow}>
                  <Pressable
                    onPress={() => toggleResonate(post.id)}
                    style={[
                      styles.actionBtn,
                      post.resonatedByMe && {
                        borderColor: active.badgeBorder,
                        backgroundColor: active.primaryGlow,
                      },
                    ]}
                  >
                    <Sparkles
                      size={13}
                      color={post.resonatedByMe ? active.primaryAccent : colors.textSecondary}
                    />
                    <Text
                      style={[
                        styles.actionText,
                        post.resonatedByMe && { color: active.primaryAccent },
                      ]}
                    >
                      RESONATE ({post.resonates})
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={() =>
                      Alert.alert('Comments', `${post.commentsCount} peer reflections on this update.`)
                    }
                    style={styles.actionBtn}
                  >
                    <MessageSquare size={13} color={colors.textSecondary} />
                    <Text style={styles.actionText}>{post.commentsCount}</Text>
                  </Pressable>

                  <Pressable
                    onPress={() =>
                      post.connectionId
                        ? router.push(`/chat/${post.connectionId}`)
                        : Alert.alert('Link Orbit', 'Use Connect tab to establish a mutual handshake.')
                    }
                    style={styles.actionBtn}
                  >
                    <Orbit size={13} color={active.steelSlate} />
                    <Text style={[styles.actionText, { color: active.steelSlate }]}>
                      LINK ORBIT
                    </Text>
                  </Pressable>
                </View>
              </View>
            </GlassBlockCard>
          ))}
        </ScrollView>

        {/* Share Update Modal */}
        <TelemetryModal
          visible={composerOpen}
          title="Share Orbit Update"
          subtitle="BROADCAST TO YOUR VERIFIED CONSTELLATION"
          onClose={() => setComposerOpen(false)}
        >
          <TelemetryInput
            label="UPDATE / REFLECTION"
            value={draftBody}
            onChangeText={setDraftBody}
            placeholder="Share a conference takeaway, project launch, or meetup invite..."
            multiline
            style={{ minHeight: 90, textAlignVertical: 'top' }}
          />
          <TelemetryInput
            label="EVENT TAG (OPTIONAL)"
            value={draftEvent}
            onChangeText={setDraftEvent}
            placeholder="Istanbul Tech Summit 2026"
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
              variant="cyan"
              size="sm"
              style={{ flex: 1 }}
            />
          </View>
        </TelemetryModal>
      </SafeAreaView>
    </CosmosBackdrop>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxl },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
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
  actionText: {
    fontFamily: fonts.mono,
    fontSize: 10,
    letterSpacing: 0.6,
    color: colors.textSecondary,
    fontVariant: ['tabular-nums'],
  },
  composerBtns: { flexDirection: 'row', gap: spacing.sm },
});
