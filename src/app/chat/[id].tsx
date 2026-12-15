import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import * as Haptics from 'expo-haptics';
import {
  ArrowLeft,
  BadgeCheck,
  Camera,
  Check,
  Copy,
  ExternalLink,
  Mail,
  MapPin,
  Phone,
  Send,
  ShieldCheck,
} from 'lucide-react-native';
import { colors, fonts, radii, spacing, typography } from '../../theme/theme';
import {
  CosmosBackdrop,
  GlassBlockCard,
  LilacGlassToast,
  OrbitalAvatar,
  TelemetryBadge,
} from '../../components/ui';
import { CelestialStarVisual } from '../../components/CelestialStarVisual';
import { useNetworkStore } from '../../store/useNetworkStore';
import { useAuthStore } from '../../store/useAuthStore';
import { useActiveTheme } from '../../hooks/useActiveTheme';
import { useResponsiveLayout } from '../../hooks/useResponsiveLayout';
import { openLinkedInProfile } from '../../services/notificationService';
import { isSupabaseConfigured } from '../../services/supabase';
import { sendDirectMessage, subscribeToDirectMessages } from '../../services/chatService';
import { loadDemoChatMessages, saveDemoChatMessages } from '../../utils/demoPersistence';
import { formatProvenanceBadge } from '../../utils/qrParser';
import { ORGANIC_WARMTH_DELTAS } from '../../utils/warmthAndPoints';
import { triggerExchangeId } from '../../utils/exchangeId';
import { classifySeniority } from '../../services/eventArenaService';

interface ContactPayload {
  fullName: string;
  title?: string;
  company?: string;
  phone?: string;
  email: string;
  linkedinUrl?: string;
  eventMetContext: string;
  tierNumber?: 1 | 2 | 3 | 4 | 5;
  handshakeStatus?: 'sent' | 'verified';
}

interface ChatMessage {
  id: string;
  sender: 'me' | 'peer';
  text?: string;
  photoUri?: string;
  contactPayload?: ContactPayload;
  createdAt: number;
  timestamp: string;
  animateIn?: boolean;
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function formatMessageTime(createdAt: number): string {
  return new Date(createdAt).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

function peerSeniorityToTier(title?: string): 1 | 2 | 3 | 4 | 5 {
  const s = classifySeniority(title);
  if (s === 'c_level') return 4;
  if (s === 'leadership') return 3;
  if (s === 'senior') return 3;
  return 2;
}

// ============================================================================
// Animated Three-Dot Peer Typing Bubble
// ============================================================================

function PeerTypingBubble({ peerName }: { peerName: string }) {
  const dot1 = useRef(new Animated.Value(0)).current;
  const dot2 = useRef(new Animated.Value(0)).current;
  const dot3 = useRef(new Animated.Value(0)).current;
  const fade = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fade, {
      toValue: 1,
      duration: 220,
      useNativeDriver: true,
    }).start();

    const makePulse = (val: Animated.Value, delay: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(val, {
            toValue: 1,
            duration: 280,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(val, {
            toValue: 0,
            duration: 280,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ])
      );

    const a1 = makePulse(dot1, 0);
    const a2 = makePulse(dot2, 140);
    const a3 = makePulse(dot3, 280);
    a1.start();
    a2.start();
    a3.start();

    return () => {
      a1.stop();
      a2.stop();
      a3.stop();
    };
  }, [dot1, dot2, dot3, fade]);

  const firstName = peerName.split(' ')[0] || peerName;

  return (
    <Animated.View style={[styles.msgWrap, styles.alignLeft, { opacity: fade }]}>
      <View style={styles.typingBubble}>
        <View style={styles.typingDotsRow}>
          {[dot1, dot2, dot3].map((anim, idx) => (
            <Animated.View
              key={idx}
              style={[
                styles.typingDot,
                {
                  opacity: anim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.35, 1],
                  }),
                  transform: [
                    {
                      translateY: anim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0, -3.5],
                      }),
                    },
                  ],
                },
              ]}
            />
          ))}
        </View>
        <Text style={styles.typingLabel}>{firstName} is sharing verified ID...</Text>
      </View>
    </Animated.View>
  );
}

