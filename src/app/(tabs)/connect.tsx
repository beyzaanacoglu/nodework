import React, { useMemo, useRef, useState } from 'react';
import {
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
import { useRouter } from 'expo-router';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import QRCode from 'react-native-qrcode-svg';
import * as Haptics from 'expo-haptics';
import {
  BookmarkPlus,
  Camera,
  CheckCircle2,
  Copy,
  ExternalLink,
  Globe,
  Mail,
  MessageCircle,
  Orbit,
  Phone,
  QrCode,
  Radio,
  ScanLine,
  Share2,
  ShieldCheck,
  Sparkles,
  Upload,
  UserPlus,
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
} from '../../components/ui';
import { CelestialStarVisual } from '../../components/CelestialStarVisual';
import { WebCameraQrScanner } from '../../components/connect/WebCameraQrScanner';
import { useAuthStore } from '../../store/useAuthStore';
import { useEventArena } from '../../hooks/useEventArena';
import { useEventArenaStore } from '../../store/useEventArenaStore';
import { useNetworkStore } from '../../store/useNetworkStore';
import { useActiveTheme } from '../../hooks/useActiveTheme';
import { useResponsiveLayout } from '../../hooks/useResponsiveLayout';
import { isSupabaseConfigured } from '../../services/supabase';
import { createVerifiedQrConnection } from '../../services/connectionService';
import { classifySeniority } from '../../services/eventArenaService';
import { FocusNode, NodeworkEvent } from '../../types/models';
import {
  buildNodePassQrPayload,
  ParsedQRPayload,
  parseScannedPayload,
} from '../../utils/qrParser';
import { decodeQrFromImageUri } from '../../utils/qrImageDecoder';
import {
  computeInitialWarmth,
  NETWORK_POINTS_REWARDS,
} from '../../utils/warmthAndPoints';
import { triggerExchangeId } from '../../utils/exchangeId';

type ConnectHubMode = 'pass' | 'scan';

interface ResolvedPeerModalState {
  connectionId: string;
  displayName: string;
  title: string;
  company: string;
  eventTitle: string;
  warmthScore: number;
}

interface ResolvedEventModalState {
  event: NodeworkEvent;
}

async function copyTextToClipboard(text: string): Promise<boolean> {
  if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      return false;
    }
  }
  try {
    await Share.share({ message: text });
    return true;
  } catch {
    return false;
  }
}

