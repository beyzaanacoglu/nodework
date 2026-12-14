import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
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
  Camera,
  Check,
  Contact,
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

interface ContactPayload {
  fullName: string;
  title?: string;
  company?: string;
  phone?: string;
  email: string;
  linkedinUrl?: string;
  eventMetContext: string;
}

interface ChatMessage {
  id: string;
  sender: 'me' | 'peer';
  text?: string;
  photoUri?: string;
  contactPayload?: ContactPayload;
  createdAt: number;
  timestamp: string;
}

function formatMessageTime(createdAt: number): string {
  return new Date(createdAt).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

export default function DirectChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const profile = useAuthStore((s) => s.profile);
  const isDemoMode = useAuthStore((s) => s.isDemoMode);
  const allNodes = useNetworkStore((s) => s.allNodes);
  const boostWarmthForPeer = useNetworkStore((s) => s.boostWarmthForPeer);
  const active = useActiveTheme();
  const layout = useResponsiveLayout();

  const node = useMemo(
    () => allNodes.find((n) => n.connectionId === id) ?? allNodes[0] ?? null,
    [allNodes, id]
  );

  useEffect(() => {
    if (isDemoMode || !isSupabaseConfigured() || !node || !profile?.uid) return;
    return subscribeToDirectMessages(node.connectionId, (live) => {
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
  }, [isDemoMode, node, profile?.uid]);

  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    if (!node) return [];
    const now = Date.now();
    const firstMsgTime = now - 5 * 60 * 1000;
    const payloadMsgTime = now - 4 * 60 * 1000;
    const replyMsgTime = now - 2 * 60 * 1000;

    return [
      {
        id: 'm1',
        sender: 'peer',
        text: `Great meeting you at ${node.connection.meetingContext || 'the event'}! Sharing my verified contact payload below.`,
        createdAt: firstMsgTime,
        timestamp: formatMessageTime(firstMsgTime),
      },
      {
        id: 'm2',
        sender: 'peer',
        contactPayload: {
          fullName: node.peer.displayName,
          title: node.peer.title,
          company: node.peer.company,
          phone: node.peer.phone || '+90 532 814 09 21',
          email: node.peer.email,
          linkedinUrl: node.peer.linkedinUrl,
          eventMetContext:
            node.connection.meetingLocation?.formattedAddress ||
            node.connection.meetingContext ||
            'Verified Bilateral Handshake',
        },
        createdAt: payloadMsgTime,
        timestamp: formatMessageTime(payloadMsgTime),
      },
      {
        id: 'm3',
        sender: 'me',
        text: 'Awesome connecting! I will send over our Nodework telemetry demo later today.',
        createdAt: replyMsgTime,
        timestamp: formatMessageTime(replyMsgTime),
      },
    ];
  });

  // Hydrate persisted Demo Mode chat messages for this connection
  useEffect(() => {
    if (!isDemoMode || !node?.connectionId) return;
    let cancelled = false;
    loadDemoChatMessages<ChatMessage>(node.connectionId)
      .then((saved) => {
        if (!cancelled && saved && saved.length > 0) {
          setMessages(saved);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [isDemoMode, node?.connectionId]);

  const appendDemoMessage = (msg: ChatMessage) => {
    setMessages((prev) => {
      const next = [...prev, msg];
      if (isDemoMode && node?.connectionId) {
        saveDemoChatMessages(node.connectionId, next).catch(() => {});
      }
      return next;
    });
    if (node?.peer.uid) {
      boostWarmthForPeer(node.peer.uid, ORGANIC_WARMTH_DELTAS.direct_chat);
    }
  };

  const sortedMessages = useMemo(
    () => [...messages].sort((a, b) => a.createdAt - b.createdAt),
    [messages]
  );

  const [draft, setDraft] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [exchangeToast, setExchangeToast] = useState<string | null>(null);

  const handleCopyField = (key: string, label: string, value: string) => {
    Haptics.selectionAsync().catch(() => {});
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1600);
    Alert.alert('Copied', `${label}: ${value}`);
  };

  const handleSendText = async () => {
    if (!draft.trim()) return;
    const text = draft.trim();
    setDraft('');
    if (!isDemoMode && isSupabaseConfigured() && node && profile?.uid) {
      await sendDirectMessage({ connectionId: node.connectionId, senderUid: profile.uid, text }).catch(() => {});
      boostWarmthForPeer(node.peer.uid, ORGANIC_WARMTH_DELTAS.direct_chat);
      return;
    }
    const createdAt = Date.now();
    appendDemoMessage({
      id: `msg_${createdAt}`,
      sender: 'me',
      text,
      createdAt,
      timestamp: formatMessageTime(createdAt),
    });
  };

  const handleSendMyPayload = async () => {
    if (!profile) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    const payload: ContactPayload = {
      fullName: profile.displayName,
      title: profile.title,
      company: profile.company,
      phone: profile.phone || '+90 532 410 22 08',
      email: profile.email,
      linkedinUrl: profile.linkedinUrl,
      eventMetContext: node?.connection.meetingContext || 'Nodework Verified Orbit',
    };
    if (!isDemoMode && isSupabaseConfigured() && node) {
      await sendDirectMessage({
        connectionId: node.connectionId,
        senderUid: profile.uid,
        contactPayload: payload,
      }).catch(() => {});
    } else {
      const createdAt = Date.now();
      appendDemoMessage({
        id: `payload_${createdAt}`,
        sender: 'me',
        contactPayload: payload,
        createdAt,
        timestamp: formatMessageTime(createdAt),
      });
    }

    const res = await triggerExchangeId({ peerNode: node, skipNativeShare: true });
    setExchangeToast(res.toastMessage);
  };

  const handleSendPhoto = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return;
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.7,
    });
    if (res.canceled || !res.assets?.[0]?.uri) return;
    if (!isDemoMode && isSupabaseConfigured() && node && profile?.uid) {
      await sendDirectMessage({
        connectionId: node.connectionId,
        senderUid: profile.uid,
        localPhotoUri: res.assets[0].uri,
      }).catch(() => {});
      return;
    }
    const createdAt = Date.now();
    appendDemoMessage({
      id: `photo_${createdAt}`,
      sender: 'me',
      photoUri: res.assets[0].uri,
      createdAt,
      timestamp: formatMessageTime(createdAt),
    });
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
              {node?.peer.title || 'Verified Bilateral Node'}
            </Text>
          </View>
          <Pressable onPress={handleSendMyPayload} style={styles.payloadQuickBtn}>
            <Contact size={14} color={active.primaryAccent} />
            <Text style={[styles.payloadQuickText, { color: active.primaryAccent }]}>SHARE ID</Text>
          </Pressable>
        </View>

        {/* Meeting Provenance Telemetry Strip */}
        {node ? (
          <View style={styles.provenanceBar}>
            <ShieldCheck size={11} color={active.primaryAccent} />
            <Text style={[typography.telemetryLabel, { color: active.primaryAccent }]} numberOfLines={1}>
              {formatProvenanceBadge(node.connection)}
            </Text>
          </View>
        ) : null}

        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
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
          >
            {sortedMessages.map((msg) => {
              const isMe = msg.sender === 'me';

              if (msg.contactPayload) {
                const p = msg.contactPayload;
                return (
                  <View key={msg.id} style={[styles.msgWrap, isMe ? styles.alignRight : styles.alignLeft]}>
                    <GlassBlockCard rimColor={active.glassRim} style={{ width: '92%' }}>
                      <View style={{ gap: spacing.sm }}>
                        <View style={styles.payloadHeader}>
                          <TelemetryBadge
                            label="VERIFIED CONTACT PAYLOAD"
                            tone="cyan"
                            icon={<ShieldCheck size={10} color={active.primaryAccent} />}
                          />
                          <Text style={typography.telemetryLabel}>{msg.timestamp}</Text>
                        </View>

                        <View>
                          <Text style={typography.h3}>{p.fullName}</Text>
                          <Text style={typography.telemetryMeta}>
                            {[p.title, p.company].filter(Boolean).join(' · ')}
                          </Text>
                        </View>

                        {/* 1-Tap Copyable Phone */}
                        {p.phone ? (
                          <Pressable
                            onPress={() => handleCopyField(`${msg.id}_phone`, 'Phone', p.phone!)}
                            style={styles.payloadRow}
                          >
                            <Phone size={12} color={active.primaryAccent} />
                            <Text style={[typography.telemetryMeta, { flex: 1, color: colors.textPrimary }]}>
                              {p.phone}
                            </Text>
                            {copiedKey === `${msg.id}_phone` ? (
                              <Check size={12} color={active.primaryAccent} />
                            ) : (
                              <Copy size={12} color={colors.textSecondary} />
                            )}
                          </Pressable>
                        ) : null}

                        {/* 1-Tap Copyable Email */}
                        <Pressable
                          onPress={() => handleCopyField(`${msg.id}_email`, 'Email', p.email)}
                          style={styles.payloadRow}
                        >
                          <Mail size={12} color={active.primaryAccent} />
                          <Text style={[typography.telemetryMeta, { flex: 1, color: colors.textPrimary }]}>
                            {p.email}
                          </Text>
                          {copiedKey === `${msg.id}_email` ? (
                            <Check size={12} color={active.primaryAccent} />
                          ) : (
                            <Copy size={12} color={colors.textSecondary} />
                          )}
                        </Pressable>

                        {/* 1-Tap LinkedIn / Portfolio */}
                        {p.linkedinUrl ? (
                          <Pressable
                            onPress={() => openLinkedInProfile(p.linkedinUrl, p.fullName)}
                            style={styles.payloadRow}
                          >
                            <ExternalLink size={12} color={active.steelSlate} />
                            <Text
                              style={[typography.telemetryMeta, { flex: 1, color: active.steelSlate }]}
                              numberOfLines={1}
                            >
                              {p.linkedinUrl}
                            </Text>
                          </Pressable>
                        ) : null}

                        {/* Event Met Context */}
                        <View style={styles.metContextRow}>
                          <MapPin size={11} color={colors.textSecondary} />
                          <Text style={typography.telemetryMeta} numberOfLines={1}>
                            MET: {p.eventMetContext}
                          </Text>
                        </View>
                      </View>
                    </GlassBlockCard>
                  </View>
                );
              }

              return (
                <View key={msg.id} style={[styles.msgWrap, isMe ? styles.alignRight : styles.alignLeft]}>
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
                    <Text style={[typography.telemetryLabel, { alignSelf: 'flex-end', marginTop: 4 }]}>
                      {msg.timestamp}
                    </Text>
                  </View>
                </View>
              );
            })}
          </ScrollView>

          {/* Composer Bar */}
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
            <Pressable onPress={handleSendPhoto} style={styles.iconBtn}>
              <Camera size={16} color={colors.textSecondary} />
            </Pressable>
            <TextInput
              value={draft}
              onChangeText={setDraft}
              placeholder="Write a message..."
              placeholderTextColor={colors.textSecondary}
              style={styles.input}
              onSubmitEditing={handleSendText}
            />
            <Pressable
              onPress={handleSendText}
              style={[
                styles.sendBtn,
                { borderColor: active.badgeBorder, backgroundColor: active.primaryGlow },
              ]}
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
  payloadQuickBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 7,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.borderPearlescent,
    backgroundColor: 'rgba(19, 27, 46, 0.72)',
  },
  payloadQuickText: {
    fontFamily: fonts.mono,
    fontSize: 10,
    letterSpacing: 0.8,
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
  composer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.borderPearlescent,
    backgroundColor: 'rgba(9, 14, 24, 0.85)',
  },
  input: {
    flex: 1,
    backgroundColor: 'rgba(19, 27, 46, 0.85)',
    borderWidth: 1,
    borderColor: colors.borderPearlescent,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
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