// ============================================================================
// Animated Verified Node ID Payload Card
// ============================================================================

interface AnimatedIdCardProps {
  msg: ChatMessage;
  isMe: boolean;
  rimColor: string;
  primaryAccent: string;
  steelSlate: string;
  copiedKey: string | null;
  onCopy: (key: string, label: string, value: string) => void;
}

function AnimatedIdPayloadCard({
  msg,
  isMe,
  rimColor,
  primaryAccent,
  steelSlate,
  copiedKey,
  onCopy,
}: AnimatedIdCardProps) {
  const p = msg.contactPayload!;
  const isVerifiedPeer = !isMe && p.handshakeStatus === 'verified';
  const scaleAnim = useRef(new Animated.Value(msg.animateIn ? 0.88 : 1)).current;
  const slideAnim = useRef(new Animated.Value(msg.animateIn ? 18 : 0)).current;
  const opacityAnim = useRef(new Animated.Value(msg.animateIn ? 0 : 1)).current;
  const glowAnim = useRef(new Animated.Value(msg.animateIn && isVerifiedPeer ? 1 : 0)).current;

  useEffect(() => {
    if (!msg.animateIn) return;
    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 7,
        tension: 70,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 280,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: 240,
        useNativeDriver: true,
      }),
    ]).start();

    if (isVerifiedPeer) {
      Animated.sequence([
        Animated.timing(glowAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: false,
        }),
        Animated.timing(glowAnim, {
          toValue: 0.25,
          duration: 900,
          easing: Easing.out(Easing.quad),
          useNativeDriver: false,
        }),
      ]).start();
    }
  }, [msg.animateIn, isVerifiedPeer, scaleAnim, slideAnim, opacityAnim, glowAnim]);

  const cardRim = isVerifiedPeer
    ? 'rgba(110, 231, 183, 0.62)'
    : isMe
      ? 'rgba(192, 132, 252, 0.52)'
      : rimColor;

  const badgeLabel = isVerifiedPeer
    ? 'BILATERAL ID VERIFIED ✓'
    : isMe && p.handshakeStatus === 'sent'
      ? 'BILATERAL HANDSHAKE SENT'
      : 'VERIFIED NODE ID';

  return (
    <Animated.View
      style={[
        styles.msgWrap,
        isMe ? styles.alignRight : styles.alignLeft,
        {
          opacity: opacityAnim,
          transform: [{ translateY: slideAnim }, { scale: scaleAnim }],
        },
      ]}
    >
      <GlassBlockCard
        rimColor={cardRim}
        style={[
          { width: '92%' },
          isVerifiedPeer && styles.verifiedPeerGlow,
        ]}
      >
        <View style={{ gap: spacing.sm }}>
          <View style={styles.payloadHeader}>
            <TelemetryBadge
              label={badgeLabel}
              tone="cyan"
              icon={
                <BadgeCheck
                  size={10}
                  color={isVerifiedPeer ? colors.nodeSelected : primaryAccent}
                />
              }
            />
            <Text style={typography.telemetryLabel}>{msg.timestamp}</Text>
          </View>

          <View style={styles.payloadIdentityRow}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={typography.h3} numberOfLines={1}>
                {p.fullName}
              </Text>
              <Text style={typography.telemetryMeta} numberOfLines={1}>
                {[p.title, p.company].filter(Boolean).join(' · ') || 'Nodework Member'}
              </Text>
            </View>
            {p.tierNumber ? <CelestialStarVisual tier={p.tierNumber} size={24} /> : null}
          </View>

          {/* 1-Tap Copyable Phone */}
          {p.phone ? (
            <Pressable
              onPress={() => onCopy(`${msg.id}_phone`, 'Phone', p.phone!)}
              style={styles.payloadRow}
            >
              <Phone size={12} color={primaryAccent} />
              <Text style={[typography.telemetryMeta, { flex: 1, color: colors.textPrimary }]}>
                {p.phone}
              </Text>
              {copiedKey === `${msg.id}_phone` ? (
                <Check size={12} color={colors.nodeSelected} />
              ) : (
                <Copy size={12} color={colors.textSecondary} />
              )}
            </Pressable>
          ) : null}

          {/* 1-Tap Copyable Email */}
          {p.email ? (
            <Pressable
              onPress={() => onCopy(`${msg.id}_email`, 'Email', p.email)}
              style={styles.payloadRow}
            >
              <Mail size={12} color={primaryAccent} />
              <Text
                style={[typography.telemetryMeta, { flex: 1, color: colors.textPrimary }]}
                numberOfLines={1}
              >
                {p.email}
              </Text>
              {copiedKey === `${msg.id}_email` ? (
                <Check size={12} color={colors.nodeSelected} />
              ) : (
                <Copy size={12} color={colors.textSecondary} />
              )}
            </Pressable>
          ) : null}

          {/* 1-Tap LinkedIn / Portfolio */}
          {p.linkedinUrl ? (
            <Pressable
              onPress={() => openLinkedInProfile(p.linkedinUrl, p.fullName)}
              style={styles.payloadRow}
            >
              <ExternalLink size={12} color={steelSlate} />
              <Text
                style={[typography.telemetryMeta, { flex: 1, color: steelSlate }]}
                numberOfLines={1}
              >
                {p.linkedinUrl}
              </Text>
            </Pressable>
          ) : null}

          {/* Event Met Context */}
          <View style={styles.metContextRow}>
            <MapPin size={11} color={colors.textSecondary} />
            <Text style={[typography.telemetryMeta, { flex: 1 }]} numberOfLines={1}>
              MET: {p.eventMetContext}
            </Text>
          </View>
        </View>
      </GlassBlockCard>
    </Animated.View>
  );
}

