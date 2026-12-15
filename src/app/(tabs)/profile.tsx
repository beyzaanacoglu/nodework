import React, { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import * as Haptics from 'expo-haptics';
import {
  Archive,
  ArrowRight,
  Calendar,
  Camera,
  Check,
  LogOut,
  Mail,
  MapPin,
  Palette,
  Phone,
  Radio,
  RotateCcw,
  ShieldCheck,
  Trash2,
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
import { useAuthStore } from '../../store/useAuthStore';
import { useEventArena } from '../../hooks/useEventArena';
import { useEventArenaStore } from '../../store/useEventArenaStore';
import { useThemeStore } from '../../store/useThemeStore';
import { useActiveTheme } from '../../hooks/useActiveTheme';
import { useResponsiveLayout } from '../../hooks/useResponsiveLayout';
import { isSupabaseConfigured } from '../../services/supabase';
import { isOCRConfigured } from '../../services/ocrService';
import { ScoreBreakdownSheet, TierProgressionCard } from '../../components/stellar';
import { KvkkPrivacyModal } from '../../components/legal/KvkkPrivacyModal';
import { formatEventDate } from '../../utils/eventLifecycle';

export default function ProfileScreen() {
  const router = useRouter();
  const profile = useAuthStore((s) => s.profile);
  const networkPts = useAuthStore((s) => s.networkPts);
  const isDemoMode = useAuthStore((s) => s.isDemoMode);
  const updateProfile = useAuthStore((s) => s.updateProfile);
  const uploadAvatar = useAuthStore((s) => s.uploadAvatar);
  const signOut = useAuthStore((s) => s.signOut);
  const deleteAccount = useAuthStore((s) => s.deleteAccount);
  const resetDemoData = useAuthStore((s) => s.resetDemoData);
  const { myLeaderboardEntry, myCheckIn } = useEventArena();
  const pastEvents = useEventArenaStore((s) => s.pastEvents);
  const refreshPastEvents = useEventArenaStore((s) => s.refreshPastEvents);

  const useAdaptiveTierTheme = useThemeStore((s) => s.useAdaptiveTierTheme);
  const toggleAdaptiveTierTheme = useThemeStore((s) => s.toggleAdaptiveTierTheme);
  const demoPreviewTierId = useThemeStore((s) => s.demoPreviewTierId);
  const setDemoPreviewTier = useThemeStore((s) => s.setDemoPreviewTier);
  const active = useActiveTheme();
  const layout = useResponsiveLayout();

  const [displayName, setDisplayName] = useState(profile?.displayName ?? '');
  const [title, setTitle] = useState(profile?.title ?? '');
  const [company, setCompany] = useState(profile?.company ?? '');
  const [phone, setPhone] = useState(profile?.phone ?? '');
  const [linkedinUrl, setLinkedinUrl] = useState(profile?.linkedinUrl ?? '');
  const [saving, setSaving] = useState(false);
  const [breakdownOpen, setBreakdownOpen] = useState(false);
  const [kvkkOpen, setKvkkOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteConfirmed, setDeleteConfirmed] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [saveToastMessage, setSaveToastMessage] = useState<string | null>(null);

  useEffect(() => {
    setDisplayName(profile?.displayName ?? '');
    setTitle(profile?.title ?? '');
    setCompany(profile?.company ?? '');
    setPhone(profile?.phone ?? '');
    setLinkedinUrl(profile?.linkedinUrl ?? '');
  }, [profile]);

  useEffect(() => {
    if (isDemoMode || !isSupabaseConfigured() || !profile?.uid) return;
    refreshPastEvents(profile.uid).catch(() => {});
  }, [isDemoMode, profile?.uid, refreshPastEvents]);

  const handleToggleTheme = () => {
    Haptics.selectionAsync().catch(() => {});
    toggleAdaptiveTierTheme();
  };

  const handleSave = async () => {
    const cleanName = displayName.normalize('NFC').trim();
    const cleanTitle = title.normalize('NFC').trim();
    const cleanCompany = company.normalize('NFC').trim();
    const cleanPhone = phone.normalize('NFC').trim();
    const cleanLinkedin = linkedinUrl.normalize('NFC').trim();

    if (!cleanName) {
      Alert.alert('Name Required', 'Please enter a valid full name.');
      return;
    }

    if (isDemoMode) {
      const currentUid = profile?.uid;
      useAuthStore.setState((s) => ({
        profile: s.profile
          ? {
              ...s.profile,
              displayName: cleanName,
              title: cleanTitle,
              company: cleanCompany,
              phone: cleanPhone,
              linkedinUrl: cleanLinkedin,
              updatedAt: Date.now(),
            }
          : null,
      }));

      if (currentUid) {
        useEventArenaStore.setState((arena) => {
          const updateLb = (list: typeof arena.leaderboard) =>
            list.map((entry) =>
              entry.uid === currentUid ? { ...entry, displayName: cleanName } : entry
            );
          const updateCi = (list: typeof arena.checkIns) =>
            list.map((ci) =>
              ci.uid === currentUid
                ? { ...ci, displayName: cleanName, title: cleanTitle, company: cleanCompany }
                : ci
            );

          const nextCache = Object.fromEntries(
            Object.entries(arena.roomCacheByEventId).map(([evId, room]) => [
              evId,
              {
                ...room,
                leaderboard: updateLb(room.leaderboard),
                checkIns: updateCi(room.checkIns),
              },
            ])
          );

          const nextFeed = Object.fromEntries(
            Object.entries(arena.demoFeedPostsByEventId).map(([evId, posts]) => [
              evId,
              posts.map((p) =>
                p.authorUid === currentUid
                  ? {
                      ...p,
                      authorName: cleanName,
                      authorTitle: cleanTitle,
                      authorCompany: cleanCompany,
                    }
                  : p
              ),
            ])
          );

          return {
            leaderboard: updateLb(arena.leaderboard),
            checkIns: updateCi(arena.checkIns),
            roomCacheByEventId: nextCache,
            demoFeedPostsByEventId: nextFeed,
          };
        });
      }

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      setSaveToastMessage('Profile updated.');
      return;
    }
    setSaving(true);
    try {
      await updateProfile({
        displayName: cleanName,
        title: cleanTitle,
        company: cleanCompany,
        phone: cleanPhone,
        linkedinUrl: cleanLinkedin,
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      setSaveToastMessage('Profile saved.');
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Update failed.');
    } finally {
      setSaving(false);
    }
  };

  const handlePickAvatar = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return;
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });
    if (res.canceled || !res.assets?.[0]?.uri) return;
    if (isDemoMode) {
      useAuthStore.setState((s) => ({
        profile: s.profile ? { ...s.profile, photoUrl: res.assets[0].uri } : null,
      }));
      return;
    }
    await uploadAvatar(res.assets[0].uri);
  };

  const liveNetworkPts = Math.max(networkPts, myLeaderboardEntry?.score ?? 0);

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
          {/* Top Header: Display Name, Tier Tag & Dual-Mode Theme Toggle */}
          <View style={styles.header}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={typography.telemetryLabel} numberOfLines={1}>
                TIER 0{active.tier.tierNumber} • {active.tier.roleTag}
              </Text>
              <Text
                style={[typography.h1, { fontSize: layout.h1FontSize }]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.75}
              >
                {profile?.displayName || 'Operator'}
              </Text>
            </View>
            {isDemoMode ? <TelemetryBadge label="DEMO" tone="neutral" /> : null}
          </View>

          {/* Dual-Mode Theme Engine Toggle (NEUTRAL VIEW / ADAPTIVE TIER GLOW) */}
          <GlassBlockCard padded={false}>
            <View style={styles.themeToggleRow}>
              <View style={styles.themeLeft}>
                <Palette size={15} color={active.primaryAccent} />
                <View style={{ flex: 1 }}>
                  <Text style={typography.telemetryLabel}>GLASS THEME ENGINE</Text>
                  <Text style={typography.telemetryMeta}>
                    {useAdaptiveTierTheme
                      ? `Adaptive Tier Glow (${active.tier.name})`
                      : 'Minimalist Pearl-Silver (Default)'}
                  </Text>
                </View>
              </View>
              <Pressable
                onPress={handleToggleTheme}
                style={[
                  styles.modePill,
                  {
                    borderColor: active.badgeBorder,
                    backgroundColor: active.primaryGlow,
                  },
                ]}
              >
                <Text style={[styles.modePillText, { color: active.primaryAccent }]}>
                  {useAdaptiveTierTheme ? 'ADAPTIVE GLOW' : 'NEUTRAL VIEW'}
                </Text>
              </Pressable>
            </View>
            {isDemoMode && demoPreviewTierId ? (
              <View style={styles.previewResetBar}>
                <Text style={[typography.telemetryLabel, { color: active.primaryAccent, flex: 1 }]}>
                  DEMO PREVIEW: {active.tier.name.toUpperCase()}
                </Text>
                <Pressable
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => {});
                    setDemoPreviewTier(null);
                    setSaveToastMessage(`Restored live tier (${liveNetworkPts} PTS)`);
                  }}
                  style={styles.resetLivePill}
                >
                  <RotateCcw size={11} color={colors.textPrimary} />
                  <Text style={styles.resetLivePillText}>
                    RESET TO LIVE PTS ({liveNetworkPts} PTS)
                  </Text>
                </Pressable>
              </View>
            ) : null}
          </GlassBlockCard>

          {/* Hero 3D Glass-Block Stellar Tier Card */}
          <TierProgressionCard
            score={liveNetworkPts}
            rank={myLeaderboardEntry?.rank}
            gpsSessionVerified={Boolean(myCheckIn?.gpsVerified)}
            onPressBreakdown={() => setBreakdownOpen(true)}
          />

          {/* Past Events / Orbit Archive Section */}
          <View style={styles.archiveSection}>
            <View style={styles.archiveHeader}>
              <View style={styles.archiveHeaderLeft}>
                <Archive size={14} color={active.primaryAccent} />
                <Text style={typography.telemetryLabel}>PAST EVENTS // ORBIT ARCHIVE</Text>
              </View>
              <TelemetryBadge
                label={`${pastEvents.length} ARCHIVED`}
                tone="neutral"
              />
            </View>

            {pastEvents.length === 0 ? (
              <GlassBlockCard>
                <View style={{ gap: 4 }}>
                  <Text style={typography.h3}>No Archived Events Yet</Text>
                  <Text style={typography.bodyMuted}>
                    Events you check into will appear here in read-only archive mode once their
                    event day concludes.
                  </Text>
                </View>
              </GlassBlockCard>
            ) : (
              pastEvents.map((item) => (
                <Pressable
                  key={item.event.id}
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => {});
                    router.push(`/event-archive/${item.event.id}`);
                  }}
                >
                  <GlassBlockCard>
                    <View style={styles.pastCardInner}>
                      <View style={styles.pastTopRow}>
                        <TelemetryBadge
                          label={formatEventDate(item.event.endsAt)}
                          tone="neutral"
                          icon={<Calendar size={10} color={active.steelSlate} />}
                        />
                        <TelemetryBadge label={item.event.code} tone="neutral" />
                      </View>

                      <Text style={typography.h3} numberOfLines={2}>
                        {item.event.name}
                      </Text>

                      <View style={styles.pastMetaRow}>
                        <MapPin size={11} color={active.steelSlate} />
                        <Text style={typography.telemetryMeta} numberOfLines={1}>
                          {item.event.venueName}
                        </Text>
                      </View>

                      <View style={styles.pastFooter}>
                        <Text style={typography.telemetryMeta}>
                          {item.connectionsCount} NODES · {item.postsCount} POSTS
                        </Text>
                        <View style={styles.archiveLinkRow}>
                          <Text
                            style={[styles.archiveLinkText, { color: active.primaryAccent }]}
                          >
                            View Feed Archive
                          </Text>
                          <ArrowRight size={12} color={active.primaryAccent} />
                        </View>
                      </View>
                    </View>
                  </GlassBlockCard>
                </Pressable>
              ))
            )}
          </View>

          {/* Secondary 3D Glass-Block Contact & Verified Payload Card */}
          <GlassBlockCard>
            <View style={{ gap: spacing.md }}>
              <View style={styles.avatarRow}>
                <OrbitalAvatar
                  name={profile?.displayName ?? 'NW'}
                  photoUrl={profile?.photoUrl}
                  size={68}
                  ringColor={active.primaryAccent}
                  ringWidth={2}
                />
                <View style={{ flex: 1, gap: 6 }}>
                  <Text style={typography.h3}>{profile?.displayName}</Text>
                  <Text style={typography.telemetryMeta} numberOfLines={1}>
                    {profile?.email}
                  </Text>
                  <TelemetryButton
                    label="UPDATE AVATAR"
                    onPress={handlePickAvatar}
                    variant="carbon"
                    size="sm"
                    icon={<Camera size={12} color={active.primaryAccent} />}
                  />
                </View>
              </View>

              <View style={styles.shareStatusRow}>
                <TelemetryBadge
                  label={profile?.phone ? 'PHONE READY TO SHARE' : 'ADD PHONE'}
                  tone={profile?.phone ? 'cyan' : 'neutral'}
                  icon={<Phone size={10} color={active.primaryAccent} />}
                />
                <TelemetryBadge
                  label="EMAIL VERIFIED"
                  tone="cyan"
                  icon={<Mail size={10} color={active.primaryAccent} />}
                />
              </View>
            </View>
          </GlassBlockCard>

          {/* Identity Parameters Editor */}
          <GlassBlockCard>
            <View style={{ gap: spacing.md }}>
              <Text style={typography.telemetryLabel}>IDENTITY PARAMETERS</Text>
              <TelemetryInput
                label="FULL NAME"
                value={displayName}
                onChangeText={setDisplayName}
                keyboardType="default"
                autoCorrect={false}
              />
              <TelemetryInput
                label="ROLE / TITLE"
                value={title}
                onChangeText={setTitle}
                keyboardType="default"
                autoCorrect={false}
              />
              <TelemetryInput
                label="UNIVERSITY / COMPANY"
                value={company}
                onChangeText={setCompany}
                keyboardType="default"
                autoCorrect={false}
              />
              <TelemetryInput
                label="VERIFIED PHONE"
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
              />
              <TelemetryInput
                label="LINKEDIN / PORTFOLIO URL"
                value={linkedinUrl}
                onChangeText={setLinkedinUrl}
                autoCapitalize="none"
              />
              <TelemetryButton
                label="SAVE PROFILE"
                onPress={handleSave}
                loading={saving}
                variant="cyan"
              />
            </View>
          </GlassBlockCard>

          {/* System Diagnostics */}
          <GlassBlockCard>
            <View style={{ gap: spacing.sm }}>
              <Text style={typography.telemetryLabel}>SYSTEM DIAGNOSTICS</Text>
              <View style={styles.diagRow}>
                <TelemetryBadge
                  label={isSupabaseConfigured() ? 'SUPABASE ONLINE' : 'DEMO TELEMETRY MODE'}
                  tone={isSupabaseConfigured() ? 'cyan' : 'neutral'}
                  icon={<Radio size={10} color={active.steelSlate} />}
                />
                <TelemetryBadge
                  label={isOCRConfigured() ? 'OCR.SPACE READY' : 'OCR .ENV PENDING'}
                  tone={isOCRConfigured() ? 'cyan' : 'neutral'}
                  icon={<ShieldCheck size={10} color={active.steelSlate} />}
                />
              </View>
            </View>
          </GlassBlockCard>

          <TelemetryButton
            label="KVKK AYDINLATMA METNİ & GİZLİLİK"
            onPress={() => setKvkkOpen(true)}
            variant="carbon"
            icon={<ShieldCheck size={14} color="#D8B4FE" />}
          />

          {isDemoMode ? (
            <TelemetryButton
              label="RESET DEMO DATA"
              onPress={() => {
                resetDemoData()
                  .then(() => Alert.alert('Demo Reset', 'Demo state restored to defaults.'))
                  .catch(() => {});
              }}
              variant="carbon"
              icon={<RotateCcw size={14} color={colors.textSecondary} />}
            />
          ) : null}

          <TelemetryButton
            label={isDemoMode ? 'EXIT DEMO CONSOLE' : 'SIGN OUT'}
            onPress={signOut}
            variant="ghost"
            icon={<LogOut size={14} color={colors.textSecondary} />}
          />

          {/* Danger Zone: KVKK Madde 11 Account Deletion */}
          <GlassBlockCard rimColor="rgba(239, 68, 68, 0.34)">
            <View style={{ gap: spacing.sm }}>
              <Text style={[typography.telemetryLabel, { color: '#F87171' }]}>
                DANGER ZONE // VERİ VE HESAP YÖNETİMİ
              </Text>
              <Text style={typography.telemetryMeta}>
                6698 sayılı KVKK Madde 11 kapsamında hesabınızı ve tüm verilerinizi kalıcı olarak silebilirsiniz.
              </Text>
              <Pressable
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  setDeleteConfirmed(false);
                  setDeleteModalOpen(true);
                }}
                style={({ pressed }) => [styles.deleteAccountBtn, pressed && { opacity: 0.78 }]}
                accessibilityRole="button"
                accessibilityLabel="Delete Account"
              >
                <Trash2 size={14} color="#F87171" />
                <Text style={styles.deleteAccountBtnText}>DELETE ACCOUNT</Text>
              </Pressable>
            </View>
          </GlassBlockCard>
        </ScrollView>

        <ScoreBreakdownSheet
          visible={breakdownOpen}
          currentScore={liveNetworkPts}
          previewTierId={isDemoMode ? demoPreviewTierId : null}
          onSelectPreviewTier={
            isDemoMode
              ? (tier) => {
                  setDemoPreviewTier(tier.id);
                  setBreakdownOpen(false);
                  setSaveToastMessage(`DEMO PREVIEW: ADAPTIVE GLOW → ${tier.name.toUpperCase()}`);
                }
              : undefined
          }
          onResetPreviewTier={
            isDemoMode
              ? () => {
                  setDemoPreviewTier(null);
                  setBreakdownOpen(false);
                  setSaveToastMessage(`Restored live tier (${liveNetworkPts} PTS)`);
                }
              : undefined
          }
          onClose={() => setBreakdownOpen(false)}
        />

        <KvkkPrivacyModal visible={kvkkOpen} onClose={() => setKvkkOpen(false)} />

        {/* KVKK Madde 11 Permanent Account Deletion Confirmation Modal */}
        <TelemetryModal
          visible={deleteModalOpen}
          title="Hesabını Kalıcı Olarak Sil?"
          subtitle="6698 SAYILI KVKK MADDE 11"
          accent="crimson"
          onClose={() => {
            if (!deletingAccount) setDeleteModalOpen(false);
          }}
        >
          <Text style={styles.deleteModalBody}>
            Bu işlem geri alınamaz. Profil bilgileriniz, oluşturduğunuz tüm bağlantılar (Nodes),
            özel kasa notlarınız (Private Vault) ve etkinlik check-in kayıtlarınız 6698 sayılı KVKK
            kapsamında kalıcı olarak silinecektir.
          </Text>

          <Pressable
            onPress={() => setDeleteConfirmed((v) => !v)}
            style={styles.deleteConfirmRow}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: deleteConfirmed }}
          >
            <View
              style={[
                styles.deleteCheckbox,
                deleteConfirmed && styles.deleteCheckboxChecked,
              ]}
            >
              {deleteConfirmed ? <Check size={12} color="#FFFFFF" strokeWidth={3} /> : null}
            </View>
            <Text style={styles.deleteConfirmText}>
              Tüm verilerimin kalıcı olarak silineceğini onaylıyorum.
            </Text>
          </Pressable>

          <View style={styles.deleteModalActions}>
            <TelemetryButton
              label="CANCEL"
              onPress={() => setDeleteModalOpen(false)}
              disabled={deletingAccount}
              variant="ghost"
              size="md"
              style={{ flex: 1 }}
            />
            <Pressable
              onPress={async () => {
                if (!deleteConfirmed || deletingAccount) return;
                setDeletingAccount(true);
                try {
                  await deleteAccount();
                  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
                    () => {}
                  );
                  setDeleteModalOpen(false);
                  router.replace('/(auth)/login' as never);
                } finally {
                  setDeletingAccount(false);
                }
              }}
              disabled={!deleteConfirmed || deletingAccount}
              style={({ pressed }) => [
                styles.permDeleteBtn,
                (!deleteConfirmed || deletingAccount) && styles.permDeleteBtnDisabled,
                pressed && deleteConfirmed && { opacity: 0.85 },
              ]}
              accessibilityRole="button"
              accessibilityLabel="Permanently Delete Account"
            >
              <Trash2 size={13} color="#FFFFFF" />
              <Text style={styles.permDeleteBtnText}>
                {deletingAccount ? 'DELETING...' : 'PERMANENTLY DELETE'}
              </Text>
            </Pressable>
          </View>
        </TelemetryModal>

        <LilacGlassToast
          visible={Boolean(saveToastMessage)}
          message={saveToastMessage ?? ''}
          durationMs={3500}
          onDismiss={() => setSaveToastMessage(null)}
        />
      </SafeAreaView>
    </CosmosBackdrop>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { paddingTop: spacing.md, gap: spacing.md },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  themeToggleRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
    gap: spacing.sm,
  },
  themeLeft: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flex: 1, minWidth: 160 },
  modePill: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: radii.sm,
    borderWidth: 1,
  },
  modePillText: {
    fontFamily: fonts.mono,
    fontSize: 10,
    letterSpacing: 0.8,
  },
  previewResetBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.sm,
    paddingTop: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: colors.borderPearlescent,
  },
  resetLivePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: radii.xs,
    borderWidth: 1,
    borderColor: colors.borderPearlescent,
    backgroundColor: 'rgba(11, 16, 27, 0.72)',
  },
  resetLivePillText: {
    fontFamily: fonts.mono,
    fontSize: 9,
    letterSpacing: 0.7,
    color: colors.textPrimary,
  },
  avatarRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  shareStatusRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.borderPearlescent,
  },
  diagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  archiveSection: { gap: spacing.sm },
  archiveHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  archiveHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  pastCardInner: { gap: spacing.xs },
  pastTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  pastMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  pastFooter: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
    marginTop: spacing.xs,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.borderPearlescent,
  },
  archiveLinkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  archiveLinkText: {
    fontFamily: fonts.mono,
    fontSize: 11,
    letterSpacing: 0.4,
  },
  deleteAccountBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 11,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.48)',
    backgroundColor: 'rgba(239, 68, 68, 0.10)',
  },
  deleteAccountBtnText: {
    fontFamily: fonts.mono,
    fontSize: 11,
    letterSpacing: 0.8,
    color: '#F87171',
  },
  deleteModalBody: {
    fontSize: 13,
    lineHeight: 19,
    color: colors.textSecondary,
  },
  deleteConfirmRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    padding: spacing.sm + 2,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.28)',
    backgroundColor: 'rgba(239, 68, 68, 0.06)',
  },
  deleteCheckbox: {
    width: 18,
    height: 18,
    marginTop: 1,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: 'rgba(248, 113, 113, 0.65)',
    backgroundColor: 'rgba(11, 16, 27, 0.75)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteCheckboxChecked: {
    backgroundColor: '#EF4444',
    borderColor: '#EF4444',
  },
  deleteConfirmText: {
    flex: 1,
    flexShrink: 1,
    fontSize: 12,
    lineHeight: 17,
    color: colors.textPrimary,
  },
  deleteModalActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  permDeleteBtn: {
    flex: 1.4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 44,
    borderRadius: radii.sm,
    backgroundColor: '#EF4444',
    borderWidth: 1,
    borderColor: 'rgba(252, 165, 165, 0.45)',
    paddingHorizontal: 10,
  },
  permDeleteBtnDisabled: {
    opacity: 0.42,
  },
  permDeleteBtnText: {
    fontFamily: fonts.mono,
    fontSize: 10.5,
    letterSpacing: 0.6,
    color: '#FFFFFF',
  },
});
