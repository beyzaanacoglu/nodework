import React from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { BlurView } from 'expo-blur';
import { Camera, FileText, Lock, Mic, ShieldCheck, X } from 'lucide-react-native';
import { colors, fonts, glass, radii, spacing, typography } from '../../theme/theme';
import { STELLAR_TIERS } from '../../constants/stellarTiers';
import {
  calculateNetworkScore,
  DEPTH_BONUSES,
  ROLE_MULTIPLIERS,
} from '../../utils/calculateNetworkScore';
import { StellarPlanetOrb } from './StellarPlanetOrb';

interface ScoreBreakdownSheetProps {
  visible: boolean;
  currentScore: number;
  onClose: () => void;
}

/**
 * Interactive frosted-glass guide explaining:
 * 1. The 5 Astrophysical Stellar Tiers (Red Dwarf -> Blue-White Giant)
 * 2. Role Multipliers (x1.0 -> x3.0)
 * 3. Relationship Depth Bonuses (+15 Photo, +10 Audio, +5 Note)
 * 4. Transparent Worked Example & Anti-Spam Fairness Protocol
 */
export function ScoreBreakdownSheet({
  visible,
  currentScore,
  onClose,
}: ScoreBreakdownSheetProps) {
  const workedExample = calculateNetworkScore({
    seniority: 'c_level',
    hasSharedPhoto: true,
    hasAudioMemo: true,
  });

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <BlurView tint="dark" intensity={30} style={StyleSheet.absoluteFill} />
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />

        <View style={styles.sheet}>
          <BlurView
            tint={glass.blurTint}
            intensity={glass.modalIntensity}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.sheetInner}>
            {/* Header */}
            <View style={styles.header}>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={typography.telemetryLabel}>STELLAR EVOLUTION // SCORING ENGINE</Text>
                <Text style={typography.h2}>How Progression Works</Text>
              </View>
              <Pressable onPress={onClose} style={styles.closeBtn}>
                <X size={16} color={colors.textSecondary} />
              </Pressable>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.scrollContent}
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
                    Student connects with a CTO + Shared Photo + Audio Memo:
                  </Text>
                  <Text style={[typography.telemetryValue, { color: colors.stellarYellowStar }]}>
                    {workedExample.formulaDisplay}
                  </Text>
                </View>
              </View>

              {/* 5 Stellar Spectrum Tiers */}
              <View style={styles.sectionBox}>
                <Text style={typography.telemetryLabel}>5-TIER STELLAR SPECTRUM</Text>
                {STELLAR_TIERS.map((tier) => {
                  const isCurrent =
                    currentScore >= tier.minScore &&
                    (tier.maxScore === null || currentScore <= tier.maxScore);
                  const rangeLabel =
                    tier.maxScore === null
                      ? `${tier.minScore}+ PTS`
                      : `${tier.minScore} – ${tier.maxScore} PTS`;

                  return (
                    <View
                      key={tier.id}
                      style={[
                        styles.tierRow,
                        isCurrent && {
                          borderColor: tier.palette.ringColor,
                          backgroundColor: 'rgba(226, 238, 242, 0.06)',
                        },
                      ]}
                    >
                      <StellarPlanetOrb tierId={tier.id} size={52} axisDots={tier.baseAxisDots} />
                      <View style={{ flex: 1, gap: 2 }}>
                        <View style={styles.rowBetween}>
                          <Text style={[typography.planetTitle, { color: tier.color }]}>
                            {tier.name}
                          </Text>
                          <Text style={[typography.telemetryMeta, { color: tier.color }]}>
                            {rangeLabel}
                          </Text>
                        </View>
                        <Text style={typography.telemetryLabel}>
                          {tier.roleTag} · {tier.temperatureLabel}
                        </Text>
                      </View>
                    </View>
                  );
                })}
              </View>

              {/* Role Multipliers */}
              <View style={styles.sectionBox}>
                <Text style={typography.telemetryLabel}>ROLE MULTIPLIERS (NETWORK REACH)</Text>
                {Object.values(ROLE_MULTIPLIERS).map((role) => (
                  <View key={role.level} style={styles.rowBetween}>
                    <View style={{ flex: 1 }}>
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
                  <Text style={[typography.body, { flex: 1 }]}>
                    {DEPTH_BONUSES.sharedPhoto.label}
                  </Text>
                  <Text style={[typography.telemetryValue, { color: colors.stellarBlueWhite }]}>
                    +{DEPTH_BONUSES.sharedPhoto.points} PTS
                  </Text>
                </View>
                <View style={styles.bonusRow}>
                  <Mic size={14} color={colors.stellarYellowStar} />
                  <Text style={[typography.body, { flex: 1 }]}>
                    {DEPTH_BONUSES.audioMemo.label}
                  </Text>
                  <Text style={[typography.telemetryValue, { color: colors.stellarYellowStar }]}>
                    +{DEPTH_BONUSES.audioMemo.points} PTS
                  </Text>
                </View>
                <View style={styles.bonusRow}>
                  <FileText size={14} color={colors.stellarOrangeStar} />
                  <Text style={[typography.body, { flex: 1 }]}>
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
                  <Text style={[typography.bodyMuted, { flex: 1 }]}>
                    Hash Re-Scan Lock: Email & phone hashed per event — re-scanning yields 0 PTS.
                  </Text>
                </View>
                <View style={styles.bonusRow}>
                  <Lock size={12} color={colors.textSecondary} />
                  <Text style={[typography.bodyMuted, { flex: 1 }]}>
                    Single Encounter Cap: Max 1 base interaction score per person per event.
                  </Text>
                </View>
                <View style={styles.bonusRow}>
                  <Lock size={12} color={colors.textSecondary} />
                  <Text style={[typography.bodyMuted, { flex: 1 }]}>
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
    justifyContent: 'flex-end',
  },
  sheet: {
    maxHeight: '86%',
    borderTopLeftRadius: radii.card,
    borderTopRightRadius: radii.card,
    borderWidth: glass.borderWidth,
    borderColor: colors.borderPearlescent,
    backgroundColor: colors.surfaceGlass,
    overflow: 'hidden',
  },
  sheetInner: {
    padding: spacing.lg,
    backgroundColor: colors.surfaceGlass,
    gap: spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderPearlescent,
  },
  closeBtn: {
    width: 30,
    height: 30,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.borderPearlescent,
    backgroundColor: 'rgba(11, 16, 27, 0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    gap: spacing.md,
    paddingBottom: spacing.xl,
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
    padding: spacing.xs,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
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