// ============================================================================
// Direct Chat Screen
// ============================================================================

export default function DirectChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const profile = useAuthStore((s) => s.profile);
  const isDemoMode = useAuthStore((s) => s.isDemoMode);
  const allNodes = useNetworkStore((s) => s.allNodes);
  const boostWarmthForPeer = useNetworkStore((s) => s.boostWarmthForPeer);
  const active = useActiveTheme();
  const layout = useResponsiveLayout();

  const scrollViewRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const replyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const node = useMemo(
    () => allNodes.find((n) => n.connectionId === id) ?? allNodes[0] ?? null,
    [allNodes, id]
  );

  const isSupabaseUuidConn = Boolean(node && UUID_REGEX.test(node.connectionId));

  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    if (!node || !isDemoMode) return [];
    const now = Date.now();
    const firstMsgTime = now - 5 * 60 * 1000;
    const replyMsgTime = now - 2 * 60 * 1000;

    return [
      {
        id: 'm1',
        sender: 'peer',
        text: `Great meeting you at ${node.connection.meetingContext || 'the event'}! Feel free to share your verified ID anytime.`,
        createdAt: firstMsgTime,
        timestamp: formatMessageTime(firstMsgTime),
      },
      {
        id: 'm2',
        sender: 'me',
        text: 'Awesome connecting! Let us stay in touch here.',
        createdAt: replyMsgTime,
        timestamp: formatMessageTime(replyMsgTime),
      },
    ];
  });

  const [draft, setDraft] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [peerTyping, setPeerTyping] = useState(false);
  const [exchangingId, setExchangingId] = useState(false);
  const [exchangeToast, setExchangeToast] = useState<string | null>(null);

  // Clean up bilateral exchange timers on unmount
  useEffect(() => {
    return () => {
      if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
      if (replyTimerRef.current) clearTimeout(replyTimerRef.current);
    };
  }, []);

  // Subscribe to live Supabase direct_messages only for real UUID connections
  useEffect(() => {
    if (isDemoMode || !isSupabaseConfigured() || !isSupabaseUuidConn || !node || !profile?.uid) {
      return;
    }
    return subscribeToDirectMessages(node.connectionId, (live) => {
      if (live.length === 0) return;
      setMessages(
        live.map((m) => ({
          id: m.id,
          sender: m.senderUid === profile.uid ? 'me' : 'peer',
          text: m.text,
          photoUri: m.photoUrl,
          contactPayload: m.contactPayload,
          createdAt: m.createdAt,
          timestamp: formatMessageTime(m.createdAt),
        }))
      );
    });
  }, [isDemoMode, isSupabaseUuidConn, node, profile?.uid]);

  // Hydrate persisted local chat messages (works for Demo Mode & external QR contacts)
  useEffect(() => {
    if (!node?.connectionId) return;
    if (!isDemoMode && isSupabaseUuidConn) return;
    let cancelled = false;
    loadDemoChatMessages<ChatMessage>(node.connectionId)
      .then((saved) => {
        if (!cancelled && saved && saved.length > 0) {
          setMessages(saved.map((m) => ({ ...m, animateIn: false })));
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [isDemoMode, isSupabaseUuidConn, node?.connectionId]);

  // Auto-scroll to latest message or typing bubble
  useEffect(() => {
    const timer = setTimeout(() => {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    }, 60);
    return () => clearTimeout(timer);
  }, [messages.length, peerTyping]);

  const appendLocalMessage = (msg: ChatMessage, warmthDelta = 0) => {
    setMessages((prev) => {
      const next = [...prev, msg];
      if (node?.connectionId) {
        saveDemoChatMessages(node.connectionId, next).catch(() => {});
      }
      return next;
    });
    if (warmthDelta > 0 && node?.peer.uid) {
      boostWarmthForPeer(node.peer.uid, warmthDelta);
    }
  };

  const sortedMessages = useMemo(
    () => [...messages].sort((a, b) => a.createdAt - b.createdAt),
    [messages]
  );

  const handleCopyField = (key: string, label: string, value: string) => {
    Haptics.selectionAsync().catch(() => {});
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1600);
    if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(value).catch(() => {});
    }
    setExchangeToast(`Copied ${label}: ${value}`);
  };

  const handleSendText = async () => {
    const text = draft.trim();
    if (!text) return;
    setDraft('');
    Haptics.selectionAsync().catch(() => {});

    const createdAt = Date.now();
    // 1. Optimistic immediate append so screen never stays blank
    appendLocalMessage(
      {
        id: `msg_${createdAt}`,
        sender: 'me',
        text,
        createdAt,
        timestamp: formatMessageTime(createdAt),
      },
      ORGANIC_WARMTH_DELTAS.direct_chat
    );

    // 2. Non-blocking Supabase sync for real UUID connections
    if (!isDemoMode && isSupabaseConfigured() && isSupabaseUuidConn && node && profile?.uid) {
      try {
        await sendDirectMessage({
          connectionId: node.connectionId,
          senderUid: profile.uid,
          text,
        });
      } catch (err) {
        console.warn('[DirectChat] Supabase text message sync skipped:', err);
      }
    }
  };

  const handleBilateralShareId = async () => {
    if (!profile || exchangingId) return;
    setExchangingId(true);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});

    const myPayload: ContactPayload = {
      fullName: profile.displayName,
      title: profile.title,
      company: profile.company,
      phone: profile.phone || undefined,
      email: profile.email,
      linkedinUrl: profile.linkedinUrl,
      eventMetContext:
        node?.connection.metAtEventTitle ||
        node?.connection.meetingContext ||
        'Nodework Verified Orbit',
      tierNumber: active.tier.tierNumber,
      handshakeStatus: 'sent',
    };

    // Step 1 (0ms): User's Verified ID Card animates in on the right
    const sentAt = Date.now();
    appendLocalMessage({
      id: `payload_me_${sentAt}`,
      sender: 'me',
      contactPayload: myPayload,
      createdAt: sentAt,
      timestamp: formatMessageTime(sentAt),
      animateIn: true,
    });

    if (!isDemoMode && isSupabaseConfigured() && isSupabaseUuidConn && node) {
      try {
        await sendDirectMessage({
          connectionId: node.connectionId,
          senderUid: profile.uid,
          contactPayload: myPayload,
        });
      } catch (err) {
        console.warn('[DirectChat] Supabase payload sync skipped:', err);
      }
    }

    // Step 2 (600ms): Animated 3-dot peer typing indicator on the left
    typingTimerRef.current = setTimeout(() => {
      setPeerTyping(true);
    }, 600);

    // Step 3 (1400ms total): Peer's Verified ID Card drops in + Warmth Boost (+15%) + Timeline log
    replyTimerRef.current = setTimeout(async () => {
      setPeerTyping(false);

      if (node) {
        const receivedAt = Date.now();
        const peerPayload: ContactPayload = {
          fullName: node.peer.displayName,
          title: node.peer.title || 'Verified Member',
          company: node.peer.company,
          phone: node.peer.phone || undefined,
          email:
            node.peer.email ||
            `${node.peer.displayName.toLowerCase().replace(/[^a-z0-9]/g, '.')}@nodework.app`,
          linkedinUrl: node.peer.linkedinUrl,
          eventMetContext:
            node.connection.metAtEventTitle ||
            node.connection.meetingLocation?.formattedAddress ||
            node.connection.meetingContext ||
            'Bilateral Handshake',
          tierNumber: peerSeniorityToTier(node.peer.title),
          handshakeStatus: 'verified',
        };

        appendLocalMessage(
          {
            id: `payload_peer_${receivedAt}`,
            sender: 'peer',
            contactPayload: peerPayload,
            createdAt: receivedAt,
            timestamp: formatMessageTime(receivedAt),
            animateIn: true,
          },
          15
        );

        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        const res = await triggerExchangeId({ peerNode: node, skipNativeShare: true });
        setExchangeToast(
          res.pointsAwarded > 0
            ? `Bilateral ID Verified ✓ · +${res.pointsAwarded} PTS & +15% Warmth`
            : 'Bilateral ID Verified ✓ · +15% Warmth'
        );
      }

      setExchangingId(false);
    }, 1400);
  };

  const handleSendPhoto = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return;
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.7,
    });
    if (res.canceled || !res.assets?.[0]?.uri) return;

    const photoUri = res.assets[0].uri;
    const createdAt = Date.now();
    appendLocalMessage(
      {
        id: `photo_${createdAt}`,
        sender: 'me',
        photoUri,
        createdAt,
        timestamp: formatMessageTime(createdAt),
      },
      ORGANIC_WARMTH_DELTAS.direct_chat
    );

    if (!isDemoMode && isSupabaseConfigured() && isSupabaseUuidConn && node && profile?.uid) {
      try {
        await sendDirectMessage({
          connectionId: node.connectionId,
          senderUid: profile.uid,
          localPhotoUri: photoUri,
        });
      } catch (err) {
        console.warn('[DirectChat] Supabase photo sync skipped:', err);
      }
    }
  };

  return (
    <CosmosBackdrop>
      <SafeAreaView style={styles.safe} edges={['top', 'bottom', 'left', 'right']}>
        {/* Top Chat Header */}
        <View style={[styles.header, { paddingTop: layout.topHeaderPadding }]}>
          <Pressable onPress={() => router.back()} style={styles.iconBtn}>
            <ArrowLeft size={16} color={colors.textPrimary} />
          </Pressable>
          <OrbitalAvatar
            name={node?.peer.displayName ?? 'Peer'}
            photoUrl={node?.peer.photoUrl}
            size={38}
            ringColor={active.glassRim}
          />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text
              style={typography.planetTitle}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.75}
            >
              {node?.peer.displayName ?? 'Direct Orbit Chat'}
            </Text>
            <Text style={typography.telemetryMeta} numberOfLines={1}>
              {node ? `${node.warmthScore}% WARMTH · ${node.peer.title || 'Node'}` : 'Verified Node'}
            </Text>
          </View>
        </View>

        {/* Meeting Provenance Telemetry Strip */}
        {node ? (
          <View style={styles.provenanceBar}>
            <ShieldCheck size={11} color={active.primaryAccent} />
            <Text
              style={[typography.telemetryLabel, { color: active.primaryAccent, flexShrink: 1 }]}
              numberOfLines={1}
            >
              {formatProvenanceBadge(node.connection)}
            </Text>
          </View>
        ) : null}

        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            ref={scrollViewRef}
            contentContainerStyle={[
              styles.thread,
              {
                paddingHorizontal: layout.horizontalPadding,
                maxWidth: layout.contentMaxWidth,
                width: '100%',
                alignSelf: 'center',
              },
            ]}
            showsVerticalScrollIndicator={false}
            onContentSizeChange={() => scrollViewRef.current?.scrollToEnd({ animated: true })}
          >
            {sortedMessages.length === 0 && !peerTyping ? (
              <View style={styles.emptyChatBox}>
                <BadgeCheck size={20} color="#D8B4FE" />
                <Text style={typography.h3}>Start Bilateral Orbit</Text>
                <Text style={[typography.bodyMuted, { textAlign: 'center' }]}>
                  Send a message or tap SHARE ID below to exchange verified contact cards with{' '}
                  {node?.peer.displayName ?? 'this node'}.
                </Text>
              </View>
            ) : null}

            {sortedMessages.map((msg) => {
              const isMe = msg.sender === 'me';

              if (msg.contactPayload) {
                return (
                  <AnimatedIdPayloadCard
                    key={msg.id}
                    msg={msg}
                    isMe={isMe}
                    rimColor={active.glassRim}
                    primaryAccent={active.primaryAccent}
                    steelSlate={active.steelSlate}
                    copiedKey={copiedKey}
                    onCopy={handleCopyField}
                  />
                );
              }

              return (
                <View
                  key={msg.id}
                  style={[styles.msgWrap, isMe ? styles.alignRight : styles.alignLeft]}
                >
                  <View
                    style={[
                      styles.bubble,
                      isMe
                        ? {
                            backgroundColor: active.primaryGlow,
                            borderColor: active.badgeBorder,
                          }
                        : {
                            backgroundColor: active.glassFill,
                            borderColor: colors.borderPearlescent,
                          },
                    ]}
                  >
                    {msg.photoUri ? (
                      <Image source={{ uri: msg.photoUri }} style={styles.chatPhoto} />
                    ) : null}
                    {msg.text ? <Text style={typography.body}>{msg.text}</Text> : null}
                    <Text
                      style={[typography.telemetryLabel, { alignSelf: 'flex-end', marginTop: 4 }]}
                    >
                      {msg.timestamp}
                    </Text>
                  </View>
                </View>
              );
            })}

            {peerTyping && node ? <PeerTypingBubble peerName={node.peer.displayName} /> : null}
          </ScrollView>

          {/* Bottom Composer Bar with Prominent SHARE ID Pill */}
          <View
            style={[
              styles.composer,
              {
                paddingHorizontal: layout.horizontalPadding,
                maxWidth: layout.contentMaxWidth,
                width: '100%',
                alignSelf: 'center',
              },
            ]}
          >
            <Pressable
              onPress={handleSendPhoto}
              style={styles.iconBtn}
              accessibilityLabel="Attach photo"
            >
              <Camera size={16} color={colors.textSecondary} />
            </Pressable>

            <Pressable
              onPress={handleBilateralShareId}
              disabled={exchangingId}
              style={({ pressed }) => [
                styles.shareIdPill,
                pressed && { opacity: 0.78 },
                exchangingId && { opacity: 0.55 },
              ]}
              accessibilityRole="button"
              accessibilityLabel="Share Verified ID"
            >
              <BadgeCheck size={14} color="#D8B4FE" />
              <Text style={styles.shareIdPillText} numberOfLines={1}>
                {exchangingId ? 'SHARING...' : 'SHARE ID'}
              </Text>
            </Pressable>

            <TextInput
              value={draft}
              onChangeText={setDraft}
              placeholder="Write a message..."
              placeholderTextColor={colors.textSecondary}
              style={styles.input}
              onSubmitEditing={handleSendText}
              returnKeyType="send"
            />

            <Pressable
              onPress={handleSendText}
              style={[
                styles.sendBtn,
                { borderColor: active.badgeBorder, backgroundColor: active.primaryGlow },
              ]}
              accessibilityRole="button"
              accessibilityLabel="Send message"
            >
              <Send size={15} color={active.primaryAccent} />
            </Pressable>
          </View>
        </KeyboardAvoidingView>

        <LilacGlassToast
          visible={Boolean(exchangeToast)}
          message={exchangeToast ?? ''}
          durationMs={4000}
          onDismiss={() => setExchangeToast(null)}
        />
      </SafeAreaView>
    </CosmosBackdrop>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderPearlescent,
    backgroundColor: 'rgba(9, 14, 24, 0.72)',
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
  shareIdPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 36,
    paddingHorizontal: 10,
    borderRadius: radii.sm,
    borderWidth: 1.2,
    borderColor: 'rgba(192, 132, 252, 0.58)',
    backgroundColor: 'rgba(168, 85, 247, 0.18)',
  },
  shareIdPillText: {
    fontFamily: fonts.mono,
    fontSize: 10,
    letterSpacing: 0.7,
    color: '#EDE9FE',
  },
  provenanceBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderPearlescent,
    backgroundColor: 'rgba(19, 27, 46, 0.55)',
  },
  thread: { paddingTop: spacing.md, gap: spacing.md, paddingBottom: spacing.xl },
  emptyChatBox: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs + 2,
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.borderPearlescent,
    backgroundColor: 'rgba(19, 27, 46, 0.45)',
  },
  msgWrap: { width: '100%' },
  alignLeft: { alignItems: 'flex-start' },
  alignRight: { alignItems: 'flex-end' },
  bubble: {
    maxWidth: '82%',
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  chatPhoto: { width: 210, height: 150, borderRadius: radii.sm, marginBottom: 6 },
  payloadHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  payloadIdentityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  verifiedPeerGlow: {
    shadowColor: '#6EE7B7',
    shadowOpacity: 0.28,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  payloadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 8,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.borderPearlescent,
    backgroundColor: 'rgba(9, 14, 24, 0.55)',
  },
  metContextRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingTop: 4,
    borderTopWidth: 1,
    borderTopColor: colors.borderPearlescent,
  },
  typingBubble: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(192, 132, 252, 0.42)',
    backgroundColor: 'rgba(30, 26, 48, 0.78)',
  },
  typingDotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  typingDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#D8B4FE',
  },
  typingLabel: {
    fontFamily: fonts.mono,
    fontSize: 11,
    color: '#EDE9FE',
  },
  composer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.borderPearlescent,
    backgroundColor: 'rgba(9, 14, 24, 0.85)',
  },
  input: {
    flex: 1,
    minWidth: 0,
    backgroundColor: 'rgba(19, 27, 46, 0.85)',
    borderWidth: 1,
    borderColor: colors.borderPearlescent,
    borderRadius: radii.md,
    paddingHorizontal: spacing.sm + 4,
    paddingVertical: 9,
    color: colors.textPrimary,
    fontFamily: fonts.mono,
    fontSize: 13,
  },
  sendBtn: {
    width: 38,
    height: 38,
    borderRadius: radii.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
