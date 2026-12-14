import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Orbit, Radio, ShieldCheck } from 'lucide-react-native';
import { colors, radii, spacing, typography } from '../../theme/theme';
import {
  TelemetryBadge,
  TelemetryButton,
  TelemetryCard,
  TelemetryInput,
} from '../../components/ui';
import { useAuthStore } from '../../store/useAuthStore';
import { isSupabaseConfigured } from '../../services/supabase';

export default function LoginScreen() {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [title, setTitle] = useState('');
  const [company, setCompany] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  const loading = useAuthStore((s) => s.loading);
  const storeError = useAuthStore((s) => s.error);
  const signIn = useAuthStore((s) => s.signIn);
  const signUp = useAuthStore((s) => s.signUp);
  const enterDemoMode = useAuthStore((s) => s.enterDemoMode);

  const supabaseReady = isSupabaseConfigured();

  const handleSubmit = async () => {
    setLocalError(null);
    if (!supabaseReady) {
      setLocalError('Supabase .env keys are not set yet. Use Demo Console below to preview immediately.');
      return;
    }
    if (!email.trim() || !password.trim()) {
      setLocalError('Email and password are required.');
      return;
    }
    try {
      if (mode === 'signin') {
        await signIn(email, password);
      } else {
        if (!displayName.trim()) {
          setLocalError('Display name is required.');
          return;
        }
        await signUp({ email, password, displayName, title, company });
      }
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Authentication failed.');
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Header HUD */}
          <View style={styles.hero}>
            <View style={styles.brandRow}>
              <View style={styles.brandIcon}>
                <Orbit size={22} color={colors.accentCyan} />
              </View>
              <View>
                <Text style={typography.telemetryLabel}>ORBITAL CRM // TELEMETRY v1.0</Text>
                <Text style={typography.display}>NODEWORK</Text>
              </View>
            </View>
            <Text style={typography.bodyMuted}>
              Connect the dots, build your future. Privacy-first authentic relationship constellation.
            </Text>
            <View style={styles.badgeRow}>
              <TelemetryBadge
                label={supabaseReady ? 'SUPABASE ONLINE' : 'SUPABASE PENDING .ENV'}
                tone={supabaseReady ? 'cyan' : 'crimson'}
                icon={<Radio size={11} color={supabaseReady ? colors.accentCyan : colors.accentCrimson} />}
              />
              <TelemetryBadge
                label="BILATERAL PRIVACY"
                tone="neutral"
                icon={<ShieldCheck size={11} color={colors.textSecondary} />}
              />
            </View>
          </View>

          {/* Auth Card */}
          <TelemetryCard accent="cyan">
            <View style={styles.modeSwitch}>
              <Pressable
                onPress={() => setMode('signin')}
                style={[styles.modeTab, mode === 'signin' && styles.modeTabActive]}
              >
                <Text
                  style={[
                    typography.telemetryLabel,
                    mode === 'signin' && { color: colors.accentCyan },
                  ]}
                >
                  SIGN IN
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setMode('signup')}
                style={[styles.modeTab, mode === 'signup' && styles.modeTabActive]}
              >
                <Text
                  style={[
                    typography.telemetryLabel,
                    mode === 'signup' && { color: colors.accentCyan },
                  ]}
                >
                  CREATE NODE
                </Text>
              </Pressable>
            </View>

            <View style={styles.form}>
              {mode === 'signup' ? (
                <>
                  <TelemetryInput
                    label="FULL NAME"
                    value={displayName}
                    onChangeText={setDisplayName}
                    placeholder="Beyza Kaya"
                    autoCapitalize="words"
                  />
                  <TelemetryInput
                    label="ROLE / TITLE"
                    value={title}
                    onChangeText={setTitle}
                    placeholder="CS Junior / Founder / Engineer"
                  />
                  <TelemetryInput
                    label="ORGANIZATION / UNIVERSITY"
                    value={company}
                    onChangeText={setCompany}
                    placeholder="Istanbul Technical Univ."
                  />
                </>
              ) : null}

              <TelemetryInput
                label="EMAIL ADDRESS"
                value={email}
                onChangeText={setEmail}
                placeholder="operator@nodework.app"
                keyboardType="email-address"
                autoCapitalize="none"
              />
              <TelemetryInput
                label="ACCESS PASSKEY"
                value={password}
                onChangeText={setPassword}
                placeholder="••••••••"
                secureTextEntry
              />

              {localError || storeError ? (
                <View style={styles.errorBox}>
                  <Text style={[typography.telemetryMeta, { color: colors.accentCrimson }]}>
                    {localError || storeError}
                  </Text>
                </View>
              ) : null}

              <TelemetryButton
                label={mode === 'signin' ? 'INITIALIZE SESSION' : 'REGISTER OPERATOR'}
                onPress={handleSubmit}
                loading={loading}
                variant="cyan"
                size="lg"
              />
            </View>
          </TelemetryCard>

          {/* Instant Demo Telemetry Console */}
          <TelemetryCard accent="crimson">
            <View style={{ gap: spacing.sm }}>
              <Text style={typography.telemetryLabel}>INSTANT PREVIEW // NO KEYS REQUIRED</Text>
              <Text style={typography.h3}>Launch Celestial Demo Console</Text>
              <Text style={typography.bodyMuted}>
                Explore the live 8-node Focus Network constellation, animated vector lock, Event Arena leaderboard (18 C-Levels), and private vault notes immediately.
              </Text>
              <TelemetryButton
                label="ENTER DEMO CONSOLE"
                onPress={enterDemoMode}
                variant="crimson"
                size="md"
              />
            </View>
          </TelemetryCard>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.bgObsidian,
  },
  scroll: {
    padding: spacing.lg,
    gap: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  hero: {
    gap: spacing.sm,
    paddingTop: spacing.md,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  brandIcon: {
    width: 44,
    height: 44,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.cyanBorder,
    backgroundColor: colors.cyanGlow,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: 4,
  },
  modeSwitch: {
    flexDirection: 'row',
    backgroundColor: colors.bgCarbon,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.borderTitanium,
    padding: 3,
    marginBottom: spacing.md,
  },
  modeTab: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: radii.xs,
  },
  modeTabActive: {
    backgroundColor: colors.cyanGlow,
    borderWidth: 1,
    borderColor: colors.cyanBorder,
  },
  form: {
    gap: spacing.md,
  },
  errorBox: {
    padding: spacing.sm,
    borderRadius: radii.xs,
    borderWidth: 1,
    borderColor: colors.crimsonBorder,
    backgroundColor: colors.crimsonGlow,
  },
});
