import React from 'react';
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { Camera, FileText, Lock, RotateCcw, ShieldCheck, Sparkles, X } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { colors, fonts, glass, radii, spacing, typography } from '../../theme/theme';
import { STELLAR_TIERS, StellarTierConfig, StellarTierId } from '../../constants/stellarTiers';
import {
  calculateNetworkScore,
  DEPTH_BONUSES,
  ROLE_MULTIPLIERS,
} from '../../utils/calculateNetworkScore';
import { CelestialStarVisual } from '../CelestialStarVisual';

interface ScoreBreakdownSheetProps {
  visible: boolean;
  currentScore: number;
  previewTierId?: StellarTierId | null;
  onSelectPreviewTier?: (tier: StellarTierConfig) => void;
  onResetPreviewTier?: () => void;
  onClose: () => void;
}

/**
 * Scrollable frosted-glass Tier Evolution & Scoring Engine guide:
 * - Bounded height container (`height: min(82% viewport, 680)`) with fixed header
 *   and `flex: 1` ScrollView so wheel & touch scrolling work reliably on Mobile & Web.
 * - Uses `<CelestialTierIcon />` for all 5 tiers and highlights the user's active tier.
 */
export function ScoreBreakdownSheet({
  visible,
  currentScore,
  previewTierId = null,
  onSelectPreviewTier,
  onResetPreviewTier,
  onClose,
}: ScoreBreakdownSheetProps) {
  const { width: winWidth, height: winHeight } = useWindowDimensions();

  const sheetWidth = Math.min(Math.round(winWidth * 0.92), 460);
  const sheetHeight = Math.min(Math.round(winHeight * 0.82), 680);

  const workedExample = calculateNetworkScore({
    seniority: 'c_level',
    hasSharedPhoto: true,
    hasPersonalNote: true,
  });

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        {/* Separate sibling backdrop dismiss layer — never wraps modal content */}
        <BlurView tint="dark" intensity={30} style={StyleSheet.absoluteFill} pointerEvents="none" />
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Close tier info modal"
        />

        {/* Bounded Modal Card */}
        <View
          style={[
            styles.sheet,
            {
              width: sheetWidth,
              height: sheetHeight,
              maxHeight: '82%',
            },
          ]}
        >
          <BlurView
            tint={glass.blurTint}
            intensity={glass.modalIntensity}
            style={StyleSheet.absoluteFill}
            pointerEvents="none"
          />

          <View style={styles.sheetInner}>
            {/* Fixed Top Header */}
            <View style={styles.header}>
              <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                <Text style={typography.telemetryLabel} numberOfLines={1}>
                  STELLAR EVOLUTION // SCORING ENGINE
                </Text>
                <Text
                  style={typography.h2}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.75}
                >
                  How Progression Works
                </Text>
              </View>
              <Pressable onPress={onClose} style={styles.closeBtn} hitSlop={8}>
                <X size={16} color={colors.textSecondary} />
              </Pressable>
            </View>

            {/* Demo Preview Banner + One-Tap Reset to Live Points */}
            {onSelectPreviewTier ? (
              <View style={styles.previewBannerRow}>
                <View style={styles.previewPill}>
                  <Sparkles size={11} color={colors.accentCyan} />
                  <Text style={styles.previewPillText}>DEMO PREVIEW • TAP TO SWITCH THEME</Text>
                </View>
                {previewTierId && onResetPreviewTier ? (
                  <Pressable
                    onPress={() => {
                      Haptics.selectionAsync().catch(() => {});
                      onResetPreviewTier();
                    }}
                    style={styles.resetLiveBtn}
                  >
                    <RotateCcw size={11} color={colors.textPrimary} />
                    <Text style={styles.resetLiveText}>
                      RESET TO LIVE PTS ({currentScore} PTS)
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            ) : null}

            {/* Flex-bounded ScrollView for smooth mobile & web wheel scrolling */}
            <ScrollView
              style={styles.scrollView}
              contentContainerStyle={styles.scrollContent}
              showsVerticalScrollIndicator={true}
              nestedScrollEnabled={true}
              bounces={Platform.OS === 'ios'}
            >
              {/* Formula & Worked Example */}
              <View style={styles.sectionBox}>
                <Text style={typography.telemetryLabel}>TRANSPARENT FORMULA</Text>
                <Text style={[typography.telemetryValue, { color: colors.stellarBlueWhite }]}>
                  Score = (10 Base × Role Multiplier) + Depth Bonuses
                </Text>
                <View style={styles.exampleBox}>
                  <Text style={typography.telemetryLabel}>EXAMPLE ENCOUNTER</Text>
                  <Text style={typography.bodyMuted}>
                    Student connects with a CTO + Shared Photo + Personal Note:
                  </Text>
                  <Text style={[typography.telemetryValue, { color: colors.stellarYellowStar }]}>
                    {workedExample.formulaDisplay}
                  </Text>
                </View>
              </View>

              {/* 5 Stellar Spectrum Tiers with Custom CelestialTierIcon */}
              <View style={styles.sectionBox}>
                <View style={styles.rowBetween}>
                  <Text style={typography.telemetryLabel}>5-TIER STELLAR SPECTRUM</Text>
                  <Text style={[typography.telemetryMeta, { color: colors.accentCyan }]}>
                    {currentScore} PTS
                  </Text>
                </View>
                {STELLAR_TIERS.map((tier) => {
                  const isEarnedCurrent =
                    currentScore >= tier.minScore &&
                    (tier.maxScore === null || currentScore <= tier.maxScore);
                  const isCurrent = previewTierId ? previewTierId === tier.id : isEarnedCurrent;
                  const rangeLabel =
                    tier.maxScore === null
                      ? `${tier.minScore}+ PTS`
                      : `${tier.minScore} – ${tier.maxScore} PTS`;

                  return (
                    <Pressable
                      key={tier.id}
                      disabled={!onSelectPreviewTier}
                      onPress={() => {
                        if (!onSelectPreviewTier) return;
                        Haptics.selectionAsync().catch(() => {});
                        onSelectPreviewTier(tier);
                      }}
                      style={({ pressed }) => [
                        styles.tierRow,
                        isCurrent && {
                          borderColor: tier.palette.ringColor,
                          backgroundColor: 'rgba(226, 238, 242, 0.09)',
                        },
                        pressed && onSelectPreviewTier && { opacity: 0.78 },
                      ]}
                    >
                      <CelestialStarVisual tier={tier.tierNumber} size={32} />
                      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                        <View style={styles.rowBetween}>
                          <View style={styles.tierNameWrap}>
                            <Text
                              style={[typography.planetTitle, { color: tier.color }]}
                              numberOfLines={1}
                            >
                              {tier.name}
                            </Text>
                            {isCurrent ? (
                              <View
                                style={[
                                  styles.currentPill,
                                  { borderColor: tier.palette.ringColor },
                                ]}
                              >
                                <Text style={[styles.currentPillText, { color: tier.color }]}>
                                  ACTIVE
                                </Text>
                              </View>
                            ) : onSelectPreviewTier ? (
                              <View style={styles.previewTag}>
                                <Text style={styles.previewTagText}>PREVIEW</Text>
                              </View>
                            ) : null}
                          </View>
                          <Text style={[typography.telemetryMeta, { color: tier.color }]}>
                            {rangeLabel}
                          </Text>
                        </View>
                        <Text style={[typography.telemetryLabel, { flexShrink: 1 }]}>
                          TIER 0{tier.tierNumber} · {tier.roleTag} · {tier.temperatureLabel}
                        </Text>
                      </View>
                    </Pressable>
                  );
                })}
              </View>

              {/* Role Multipliers */}
              <View style={styles.sectionBox}>
                <Text style={typography.telemetryLabel}>ROLE MULTIPLIERS (NETWORK REACH)</Text>
                {Object.values(ROLE_MULTIPLIERS).map((role) => (
                  <View key={role.level} style={styles.rowBetween}>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text style={typography.body}>{role.label}</Text>
                      <Text style={typography.telemetryMeta}>{role.examples}</Text>
                    </View>
                    <View style={[styles.multBadge, { borderColor: role.accentColor }]}>
                      <Text style={[styles.multText, { color: role.accentColor }]}>
                        x{role.multiplier.toFixed(1)}
                      </Text>
                    </View>
                  </View>
                ))}
              </View>

              {/* Depth Bonuses */}
              <View style={styles.sectionBox}>
                <Text style={typography.telemetryLabel}>RELATIONSHIP DEPTH BONUSES</Text>
                <View style={styles.bonusRow}>
                  <Camera size={14} color={colors.stellarBlueWhite} />
                  <Text style={[typography.body, { flex: 1, flexShrink: 1 }]}>
                    {DEPTH_BONUSES.sharedPhoto.label}
                  </Text>
                  <Text style={[typography.telemetryValue, { color: colors.stellarBlueWhite }]}>
                    +{DEPTH_BONUSES.sharedPhoto.points} PTS
                  </Text>
                </View>
                <View style={styles.bonusRow}>
                  <FileText size={14} color={colors.stellarOrangeStar} />
                  <Text style={[typography.body, { flex: 1, flexShrink: 1 }]}>
                    {DEPTH_BONUSES.personalNote.label}
                  </Text>
                  <Text style={[typography.telemetryValue, { color: colors.stellarOrangeStar }]}>
                    +{DEPTH_BONUSES.personalNote.points} PTS
                  </Text>
                </View>
              </View>

              {/* Anti-Spam & Fairness Protocol */}
              <View style={styles.sectionBox}>
                <View style={styles.bonusRow}>
                  <ShieldCheck size={14} color={colors.stellarBlueWhite} />
                  <Text style={typography.telemetryLabel}>ANTI-SPAM & FAIRNESS PROTOCOL</Text>
                </View>
                <View style={styles.bonusRow}>
                  <Lock size={12} color={colors.textSecondary} />
                  <Text style={[typography.bodyMuted, { flex: 1, flexShrink: 1 }]}>
                    Hash Re-Scan Lock: Email & phone hashed per event — re-scanning yields 0 PTS.
                  </Text>
                </View>
                <View style={styles.bonusRow}>
                  <Lock size={12} color={colors.textSecondary} />
                  <Text style={[typography.bodyMuted, { flex: 1, flexShrink: 1 }]}>
                    Single Encounter Cap: Max 1 base interaction score per person per event.
                  </Text>
                </View>
                <View style={styles.bonusRow}>
                  <Lock size={12} color={colors.textSecondary} />
                  <Text style={[typography.bodyMuted, { flex: 1, flexShrink: 1 }]}>
                    GPS & Session Verified: Check-ins within venue radius earn verified telemetry.
                  </Text>
                </View>
              </View>
            </ScrollView>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(11, 16, 27, 0.78)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.md,
  },
  sheet: {
    borderRadius: radii.card,
    borderWidth: glass.borderWidth,
    borderColor: colors.borderPearlescent,
    backgroundColor: colors.surfaceGlass,
    overflow: 'hidden',
    zIndex: 2,
  },
  sheetInner: {
    flex: 1,
    minHeight: 0,
    padding: spacing.lg,
    backgroundColor: colors.surfaceGlass,
    gap: spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.sm,
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderPearlescent,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.borderPearlescent,
    backgroundColor: 'rgba(11, 16, 27, 0.65)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewBannerRow: {
    gap: spacing.xs,
  },
  previewPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: radii.xs,
    borderWidth: 1,
    borderColor: colors.cyanBorder,
    backgroundColor: colors.cyanGlow,
    maxWidth: '100%',
  },
  previewPillText: {
    fontFamily: fonts.mono,
    fontSize: 9,
    letterSpacing: 0.8,
    color: colors.accentCyan,
    flexShrink: 1,
  },
  resetLiveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: radii.xs,
    borderWidth: 1,
    borderColor: colors.borderPearlescent,
    backgroundColor: 'rgba(11, 16, 27, 0.72)',
  },
  resetLiveText: {
    fontFamily: fonts.mono,
    fontSize: 9,
    letterSpacing: 0.7,
    color: colors.textPrimary,
  },
  previewTag: {
    borderWidth: 1,
    borderColor: colors.borderPearlescent,
    borderRadius: 4,
    paddingHorizontal: 5,
    paddingVertical: 1,
    backgroundColor: 'rgba(11, 16, 27, 0.5)',
  },
  previewTagText: {
    fontFamily: fonts.mono,
    fontSize: 8,
    letterSpacing: 0.7,
    color: colors.textSecondary,
  },
  scrollView: {
    flex: 1,
    minHeight: 0,
  },
  scrollContent: {
    gap: spacing.md,
    paddingBottom: 28,
  },
  sectionBox: {
    backgroundColor: 'rgba(11, 16, 27, 0.55)',
    borderWidth: 1,
    borderColor: colors.borderPearlescent,
    borderRadius: radii.md,
    padding: spacing.md,
    gap: spacing.sm,
  },
  exampleBox: {
    backgroundColor: 'rgba(28, 37, 54, 0.65)',
    borderRadius: radii.sm,
    padding: spacing.sm,
    gap: 4,
    marginTop: 4,
  },
  tierRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.xs + 2,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  tierNameWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 1,
  },
  currentPill: {
    borderWidth: 1,
    borderRadius: 4,
    paddingHorizontal: 5,
    paddingVertical: 1,
    backgroundColor: 'rgba(11, 16, 27, 0.65)',
  },
  currentPillText: {
    fontFamily: fonts.mono,
    fontSize: 8,
    letterSpacing: 0.7,
  },
  rowBetween: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  multBadge: {
    borderWidth: 1,
    borderRadius: radii.xs,
    paddingHorizontal: 8,
    paddingVertical: 3,
    backgroundColor: 'rgba(11, 16, 27, 0.65)',
  },
  multText: {
    fontFamily: fonts.mono,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  bonusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
});
