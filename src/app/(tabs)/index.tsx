import React, { useCallback, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import BottomSheet, { BottomSheetBackgroundProps, BottomSheetView } from '@gorhom/bottom-sheet';
import { BlurView } from 'expo-blur';
import {
  ArrowUpRight,
  Contact,
  MapPin,
  MessageCircle,
  Radio,
  Sparkles,
  Users,
} from 'lucide-react-native';
import { colors, glass, radii, spacing, typography } from '../../theme/theme';
import {
  CosmosBackdrop,
  GlassBlockCard,
  LilacGlassToast,
  OrbitalAvatar,
  TelemetryBadge,
  TelemetryButton,
} from '../../components/ui';
import { ConstellationCanvas } from '../../components/constellation/ConstellationCanvas';
import { useAuthStore } from '../../store/useAuthStore';
import { useNetworkStore } from '../../store/useNetworkStore';
import { useEventArenaStore } from '../../store/useEventArenaStore';
import { useActiveTheme } from '../../hooks/useActiveTheme';
import { useResponsiveLayout } from '../../hooks/useResponsiveLayout';
import { classifySeniority } from '../../services/eventArenaService';
import { formatProvenanceBadge } from '../../utils/qrParser';
import { triggerExchangeId } from '../../utils/exchangeId';
import { FocusNode } from '../../types/models';

export default function FocusNetworkScreen() {
  const router = useRouter();
  const profile = useAuthStore((s) => s.profile);
  const focusNodes = useNetworkStore((s) => s.focusNodes);
  const allNodes = useNetworkStore((s) => s.allNodes);
  const smartNudges = useNetworkStore((s) => s.smartNudges);
  const activeEvent = useEventArenaStore((s) => s.activeEvent);
  const active = useActiveTheme();
  const layout = useResponsiveLayout();

  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [exchangeToast, setExchangeToast] = useState<string | null>(null);
  const bottomSheetRef = useRef<BottomSheet>(null);
  const snapPoints = useMemo(() => ['40%', '66%'], []);

  const selectedNode = useMemo(
    () => (selectedNodeId ? allNodes.find((n) => n.connectionId === selectedNodeId) ?? null : null),
    [allNodes, selectedNodeId]
  );

  const avgWarmth = useMemo(() => {
    if (focusNodes.length === 0) return 0;
    const total = focusNodes.reduce((acc, n) => acc + n.warmthScore, 0);
    return Math.round(total / focusNodes.length);
  }, [focusNodes]);

  const handleVectorLocked = (node: FocusNode) => {
    setSelectedNodeId(node.connectionId);
    bottomSheetRef.current?.snapToIndex(0);
  };

  const handleExchangeIdWithNode = async (node: FocusNode) => {
    const result = await triggerExchangeId({ peerNode: node });
    setExchangeToast(result.toastMessage);
  };

  const openFullDossier = (node: FocusNode) => {
    bottomSheetRef.current?.close();
    router.push(`/contact/${node.connectionId}`);
  };

  const openDirectChat = (node: FocusNode) => {
    bottomSheetRef.current?.close();
    router.push(`/chat/${node.connectionId}`);
  };

  const renderSheetBackground = useCallback(
    ({ style }: BottomSheetBackgroundProps) => (
      <View style={[style, styles.sheetBg, { borderColor: colors.nodeSelected }]}>
        <BlurView
          tint={glass.blurTint}
          intensity={glass.modalIntensity}
          style={StyleSheet.absoluteFill}
        />
        <View style={[StyleSheet.absoluteFill, { backgroundColor: active.glassFill }]} />
      </View>
    ),
    [active.glassFill]
  );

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
          {/* Top Telemetry Header */}
          <View style={styles.header}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text
                style={typography.telemetryLabel}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.75}
              >
                {active.tier.name.toUpperCase()} • {active.tier.roleTag}
              </Text>
              <Text
                style={[typography.h1, { fontSize: layout.h1FontSize }]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.75}
              >
                Your Constellation
              </Text>
            </View>
            <Pressable onPress={() => router.push('/(tabs)/contacts')} style={styles.dirBtn}>
              <Users size={14} color={active.steelSlate} />
              <Text
                style={[typography.telemetryLabel, { color: active.steelSlate }]}
                numberOfLines={1}
              >
                NODES ({allNodes.length})
              </Text>
            </Pressable>
          </View>

          {/* Live Event Arena Banner */}
          {activeEvent ? (
            <Pressable onPress={() => router.push('/(tabs)/arena')}>
              <GlassBlockCard padded={false}>
                <View style={styles.eventBannerInner}>
                  <View style={styles.eventLeft}>
                    <Radio size={15} color={active.primaryAccent} />
                    <View style={{ flex: 1 }}>
                      <Text style={[typography.telemetryLabel, { color: active.primaryAccent }]}>
                        LIVE EVENT • {activeEvent.code}
                      </Text>
                      <Text numberOfLines={1} style={typography.h3}>
                        {activeEvent.name}
                      </Text>
                    </View>
                  </View>
                  <TelemetryBadge
                    label={`${activeEvent.roleBreakdown.c_level} C-LVL`}
                    tone="neutral"
                  />
                </View>
              </GlassBlockCard>
            </Pressable>
          ) : null}

          {/* Interactive 3D Rotating Constellation Sphere */}
          <View style={styles.canvasSection}>
            <ConstellationCanvas
              currentUser={profile}
              nodes={focusNodes}
              selectedNodeId={selectedNode?.connectionId ?? null}
              onSelectNode={(n) => setSelectedNodeId(n.connectionId)}
              onVectorLocked={handleVectorLocked}
              availableWidth={layout.availableContentWidth}
              availableHeight={layout.availableViewportHeight}
            />
            <Text style={[typography.telemetryLabel, styles.helperHint]}>
              DRAG TO ORBIT 360° • TAP ANY NODE TO INSPECT
            </Text>
          </View>

          {/* Glass-Block Telemetry Summary Strip */}
          <View style={styles.metricsRow}>
            <GlassBlockCard padded={false} style={styles.metricCard}>
              <View style={styles.metricCardInner}>
                <Text
                  style={[
                    typography.telemetryLabel,
                    styles.metricLabel,
                    layout.isCompact && styles.metricLabelCompact,
                  ]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.75}
                >
                  ORBIT NODES
                </Text>
                <Text
                  style={[typography.h2, styles.tabular, { fontSize: layout.h2FontSize }]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.75}
                >
                  {String(allNodes.length).padStart(2, '0')}
                </Text>
              </View>
            </GlassBlockCard>
            <GlassBlockCard padded={false} style={styles.metricCard}>
              <View style={styles.metricCardInner}>
                <Text
                  style={[
                    typography.telemetryLabel,
                    styles.metricLabel,
                    layout.isCompact && styles.metricLabelCompact,
                  ]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.75}
                >
                  AVG WARMTH
                </Text>
                <Text
                  style={[
                    typography.h2,
                    styles.tabular,
                    { color: active.primaryAccent, fontSize: layout.h2FontSize },
                  ]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.75}
                >
                  {avgWarmth}%
                </Text>
              </View>
            </GlassBlockCard>
            <GlassBlockCard padded={false} style={styles.metricCard}>
              <View style={styles.metricCardInner}>
                <Text
                  style={[
                    typography.telemetryLabel,
                    styles.metricLabel,
                    layout.isCompact && styles.metricLabelCompact,
                  ]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.75}
                >
                  NUDGES
                </Text>
                <Text
                  style={[typography.h2, styles.tabular, { fontSize: layout.h2FontSize }]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.75}
                >
                  {String(smartNudges.length).padStart(2, '0')}
                </Text>
              </View>
            </GlassBlockCard>
          </View>
        </ScrollView>

        {/* Glass-Block Contact Drawer with 1-Tap Direct Chat & Exchange Contact */}
        <BottomSheet
          ref={bottomSheetRef}
          index={-1}
          snapPoints={snapPoints}
          enablePanDownToClose
          onClose={() => setSelectedNodeId(null)}
          backgroundComponent={renderSheetBackground}
          handleIndicatorStyle={{ backgroundColor: colors.nodeSelected, width: 38, height: 3 }}
        >
          <BottomSheetView style={styles.sheetContent}>
            {selectedNode ? (
              <>
                <View style={styles.sheetHeader}>
                  <OrbitalAvatar
                    name={selectedNode.peer.displayName}
                    photoUrl={selectedNode.peer.photoUrl}
                    size={54}
                    ringColor={colors.nodeSelected}
                    ringWidth={2}
                  />
                  <View style={{ flex: 1, gap: 2 }}>
                    <View style={styles.titleRow}>
                      <Text
                        style={[typography.h2, { fontSize: layout.h2FontSize, flexShrink: 1 }]}
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        minimumFontScale={0.75}
                      >
                        {selectedNode.peer.displayName}
                      </Text>
                      {classifySeniority(selectedNode.peer.title) === 'c_level' ? (
                        <TelemetryBadge label="C-LEVEL" tone="cyan" />
                      ) : null}
                    </View>
                    <Text style={typography.telemetryMeta} numberOfLines={1}>
                      {[selectedNode.peer.title, selectedNode.peer.company].filter(Boolean).join(' · ')}
                    </Text>
                    <View style={styles.locRow}>
                      <MapPin size={11} color={active.primaryAccent} />
                      <Text style={typography.telemetryMeta} numberOfLines={1}>
                        {selectedNode.connection.meetingLocation?.formattedAddress ||
                          selectedNode.connection.meetingContext ||
                          'Verified Bilateral Node'}
                      </Text>
                    </View>
                  </View>
                </View>

                <View style={styles.sheetStats}>
                  <TelemetryBadge
                    label={`WARMTH ${selectedNode.warmthScore}%`}
                    tone="cyan"
                    icon={<Sparkles size={10} color={active.primaryAccent} />}
                  />
                  <TelemetryBadge
                    label={`SYNCED ${selectedNode.daysSinceLastInteraction}D AGO`}
                    tone="neutral"
                  />
                  <TelemetryBadge
                    label={formatProvenanceBadge(selectedNode.connection)}
                    tone="neutral"
                  />
                </View>

                {/* 1-Tap Direct Chat & Exchange Contact Actions */}
                <View style={styles.quickActionRow}>
                  <TelemetryButton
                    label="DIRECT CHAT"
                    onPress={() => openDirectChat(selectedNode)}
                    variant="cyan"
                    style={{ flex: 1 }}
                    icon={<MessageCircle size={13} color={active.primaryAccent} />}
                  />
                  <TelemetryButton
                    label="EXCHANGE ID"
                    onPress={() => handleExchangeIdWithNode(selectedNode)}
                    variant="carbon"
                    style={{ flex: 1 }}
                    icon={<Contact size={13} color={colors.textPrimary} />}
                  />
                </View>

                <TelemetryButton
                  label="OPEN TIMELINE & PRIVATE VAULT"
                  onPress={() => openFullDossier(selectedNode)}
                  variant="ghost"
                  size="sm"
                  icon={<ArrowUpRight size={13} color={colors.textSecondary} />}
                />
              </>
            ) : null}
          </BottomSheetView>
        </BottomSheet>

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
  scroll: { paddingTop: spacing.md, gap: spacing.md },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  dirBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.borderPearlescent,
    backgroundColor: 'rgba(24, 33, 48, 0.55)',
  },
  eventBannerInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
    gap: spacing.sm,
  },
  eventLeft: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flex: 1 },
  canvasSection: { alignItems: 'center', paddingVertical: spacing.xs, overflow: 'visible' },
  helperHint: {
    textAlign: 'center',
    marginTop: spacing.sm,
    paddingHorizontal: spacing.sm,
    lineHeight: 16,
  },
  metricsRow: { flexDirection: 'row', gap: spacing.xs + 2 },
  metricCard: { flex: 1, minWidth: 0 },
  metricCardInner: {
    paddingHorizontal: 8,
    paddingVertical: 11,
    alignItems: 'flex-start',
  },
  metricLabel: {
    letterSpacing: 0.6,
    fontSize: 9.5,
  },
  metricLabelCompact: {
    letterSpacing: 0.3,
    fontSize: 8.5,
  },
  tabular: { fontVariant: ['tabular-nums'], marginTop: 4 },
  sheetBg: {
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    borderWidth: 1.5,
    overflow: 'hidden',
  },
  sheetContent: { padding: spacing.lg, gap: spacing.md },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  locRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  sheetStats: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  quickActionRow: { flexDirection: 'row', gap: spacing.sm },
});
