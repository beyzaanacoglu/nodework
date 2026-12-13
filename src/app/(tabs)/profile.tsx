import React, { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import * as Haptics from 'expo-haptics';
import {
  Camera,
  LogOut,
  Mail,
  Palette,
  Phone,
  Radio,
  ShieldCheck,
} from 'lucide-react-native';
import { colors, fonts, radii, spacing, typography } from '../../theme/theme';
import {
  CosmosBackdrop,
  GlassBlockCard,
  OrbitalAvatar,
  TelemetryBadge,
  TelemetryButton,
  TelemetryInput,
} from '../../components/ui';
import { useAuthStore } from '../../store/useAuthStore';
import { useEventArena } from '../../hooks/useEventArena';
import { useThemeStore } from '../../store/useThemeStore';
import { useActiveTheme } from '../../hooks/useActiveTheme';
import { isSupabaseConfigured } from '../../services/supabase';
import { isOCRConfigured } from '../../services/ocrService';
import { ScoreBreakdownSheet, TierProgressionCard } from '../../components/stellar';

export default function ProfileScreen() {
  const profile = useAuthStore((s) => s.profile);
  const isDemoMode = useAuthStore((s) => s.isDemoMode);
  const updateProfile = useAuthStore((s) => s.updateProfile);
  const uploadAvatar = useAuthStore((s) => s.uploadAvatar);
  const signOut = useAuthStore((s) => s.signOut);
  const { myLeaderboardEntry, myCheckIn } = useEventArena();

  const useAdaptiveTierTheme = useThemeStore((s) => s.useAdaptiveTierTheme);
  const toggleAdaptiveTierTheme = useThemeStore((s) => s.toggleAdaptiveTierTheme);
  const active = useActiveTheme();

  const [displayName, setDisplayName] = useState(profile?.displayName ?? '');
  const [title, setTitle] = useState(profile?.title ?? '');
  const [company, setCompany] = useState(profile?.company ?? '');
  const [phone, setPhone] = useState(profile?.phone ?? '');
  const [linkedinUrl, setLinkedinUrl] = useState(profile?.linkedinUrl ?? '');
  const [saving, setSaving] = useState(false);
  const [breakdownOpen, setBreakdownOpen] = useState(false);

  useEffect(() => {
    setDisplayName(profile?.displayName ?? '');
    setTitle(profile?.title ?? '');
    setCompany(profile?.company ?? '');
    setPhone(profile?.phone ?? '');
    setLinkedinUrl(profile?.linkedinUrl ?? '');
  }, [profile]);

  const handleToggleTheme = () => {
    Haptics.selectionAsync().catch(() => {});
    toggleAdaptiveTierTheme();
  };

  const handleSave = async () => {
    if (isDemoMode) {
      useAuthStore.setState((s) => ({
        profile: s.profile
          ? { ...s.profile, displayName, title, company, phone, linkedinUrl }
          : null,
      }));
      Alert.alert('Updated (Demo)', 'Operator profile telemetry updated.');
      return;
    }
    setSaving(true);
    try {
      await updateProfile({ displayName, title, company, phone, linkedinUrl });
      Alert.alert('Saved', 'Profile updated.');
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

  return (
    <CosmosBackdrop>
      <SafeAreaView style={styles.safe} edges={['top']}>
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          {/* Top Header: Display Name, Tier Tag & Dual-Mode Theme Toggle */}
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Text style={typography.telemetryLabel}>
                TIER 0{active.tier.tierNumber} • {active.tier.roleTag}
              </Text>
              <Text style={typography.h1} numberOfLines={1}>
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
          </GlassBlockCard>

          {/* Hero 3D Glass-Block Stellar Tier Card */}
          <TierProgressionCard
            score={myLeaderboardEntry?.score ?? 0}
            rank={myLeaderboardEntry?.rank}
            gpsSessionVerified={Boolean(myCheckIn?.gpsVerified)}
            onPressBreakdown={() => setBreakdownOpen(true)}
          />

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
              <TelemetryInput label="FULL NAME" value={displayName} onChangeText={setDisplayName} />
              <TelemetryInput label="ROLE / TITLE" value={title} onChangeText={setTitle} />
              <TelemetryInput label="UNIVERSITY / COMPANY" value={company} onChangeText={setCompany} />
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
            label={isDemoMode ? 'EXIT DEMO CONSOLE' : 'SIGN OUT'}
            onPress={signOut}
            variant="ghost"
            icon={<LogOut size={14} color={colors.textSecondary} />}
          />
        </ScrollView>

        <ScoreBreakdownSheet
          visible={breakdownOpen}
          currentScore={myLeaderboardEntry?.score ?? 0}
          onClose={() => setBreakdownOpen(false)}
        />
      </SafeAreaView>
    </CosmosBackdrop>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxl },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  themeToggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
    gap: spacing.sm,
  },
  themeLeft: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flex: 1 },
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
});