export default function ConnectScreen() {
  const router = useRouter();
  const profile = useAuthStore((s) => s.profile);
  const isDemoMode = useAuthStore((s) => s.isDemoMode);
  const awardNetworkPoints = useAuthStore((s) => s.awardNetworkPoints);
  const active = useActiveTheme();
  const layout = useResponsiveLayout();
  const { activeEvent, nearbyEvents, checkIn, joinByCode } = useEventArena();
  const allNodes = useNetworkStore((s) => s.allNodes);
  const upsertNode = useNetworkStore((s) => s.upsertNode);

  const [mode, setMode] = useState<ConnectHubMode>('pass');
  const [cameraPerm, requestCameraPerm] = useCameraPermissions();
  const [cameraActive, setCameraActive] = useState(false);
  const [manualInput, setManualInput] = useState('');
  const [processing, setProcessing] = useState(false);
  const [decodingImage, setDecodingImage] = useState(false);

  // Parsed modal states
  const [peerModal, setPeerModal] = useState<ResolvedPeerModalState | null>(null);
  const [eventModal, setEventModal] = useState<ResolvedEventModalState | null>(null);
  const [parsedPayloadModal, setParsedPayloadModal] = useState<ParsedQRPayload | null>(null);

  // Toast feedback
  const [toast, setToast] = useState<{
    message: string;
    actionLabel?: string;
    onAction?: () => void;
  } | null>(null);

  // Cooldown ref to prevent duplicate barcode scans
  const lastScanRef = useRef<{ data: string; at: number }>({ data: '', at: 0 });

  const nodePassQrValue = useMemo(
    () => buildNodePassQrPayload(profile?.uid ?? 'demo_user_01', activeEvent?.id),
    [profile?.uid, activeEvent?.id]
  );

  const verifiedSharePayload = useMemo(() => {
    const lines = [
      `${profile?.displayName ?? 'Nodework Operator'} — Verified Nodework ID`,
      [profile?.title, profile?.company].filter(Boolean).join(' · '),
      activeEvent ? `Active Orbit: ${activeEvent.name} (${activeEvent.code})` : 'Standby Orbit',
      profile?.email ? `Email: ${profile.email}` : '',
      profile?.phone ? `Phone: ${profile.phone}` : '',
      profile?.linkedinUrl ? `LinkedIn: ${profile.linkedinUrl}` : '',
      `Connect: ${nodePassQrValue}`,
    ].filter(Boolean);
    return lines.join('\n');
  }, [profile, activeEvent, nodePassQrValue]);

  const showToast = (message: string, actionLabel?: string, onAction?: () => void) => {
    setToast({ message, actionLabel, onAction });
  };

  const handleShareId = async () => {
    const res = await triggerExchangeId();
    showToast(res.toastMessage);
  };

  const handleCopyVerifiedLink = async () => {
    Haptics.selectionAsync().catch(() => {});
    await copyTextToClipboard(nodePassQrValue);
    showToast('Verified Node Pass link copied.');
  };

  const handleEnableCamera = async () => {
    if (Platform.OS === 'web') {
      setCameraActive(true);
      return;
    }
    if (!cameraPerm?.granted) {
      const res = await requestCameraPerm();
      if (!res.granted) {
        showToast('Camera permission denied. Use QR image upload or manual paste below.');
        return;
      }
    }
    setCameraActive(true);
  };

  const handleUploadQrImage = async () => {
    Haptics.selectionAsync().catch(() => {});
    if (Platform.OS !== 'web') {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        showToast('Photo library permission is required to scan a QR image.');
        return;
      }
    }

    const picked = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 1,
    });

    if (picked.canceled || !picked.assets?.[0]?.uri) return;

    setDecodingImage(true);
    try {
      const decoded = await decodeQrFromImageUri(picked.assets[0].uri);
      if (!decoded) {
        showToast('No QR code detected in the selected image.');
        return;
      }
      await processPayload(decoded);
    } catch {
      showToast('Could not read QR code from the selected image.');
    } finally {
      setDecodingImage(false);
    }
  };

  const handlePeerQrPayload = async (
    parsed: Extract<ParsedQRPayload, { kind: 'nodework_peer' }>
  ) => {
    const now = Date.now();
    const myUid = profile?.uid ?? 'demo_user_01';
    const eventTitle = activeEvent?.name ?? 'Summit Arena';
    const eventId = parsed.eventId ?? activeEvent?.id;

    // Look up existing peer in Demo / Store if available
    const existing = allNodes.find((n) => n.peer.uid === parsed.uid);
    const peerName =
      parsed.displayName ||
      existing?.peer.displayName ||
      `Node ${parsed.uid.replace(/^peer_/, '').toUpperCase().slice(0, 8)}`;
    const peerTitle = existing?.peer.title || 'Verified Nodework Attendee';
    const peerCompany = existing?.peer.company || eventTitle;

    const initialWarmth =
      existing?.warmthScore ??
      computeInitialWarmth({
        source: 'qr_scan',
        peerKey: parsed.uid,
        sameActiveEvent: Boolean(eventId && activeEvent?.id && eventId === activeEvent.id),
        myRoleContext: `${profile?.title ?? ''} ${profile?.company ?? ''}`,
        peerRoleContext: `${peerTitle} ${peerCompany}`,
      });

    if (!isDemoMode && isSupabaseConfigured() && profile?.uid) {
      try {
        const connectionId = await createVerifiedQrConnection({
          currentUid: profile.uid,
          peerUid: parsed.uid,
          eventId,
          eventTitle,
          connectedVia: 'qr_scan',
          sourceLabel: 'QR SCAN',
        });
        const reward = awardNetworkPoints(NETWORK_POINTS_REWARDS.nodework_peer_qr);
        showToast(reward.toastText);
        setPeerModal({
          connectionId,
          displayName: peerName,
          title: peerTitle,
          company: peerCompany,
          eventTitle,
          warmthScore: initialWarmth,
        });
        return;
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Could not establish connection.');
        return;
      }
    }

    const connectionId = existing?.connectionId ?? `qr_conn_${parsed.uid}_${now}`;
    const warmthScore = initialWarmth;

    const newNode: FocusNode = {
      connectionId,
      warmthScore,
      daysSinceLastInteraction: 0,
      isPinnedToFocus: true,
      peer: existing?.peer ?? {
        uid: parsed.uid,
        email: `${parsed.uid}@nodework.app`,
        displayName: peerName,
        title: peerTitle,
        company: peerCompany,
        createdAt: now,
        updatedAt: now,
      },
      connection: {
        id: connectionId,
        participants: { [myUid]: true, [parsed.uid]: true },
        participantIds: [myUid, parsed.uid],
        handshakeMethod: 'qr',
        createdAt: existing?.connection.createdAt ?? now,
        lastInteractionAt: now,
        meetingContext: eventTitle,
        metAtEventId: eventId,
        metAtEventTitle: eventTitle,
        connectedVia: 'qr_scan',
        connectedSourceLabel: 'QR SCAN',
        connectedAt: now,
        sharedTags: [eventTitle, 'QR Verified'],
        timeline: existing?.connection.timeline ?? {
          ev_qr: {
            id: 'ev_qr',
            type: 'met',
            title: `Connected via Node QR at ${eventTitle}`,
            date: now,
            locationName: activeEvent?.venueName ?? eventTitle,
            createdBy: myUid,
            isShared: true,
            createdAt: now,
          },
        },
      },
      privateData: existing?.privateData ?? {
        connectionId,
        personalNotes: `Verified bilateral QR scan at ${eventTitle}.`,
        priority: 'high',
        privateTags: ['QR Verified'],
        updatedAt: now,
      },
    };

    upsertNode(newNode);
    const reward = awardNetworkPoints(NETWORK_POINTS_REWARDS.nodework_peer_qr);
    showToast(reward.toastText);
    setPeerModal({
      connectionId,
      displayName: peerName,
      title: peerTitle,
      company: peerCompany,
      eventTitle,
      warmthScore,
    });
  };

  const handleEventQrPayload = async (
    parsed: Extract<ParsedQRPayload, { kind: 'nodework_event' }>
  ) => {
    if (!isDemoMode && isSupabaseConfigured()) {
      try {
        if (parsed.eventCode) {
          const ev = await joinByCode(parsed.eventCode);
          setEventModal({ event: ev });
          return;
        }
        if (parsed.eventId) {
          await checkIn(parsed.eventId);
          const matched =
            nearbyEvents.find((item) => item.event.id === parsed.eventId)?.event ??
            useEventArenaStore.getState().activeEvent;
          if (matched) {
            setEventModal({ event: matched });
            return;
          }
        }
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Event not found.');
        return;
      }
    }

    // Demo Mode event orbit check-in
    const matched = nearbyEvents.find(
      (item) =>
        (parsed.eventId && item.event.id === parsed.eventId) ||
        (parsed.eventCode && item.event.code.toUpperCase() === parsed.eventCode.toUpperCase())
    )?.event;

    const targetEvent: NodeworkEvent =
      matched ??
      (nearbyEvents[0]?.event
        ? {
            ...nearbyEvents[0].event,
            code: parsed.eventCode ?? nearbyEvents[0].event.code,
          }
        : {
            id: parsed.eventId ?? `demo_event_${Date.now()}`,
            code: parsed.eventCode ?? 'ORBIT26',
            name: `${parsed.eventCode ?? 'Orbit'} Live Event`,
            venueName: 'Summit Arena',
            geofenceRadiusMeters: 500,
            startsAt: Date.now() - 3_600_000,
            endsAt: Date.now() + 6 * 3_600_000,
            createdBy: profile?.uid ?? 'demo_user_01',
            attendeeCount: 24,
            roleBreakdown: { c_level: 3, leadership: 6, senior: 8, peer: 7 },
            createdAt: Date.now(),
          });

    useEventArenaStore.getState().enterDemoEvent(targetEvent);
    const reward = awardNetworkPoints(NETWORK_POINTS_REWARDS.event_checkin);
    showToast(reward.toastText);
    setEventModal({ event: targetEvent });
  };

  const processPayload = async (rawData: string) => {
    const trimmed = rawData.trim();
    if (!trimmed) return;

    setProcessing(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});

    try {
      const parsed = parseScannedPayload(trimmed);

      if (parsed.kind === 'nodework_peer') {
        await handlePeerQrPayload(parsed);
      } else if (parsed.kind === 'nodework_event') {
        await handleEventQrPayload(parsed);
      } else {
        setParsedPayloadModal(parsed);
      }
    } finally {
      setProcessing(false);
    }
  };

  const handleBarcodeScanned = ({ data }: { data: string }) => {
    const now = Date.now();
    if (
      lastScanRef.current.data === data &&
      now - lastScanRef.current.at < 2500
    ) {
      return;
    }
    if (peerModal || eventModal || parsedPayloadModal || processing) return;

    lastScanRef.current = { data, at: now };
    processPayload(data).catch(() => {});
  };

  const handleSaveExternalToVault = (
    payload: Extract<ParsedQRPayload, { kind: 'social_url' | 'vcard' }>
  ) => {
    const now = Date.now();
    const myUid = profile?.uid ?? 'demo_user_01';
    const eventTitle = activeEvent?.name ?? 'Summit Arena';
    const fullName = payload.kind === 'vcard' ? payload.fullName : payload.displayName;
    const title =
      payload.kind === 'vcard'
        ? payload.title || 'External Contact'
        : `${payload.platformLabel} Profile`;
    const company =
      payload.kind === 'vcard' ? payload.company || '' : payload.handle;
    const email = payload.kind === 'vcard' ? payload.email || '' : '';
    const phone = payload.kind === 'vcard' ? payload.phone || '' : '';
    const url = payload.kind === 'vcard' ? payload.url || '' : payload.url;
    const sourceLabel =
      payload.kind === 'vcard' ? 'VCARD QR' : `${payload.platformLabel} QR`;

    // 1. Save into Scanned Contacts directory
    const arenaState = useEventArenaStore.getState();
    useEventArenaStore.setState({
      scannedContacts: [
        {
          id: `ext_${now}`,
          cardHash: `ext_${now}`,
          fullName,
          title,
          company,
          email,
          phone,
          linkedinUrl: url,
          website: url,
          seniority: classifySeniority(title),
          eventId: activeEvent?.id,
          eventName: eventTitle,
          personalNotes: `Captured via ${sourceLabel} at ${eventTitle}.`,
          pointsAwarded: 0,
          createdAt: now,
        },
        ...arenaState.scannedContacts,
      ],
    });

    // 2. Also persist as an External Node in the user's Private Vault / Connections list
    const peerUid = `ext_peer_${now}`;
    const connectionId = `ext_conn_${now}`;
    const peerKey =
      payload.kind === 'vcard'
        ? payload.email || payload.phone || payload.fullName
        : payload.handle || payload.url;
    const initialWarmth = computeInitialWarmth({
      source: 'external_qr',
      peerKey,
      sameActiveEvent: Boolean(activeEvent?.id),
      myRoleContext: `${profile?.title ?? ''} ${profile?.company ?? ''}`,
      peerRoleContext: `${title} ${company}`,
    });

    upsertNode({
      connectionId,
      warmthScore: initialWarmth,
      daysSinceLastInteraction: 0,
      isPinnedToFocus: false,
      peer: {
        uid: peerUid,
        email: email || `${fullName.toLowerCase().replace(/\s+/g, '.')}@external.node`,
        displayName: fullName,
        title,
        company,
        phone,
        linkedinUrl: url,
        createdAt: now,
        updatedAt: now,
      },
      connection: {
        id: connectionId,
        participants: { [myUid]: true, [peerUid]: true },
        participantIds: [myUid, peerUid],
        handshakeMethod: 'qr',
        createdAt: now,
        lastInteractionAt: now,
        meetingContext: eventTitle,
        metAtEventId: activeEvent?.id,
        metAtEventTitle: eventTitle,
        connectedVia: 'external_qr',
        connectedSourceLabel: sourceLabel,
        connectedAt: now,
        sharedTags: [eventTitle, sourceLabel],
      },
      privateData: {
        connectionId,
        personalNotes: `Saved from ${sourceLabel} during ${eventTitle}.`,
        priority: 'normal',
        privateTags: ['Private Vault', sourceLabel],
        updatedAt: now,
      },
    });

    setParsedPayloadModal(null);
    const reward = awardNetworkPoints(NETWORK_POINTS_REWARDS.external_qr);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    showToast(reward.toastText, 'VIEW NODES', () => router.push('/(tabs)/contacts'));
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
          keyboardShouldPersistTaps="handled"
        >
          {/* Header */}
          <View style={styles.header}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={typography.telemetryLabel} numberOfLines={1}>
                ORGANIC CONNECTION ENGINE
              </Text>
              <Text
                style={[typography.h1, { fontSize: layout.h1FontSize }]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.75}
              >
                Connect Hub
              </Text>
            </View>
            <TelemetryBadge
              label={activeEvent ? `ORBIT: ${activeEvent.code}` : 'STANDBY'}
              tone={activeEvent ? 'cyan' : 'neutral'}
              icon={<Radio size={10} color={activeEvent ? active.primaryAccent : colors.textSecondary} />}
            />
          </View>

          {/* Segmented Mode Switcher: MY NODE PASS | SCAN & JOIN */}
          <View style={styles.modeBar}>
            {(
              [
                { key: 'pass', label: 'MY NODE PASS', icon: QrCode },
                { key: 'scan', label: 'SCAN & JOIN', icon: ScanLine },
              ] as const
            ).map(({ key, label, icon: Icon }) => {
              const isActive = mode === key;
              return (
                <Pressable
                  key={key}
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => {});
                    setMode(key);
                  }}
                  style={[
                    styles.modeBtn,
                    isActive && {
                      backgroundColor: active.primaryGlow,
                      borderWidth: 1,
                      borderColor: active.badgeBorder,
                    },
                  ]}
                >
                  <Icon
                    size={14}
                    color={isActive ? active.primaryAccent : colors.textSecondary}
                  />
                  <Text
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.75}
                    style={[
                      typography.telemetryLabel,
                      isActive && { color: active.primaryAccent },
                    ]}
                  >
                    {label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* ============================================================== */}
          {/* MODE A: MY NODE PASS                                           */}
          {/* ============================================================== */}
          {mode === 'pass' ? (
            <View style={{ gap: spacing.md }}>
              <GlassBlockCard rimColor={active.glassRim}>
                <View style={styles.passInner}>
                  {/* Top Orbit & Tier Status Row */}
                  <View style={styles.rowBetween}>
                    <TelemetryBadge
                      label={
                        activeEvent
                          ? `ACTIVE ORBIT: ${activeEvent.name.slice(0, 22).toUpperCase()}`
                          : 'STANDBY ORBIT'
                      }
                      tone={activeEvent ? 'cyan' : 'neutral'}
                      icon={
                        <Radio
                          size={10}
                          color={activeEvent ? active.primaryAccent : colors.textSecondary}
                        />
                      }
                    />
                    <TelemetryBadge
                      label={`TIER 0${active.tier.tierNumber} · ${active.tier.name.toUpperCase()}`}
                      tone="neutral"
                    />
                  </View>

                  {/* User Identity Row */}
                  <View style={styles.identityRow}>
                    <OrbitalAvatar
                      name={profile?.displayName ?? 'Operator'}
                      photoUrl={profile?.photoUrl}
                      size={58}
                      ringColor={active.primaryAccent}
                      ringWidth={2}
                    />
                    <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                      <Text
                        style={[typography.h2, { fontSize: layout.h2FontSize }]}
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        minimumFontScale={0.75}
                      >
                        {profile?.displayName ?? 'Nodework Operator'}
                      </Text>
                      <Text style={typography.telemetryMeta} numberOfLines={1}>
                        {[profile?.title, profile?.company].filter(Boolean).join(' · ') ||
                          'Verified Bilateral Node'}
                      </Text>
                    </View>
                    <CelestialStarVisual tier={active.tier.id} size={40} />
                  </View>

                  {/* Scannable Luminous Node QR Frame */}
                  <View style={styles.qrStage}>
                    <View
                      style={[
                        styles.qrFrame,
                        { borderColor: active.badgeBorder },
                      ]}
                    >
                      <QRCode
                        value={nodePassQrValue}
                        size={Math.min(layout.availableContentWidth - 96, 196)}
                        backgroundColor="#FFFFFF"
                        color="#0B101B"
                      />
                    </View>
                    <Text style={[typography.telemetryLabel, { textAlign: 'center' }]}>
                      POINT ANY CAMERA OR NODEWORK SCANNER TO CONNECT
                    </Text>
                  </View>

                  {/* One-Tap Share ID & Copy Verified Link */}
                  <View style={styles.passActions}>
                    <TelemetryButton
                      label="SHARE ID"
                      onPress={handleShareId}
                      variant="cyan"
                      style={{ flex: 1 }}
                      icon={<Share2 size={13} color={active.primaryAccent} />}
                    />
                    <TelemetryButton
                      label="COPY LINK"
                      onPress={handleCopyVerifiedLink}
                      variant="carbon"
                      style={{ flex: 1 }}
                      icon={<Copy size={13} color={colors.textPrimary} />}
                    />
                  </View>
                </View>
              </GlassBlockCard>

              <GlassBlockCard>
                <View style={{ gap: 6 }}>
                  <View style={styles.inlineRow}>
                    <ShieldCheck size={14} color={active.primaryAccent} />
                    <Text style={typography.telemetryLabel}>BILATERAL PROVENANCE PROTOCOL</Text>
                  </View>
                  <Text style={typography.bodyMuted}>
                    Every QR scan automatically records your active event orbit, unlocks 85%+
                    initial warmth, and opens Direct Chat without cold search or spam.
                  </Text>
                </View>
              </GlassBlockCard>
            </View>
          ) : null}

          {/* ============================================================== */}
          {/* MODE B: SCAN & JOIN (Camera + Universal Manual Input)          */}
          {/* ============================================================== */}
          {mode === 'scan' ? (
            <View style={{ gap: spacing.md }}>
              {/* Live Camera Scanner with Celestial Reticle (Native & Web Webcam) */}
              <GlassBlockCard padded={false}>
                <View style={styles.scannerBox}>
                  {cameraActive && Platform.OS === 'web' ? (
                    <WebCameraQrScanner
                      onBarcodeScanned={handleBarcodeScanned}
                      onError={(msg) => {
                        setCameraActive(false);
                        showToast(msg);
                      }}
                      onClose={() => setCameraActive(false)}
                    />
                  ) : cameraActive && cameraPerm?.granted && Platform.OS !== 'web' ? (
                    <>
                      <CameraView
                        style={StyleSheet.absoluteFill}
                        barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
                        onBarcodeScanned={handleBarcodeScanned}
                      />
                      <View pointerEvents="none" style={styles.reticleOverlay}>
                        <View style={styles.reticleWindow}>
                          <CornerBrackets color={colors.nodeSelected} size={18} inset={0} />
                        </View>
                        <Text style={styles.reticleHint}>
                          ALIGN NODE PASS, EVENT ORBIT, LINKEDIN OR VCARD QR
                        </Text>
                      </View>
                    </>
                  ) : (
                    <View style={styles.cameraPlaceholder}>
                      <View
                        style={[
                          styles.cameraIconCircle,
                          { borderColor: active.badgeBorder, backgroundColor: active.primaryGlow },
                        ]}
                      >
                        <Camera size={22} color={active.primaryAccent} />
                      </View>
                      <Text style={typography.h3}>Universal QR Scanner</Text>
                      <Text style={[typography.bodyMuted, { textAlign: 'center' }]}>
                        Scans Nodework Peer Passes, Event Orbit QRs, LinkedIn/GitHub/X links,
                        vCards, and informational codes.
                      </Text>
                      <View style={styles.scannerBtnRow}>
                        <TelemetryButton
                          label="ACTIVATE CAMERA"
                          onPress={handleEnableCamera}
                          variant="cyan"
                          size="sm"
                          icon={<Camera size={12} color={active.primaryAccent} />}
                        />
                        <TelemetryButton
                          label={decodingImage ? 'DECODING QR...' : 'UPLOAD QR IMAGE'}
                          onPress={handleUploadQrImage}
                          loading={decodingImage}
                          variant="carbon"
                          size="sm"
                          icon={<Upload size={12} color={colors.textPrimary} />}
                        />
                      </View>
                    </View>
                  )}
                </View>
              </GlassBlockCard>

              {/* Universal Manual Input Bar (Web & Demo Fallback) */}
              <GlassBlockCard>
                <View style={{ gap: spacing.sm }}>
                  <View style={styles.rowBetween}>
                    <Text style={typography.telemetryLabel}>UNIVERSAL PAYLOAD PARSER</Text>
                    <TelemetryBadge label="4 MODES" tone="cyan" />
                  </View>
                  <TelemetryInput
                    label="PASTE LINK, NODE ID, VCARD, OR EVENT CODE"
                    value={manualInput}
                    onChangeText={setManualInput}
                    placeholder="nodework://connect?uid=peer_01 | SUMMIT26 | linkedin.com/in/..."
                    autoCapitalize="none"
                    autoCorrect={false}
                    multiline
                    style={{ minHeight: 54, textAlignVertical: 'top' }}
                  />
                  <TelemetryButton
                    label={processing ? 'PROCESSING...' : 'PROCESS'}
                    onPress={() => {
                      if (!manualInput.trim()) return;
                      const value = manualInput;
                      setManualInput('');
                      processPayload(value);
                    }}
                    loading={processing}
                    variant="cyan"
                    icon={<Sparkles size={13} color={active.primaryAccent} />}
                  />
                </View>
              </GlassBlockCard>
            </View>
          ) : null}
        </ScrollView>

        {/* ================================================================ */}
        {/* MODAL 1: Nodework Peer QR Confirmation -> START DIRECT CHAT      */}
        {/* ================================================================ */}
        <TelemetryModal
          visible={Boolean(peerModal)}
          title="Connection Verified"
          subtitle="MUTUAL QR HANDSHAKE LOCKED"
          accent="cyan"
          onClose={() => setPeerModal(null)}
        >
          {peerModal ? (
            <View style={{ gap: spacing.md }}>
              <View style={styles.modalProfileRow}>
                <OrbitalAvatar
                  name={peerModal.displayName}
                  size={52}
                  ringColor={colors.nodeSelected}
                  ringWidth={2}
                />
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={typography.h3}>{peerModal.displayName}</Text>
                  <Text style={typography.telemetryMeta}>
                    {[peerModal.title, peerModal.company].filter(Boolean).join(' · ')}
                  </Text>
                </View>
              </View>

              <View style={styles.badgeWrap}>
                <TelemetryBadge
                  label={`WARMTH ${peerModal.warmthScore}%`}
                  tone="cyan"
                  icon={<Sparkles size={10} color={active.primaryAccent} />}
                />
                <TelemetryBadge
                  label={`CONNECTED AT ${peerModal.eventTitle.toUpperCase()} • VIA QR SCAN`}
                  tone="neutral"
                  icon={<CheckCircle2 size={10} color={colors.nodeSelected} />}
                />
              </View>

              <TelemetryButton
                label="START DIRECT CHAT"
                onPress={() => {
                  const cid = peerModal.connectionId;
                  setPeerModal(null);
                  router.push(`/chat/${cid}`);
                }}
                variant="cyan"
                icon={<MessageCircle size={14} color={active.primaryAccent} />}
              />
            </View>
          ) : null}
        </TelemetryModal>

        {/* ================================================================ */}
        {/* MODAL 2: Nodework Event Orbit Check-In Confirmation              */}
        {/* ================================================================ */}
        <TelemetryModal
          visible={Boolean(eventModal)}
          title="Event Orbit Joined"
          subtitle="YOU ARE NOW LIVE ON THE 3D CONSTELLATION"
          accent="cyan"
          onClose={() => setEventModal(null)}
        >
          {eventModal ? (
            <View style={{ gap: spacing.md }}>
              <View style={{ gap: 4 }}>
                <TelemetryBadge
                  label={`ACTIVE CHECK-IN · ${eventModal.event.code}`}
                  tone="cyan"
                  icon={<Radio size={10} color={active.primaryAccent} />}
                />
                <Text style={typography.h3}>{eventModal.event.name}</Text>
                <Text style={typography.telemetryMeta}>{eventModal.event.venueName}</Text>
              </View>

              <View style={styles.passActions}>
                <TelemetryButton
                  label="3D CONSTELLATION"
                  onPress={() => {
                    setEventModal(null);
                    router.push('/(tabs)');
                  }}
                  variant="cyan"
                  style={{ flex: 1 }}
                  icon={<Orbit size={13} color={active.primaryAccent} />}
                />
                <TelemetryButton
                  label="SUMMIT ARENA"
                  onPress={() => {
                    setEventModal(null);
                    router.push('/(tabs)/arena');
                  }}
                  variant="carbon"
                  style={{ flex: 1 }}
                />
              </View>
            </View>
          ) : null}
        </TelemetryModal>

        {/* ================================================================ */}
        {/* MODAL 3 & 4: External Social URL / vCard / Informational QR      */}
        {/* ================================================================ */}
        <TelemetryModal
          visible={Boolean(parsedPayloadModal)}
          title={
            parsedPayloadModal?.kind === 'social_url'
              ? 'External Contact Card'
              : parsedPayloadModal?.kind === 'vcard'
                ? 'Digital Business Card'
                : parsedPayloadModal?.kind === 'plain_text'
                  ? parsedPayloadModal.label
                  : 'Decoded Payload'
          }
          subtitle={
            parsedPayloadModal?.kind === 'social_url'
              ? `${parsedPayloadModal.platformLabel} PROFILE DETECTED`
              : parsedPayloadModal?.kind === 'vcard'
                ? 'VCARD CONTACT TELEMETRY'
                : 'UNIVERSAL QR DECODER'
          }
          accent="cyan"
          onClose={() => setParsedPayloadModal(null)}
        >
          {parsedPayloadModal?.kind === 'social_url' ? (
            <View style={{ gap: spacing.md }}>
              <View style={styles.modalProfileRow}>
                <OrbitalAvatar
                  name={parsedPayloadModal.displayName}
                  size={48}
                  ringColor={active.primaryAccent}
                  ringWidth={1.8}
                />
                <View style={{ flex: 1, gap: 2 }}>
                  <TelemetryBadge
                    label={parsedPayloadModal.platformLabel}
                    tone="cyan"
                    icon={<Globe size={10} color={active.primaryAccent} />}
                  />
                  <Text style={typography.h3}>{parsedPayloadModal.displayName}</Text>
                  <Text style={typography.telemetryMeta}>{parsedPayloadModal.handle}</Text>
                </View>
              </View>

              <View style={styles.decodedBox}>
                <Text style={typography.telemetryMeta} numberOfLines={2}>
                  {parsedPayloadModal.url}
                </Text>
              </View>

              <View style={{ gap: spacing.sm }}>
                <TelemetryButton
                  label="SAVE TO PRIVATE VAULT"
                  onPress={() => handleSaveExternalToVault(parsedPayloadModal)}
                  variant="cyan"
                  icon={<BookmarkPlus size={14} color={active.primaryAccent} />}
                />
                <TelemetryButton
                  label="OPEN PROFILE"
                  onPress={() => {
                    const url = parsedPayloadModal.url;
                    setParsedPayloadModal(null);
                    Linking.openURL(url).catch(() =>
                      showToast('Could not open external URL.')
                    );
                  }}
                  variant="carbon"
                  icon={<ExternalLink size={14} color={colors.textPrimary} />}
                />
              </View>
            </View>
          ) : null}

          {parsedPayloadModal?.kind === 'vcard' ? (
            <View style={{ gap: spacing.md }}>
              <View style={styles.modalProfileRow}>
                <OrbitalAvatar
                  name={parsedPayloadModal.fullName}
                  size={48}
                  ringColor={active.primaryAccent}
                  ringWidth={1.8}
                />
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={typography.h3}>{parsedPayloadModal.fullName}</Text>
                  <Text style={typography.telemetryMeta}>
                    {[parsedPayloadModal.title, parsedPayloadModal.company]
                      .filter(Boolean)
                      .join(' · ') || 'Digital Business Card'}
                  </Text>
                </View>
              </View>

              <View style={styles.decodedBox}>
                {parsedPayloadModal.phone ? (
                  <View style={styles.inlineRow}>
                    <Phone size={12} color={active.primaryAccent} />
                    <Text style={typography.telemetryMeta}>{parsedPayloadModal.phone}</Text>
                  </View>
                ) : null}
                {parsedPayloadModal.email ? (
                  <View style={styles.inlineRow}>
                    <Mail size={12} color={active.primaryAccent} />
                    <Text style={typography.telemetryMeta}>{parsedPayloadModal.email}</Text>
                  </View>
                ) : null}
                {parsedPayloadModal.url ? (
                  <View style={styles.inlineRow}>
                    <Globe size={12} color={active.steelSlate} />
                    <Text style={typography.telemetryMeta} numberOfLines={1}>
                      {parsedPayloadModal.url}
                    </Text>
                  </View>
                ) : null}
              </View>

              <TelemetryButton
                label="SAVE TO PRIVATE VAULT"
                onPress={() => handleSaveExternalToVault(parsedPayloadModal)}
                variant="cyan"
                icon={<UserPlus size={14} color={active.primaryAccent} />}
              />
            </View>
          ) : null}

          {parsedPayloadModal?.kind === 'plain_text' ? (
            <View style={{ gap: spacing.md }}>
              <View style={styles.decodedBox}>
                <Text style={typography.body}>{parsedPayloadModal.text}</Text>
              </View>
              <TelemetryButton
                label="COPY TEXT"
                onPress={async () => {
                  const text = parsedPayloadModal.text;
                  setParsedPayloadModal(null);
                  await copyTextToClipboard(text);
                  showToast('Decoded text copied.');
                }}
                variant="cyan"
                icon={<Copy size={14} color={active.primaryAccent} />}
              />
            </View>
          ) : null}
        </TelemetryModal>

        {/* Glassmorphism Feedback Toast */}
        <LilacGlassToast
          visible={Boolean(toast)}
          message={toast?.message ?? ''}
          actionLabel={toast?.actionLabel}
          onAction={toast?.onAction}
          durationMs={4000}
          onDismiss={() => setToast(null)}
        />
      </SafeAreaView>
    </CosmosBackdrop>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { paddingTop: spacing.md, gap: spacing.md },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  modeBar: {
    flexDirection: 'row',
    backgroundColor: 'rgba(19, 27, 46, 0.72)',
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.borderPearlescent,
    padding: 4,
    gap: 4,
  },
  modeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: radii.sm,
  },
  rowBetween: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  inlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  passInner: {
    gap: spacing.md,
  },
  identityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  qrStage: {
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.xs,
  },
  qrFrame: {
    padding: 14,
    backgroundColor: '#FFFFFF',
    borderRadius: radii.md,
    borderWidth: 2,
  },
  passActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  scannerBox: {
    height: 240,
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  reticleOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    backgroundColor: 'rgba(11, 16, 27, 0.25)',
  },
  reticleWindow: {
    width: 156,
    height: 156,
    position: 'relative',
  },
  reticleHint: {
    fontFamily: fonts.mono,
    fontSize: 10,
    letterSpacing: 0.8,
    color: colors.textPrimary,
    backgroundColor: 'rgba(11, 16, 27, 0.78)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.xs,
  },
  cameraPlaceholder: {
    padding: spacing.lg,
    alignItems: 'center',
    gap: spacing.sm,
  },
  scannerBtnRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    marginTop: 2,
  },
  cameraIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalProfileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  badgeWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  decodedBox: {
    padding: spacing.md,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.borderPearlescent,
    backgroundColor: 'rgba(11, 16, 27, 0.65)',
    gap: 6,
  },
});
