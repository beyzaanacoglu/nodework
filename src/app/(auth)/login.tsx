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
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';
import { Check, Orbit, ShieldCheck } from 'lucide-react-native';
import { colors, fonts, radii, spacing, typography } from '../../theme/theme';
import {
  CosmosBackdrop,
  TelemetryButton,
  TelemetryCard,
  TelemetryInput,
} from '../../components/ui';
import { KvkkPrivacyModal } from '../../components/legal/KvkkPrivacyModal';
import { useAuthStore } from '../../store/useAuthStore';
import { useResponsiveLayout } from '../../hooks/useResponsiveLayout';
import { isSupabaseConfigured } from '../../services/supabase';

export default function LoginScreen() {
  const layout = useResponsiveLayout();
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [title, setTitle] = useState('');
  const [company, setCompany] = useState('');
  const [kvkkReadAccepted, setKvkkReadAccepted] = useState(false);
  const [kvkkExplicitConsent, setKvkkExplicitConsent] = useState(false);
  const [kvkkModalOpen, setKvkkModalOpen] = useState(false);
  const [touched, setTouched] = useState({
    displayName: false,
    title: false,
    company: false,
    email: false,
    password: false,
  });
  const [localError, setLocalError] = useState<string | null>(null);

  const loading = useAuthStore((s) => s.loading);
  const storeError = useAuthStore((s) => s.error);
  const signIn = useAuthStore((s) => s.signIn);
  const signUp = useAuthStore((s) => s.signUp);
  const enterDemoMode = useAuthStore((s) => s.enterDemoMode);

  const supabaseReady = isSupabaseConfigured();

  const isFullNameValid = displayName.trim().length >= 2;
  const isTitleValid = title.trim().length >= 2;
  const isCompanyValid = company.trim().length >= 2;
  const isEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const isPasswordValid = password.length >= 6;
  const signupConsentReady = kvkkReadAccepted && kvkkExplicitConsent;
  const isSignUpReady =
    isFullNameValid &&
    isTitleValid &&
    isCompanyValid &&
    isEmailValid &&
    isPasswordValid &&
    signupConsentReady;

  const markTouched = (field: keyof typeof touched) => {
    setTouched((prev) => (prev[field] ? prev : { ...prev, [field]: true }));
  };

  const handleSubmit = async () => {
    setLocalError(null);
    if (!supabaseReady) {
      setLocalError('Supabase .env keys are not set yet. Use Demo Console below to preview immediately.');
      return;
    }
    if (mode === 'signin') {
      if (!email.trim() || !password.trim()) {
        setLocalError('Email and password are required.');
        return;
      }
      try {
        await signIn(email, password);
      } catch (err) {
        setLocalError(err instanceof Error ? err.message : 'Authentication failed.');
      }
      return;
    }

    setTouched({
      displayName: true,
      title: true,
      company: true,
      email: true,
      password: true,
    });

    if (!isSignUpReady) {
      setLocalError('Please complete all required fields (*) and KVKK consents.');
      return;
    }

    try {
      await signUp({
        email: email.trim(),
        password,
        displayName: displayName.trim(),
        title: title.trim(),
        company: company.trim(),
      });
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Authentication failed.');
    }
  };

  return (
    <CosmosBackdrop>
      <SafeAreaView style={styles.safe} edges={['top', 'left', 'right', 'bottom']}>
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            contentContainerStyle={[
              styles.scroll,
              {
                paddingHorizontal: layout.horizontalPadding,
                maxWidth: layout.contentMaxWidth,
                width: '100%',
                alignSelf: 'center',
              },
            ]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {/* Refined Celestial Hero Header */}
            <View style={styles.hero}>
              {/* Ambient Radial Lilac-Indigo Glow + Concentric Hairline Orbit Arcs */}
              <View style={styles.heroAmbient} pointerEvents="none">
                <Svg width="100%" height={200} viewBox="0 0 360 200">
                  <Defs>
                    <RadialGradient id="loginHeroGlow" cx="50%" cy="42%" r="54%">
                      <Stop offset="0%" stopColor="#A855F7" stopOpacity="0.16" />
                      <Stop offset="55%" stopColor="#6366F1" stopOpacity="0.06" />
                      <Stop offset="100%" stopColor="#090E18" stopOpacity="0" />
                    </RadialGradient>
                  </Defs>
                  <Circle cx={180} cy={84} r={148} fill="url(#loginHeroGlow)" />
                  <Circle
                    cx={180}
                    cy={84}
                    r={62}
                    fill="none"
                    stroke="rgba(192, 132, 252, 0.14)"
                    strokeWidth={1}
                  />
                  <Circle
                    cx={180}
                    cy={84}
                    r={102}
                    fill="none"
                    stroke="rgba(192, 132, 252, 0.10)"
                    strokeWidth={1}
                    strokeDasharray="3 5"
                  />
                  <Circle
                    cx={180}
                    cy={84}
                    r={142}
                    fill="none"
                    stroke="rgba(192, 132, 252, 0.07)"
                    strokeWidth={1}
                  />
                  {/* Delicate Starlight Dots */}
                  <Circle cx={92} cy={46} r={1.8} fill="#D8B4FE" opacity={0.75} />
                  <Circle cx={274} cy={52} r={2} fill="#A5D8E6" opacity={0.68} />
                  <Circle cx={64} cy={118} r={1.4} fill="#F8FAFC" opacity={0.45} />
                  <Circle cx={296} cy={126} r={1.5} fill="#D8B4FE" opacity={0.55} />
                  <Circle cx={238} cy={28} r={1.2} fill="#F8FAFC" opacity={0.5} />
                  <Circle cx={128} cy={142} r={1.3} fill="#A5D8E6" opacity={0.42} />
                </Svg>
              </View>

              <View style={styles.brandRow}>
                <View style={styles.brandIcon}>
                  <Orbit size={25} color="#D8B4FE" strokeWidth={1.9} />
                </View>
                <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                  <Text
                    style={styles.heroEyebrow}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.78}
                  >
                    ORBITAL RELATIONSHIP NETWORK
                  </Text>
                  <Text
                    style={styles.heroTitle}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.78}
                  >
                    NODEWORK
                  </Text>
                </View>
              </View>

              <Text style={styles.heroSubtitle}>
                Meaningful Links, Zero Noise.
              </Text>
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
                  SIGN UP
                </Text>
              </Pressable>
            </View>

            <View style={styles.form}>
              {mode === 'signup' ? (
                <>
                  <TelemetryInput
                    label="FULL NAME"
                    required
                    hasError={touched.displayName && !isFullNameValid}
                    value={displayName}
                    onChangeText={setDisplayName}
                    onBlur={() => markTouched('displayName')}
                    placeholder="Beyza Kaya"
                    autoCapitalize="words"
                  />
                  <TelemetryInput
                    label="ROLE / TITLE"
                    required
                    hasError={touched.title && !isTitleValid}
                    value={title}
                    onChangeText={setTitle}
                    onBlur={() => markTouched('title')}
                    placeholder="CS Junior / Founder / Engineer"
                  />
                  <TelemetryInput
                    label="ORGANIZATION / UNIVERSITY"
                    required
                    hasError={touched.company && !isCompanyValid}
                    value={company}
                    onChangeText={setCompany}
                    onBlur={() => markTouched('company')}
                    placeholder="Istanbul Technical Univ."
                  />
                </>
              ) : null}

              <TelemetryInput
                label="EMAIL ADDRESS"
                required={mode === 'signup'}
                hasError={mode === 'signup' && touched.email && !isEmailValid}
                value={email}
                onChangeText={setEmail}
                onBlur={() => markTouched('email')}
                placeholder="operator@nodework.app"
                keyboardType="email-address"
                autoCapitalize="none"
              />
              <TelemetryInput
                label="PASSWORD"
                required={mode === 'signup'}
                hasError={mode === 'signup' && touched.password && !isPasswordValid}
                value={password}
                onChangeText={setPassword}
                onBlur={() => markTouched('password')}
                placeholder="••••••••"
                secureTextEntry
              />

              {mode === 'signup' ? (
                <View style={styles.kvkkConsentStack}>
                  {/* Checkbox 1: Aydınlatma Metni */}
                  <View style={styles.checkboxRow}>
                    <Pressable
                      onPress={() => setKvkkReadAccepted((v) => !v)}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: kvkkReadAccepted }}
                      hitSlop={8}
                      style={[
                        styles.checkboxBox,
                        kvkkReadAccepted && styles.checkboxBoxChecked,
                      ]}
                    >
                      {kvkkReadAccepted ? (
                        <Check size={12} color={colors.bgObsidian} strokeWidth={3} />
                      ) : null}
                    </Pressable>
                    <Text style={styles.checkboxText}>
                      6698 sayılı KVKK kapsamında{' '}
                      <Text
                        style={styles.checkboxLink}
                        onPress={() => setKvkkModalOpen(true)}
                      >
                        Aydınlatma Metni
                      </Text>
                      &apos;ni okudum ve anladım.
                    </Text>
                  </View>

                  {/* Checkbox 2: Açık Rıza */}
                  <View style={styles.checkboxRow}>
                    <Pressable
                      onPress={() => setKvkkExplicitConsent((v) => !v)}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: kvkkExplicitConsent }}
                      hitSlop={8}
                      style={[
                        styles.checkboxBox,
                        kvkkExplicitConsent && styles.checkboxBoxChecked,
                      ]}
                    >
                      {kvkkExplicitConsent ? (
                        <Check size={12} color={colors.bgObsidian} strokeWidth={3} />
                      ) : null}
                    </Pressable>
                    <Text style={styles.checkboxText}>
                      Kişisel verilerimin çift taraflı bağlantı (Bilateral Handshake) ve bulut altyapısı (Supabase) kapsamında işlenmesine{' '}
                      <Text
                        style={styles.checkboxLink}
                        onPress={() => setKvkkModalOpen(true)}
                      >
                        Açık Rıza
                      </Text>{' '}
                      veriyorum.
                    </Text>
                  </View>
                </View>
              ) : null}

              {mode === 'signup' &&
              !isSignUpReady &&
              (touched.displayName ||
                touched.title ||
                touched.company ||
                touched.email ||
                touched.password) ? (
                <Text style={styles.requiredHelper}>
                  Please complete all required fields (*) and KVKK consents (password min. 6 chars).
                </Text>
              ) : null}

              {localError || storeError ? (
                <View style={styles.errorBox}>
                  <Text style={[typography.telemetryMeta, { color: colors.accentCrimson }]}>
                    {localError || storeError}
                  </Text>
                </View>
              ) : null}

              <TelemetryButton
                label={mode === 'signin' ? 'SIGN IN' : 'SIGN UP'}
                onPress={handleSubmit}
                loading={loading}
                disabled={mode === 'signup' && !isSignUpReady}
                variant="cyan"
                size="lg"
              />
            </View>
          </TelemetryCard>

          {/* Discreet KVKK & Privacy Center Link */}
          <Pressable
            onPress={() => setKvkkModalOpen(true)}
            hitSlop={8}
            style={styles.kvkkFooterLink}
            accessibilityRole="button"
            accessibilityLabel="KVKK Aydınlatma Metni ve Gizlilik"
          >
            <ShieldCheck size={13} color={colors.textSecondary} />
            <Text style={styles.kvkkFooterText}>KVKK Aydınlatma Metni &amp; Gizlilik</Text>
          </Pressable>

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

      <KvkkPrivacyModal visible={kvkkModalOpen} onClose={() => setKvkkModalOpen(false)} />
      </SafeAreaView>
    </CosmosBackdrop>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  scroll: {
    paddingVertical: spacing.md,
    gap: spacing.md + 2,
    paddingBottom: spacing.xxl,
  },
  hero: {
    position: 'relative',
    paddingTop: 28,
    paddingBottom: 20,
    gap: spacing.sm + 4,
    overflow: 'visible',
  },
  heroAmbient: {
    position: 'absolute',
    top: -12,
    left: -16,
    right: -16,
    height: 200,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  brandIcon: {
    width: 52,
    height: 52,
    borderRadius: 16,
    borderWidth: 1.25,
    borderColor: 'rgba(192, 132, 252, 0.52)',
    backgroundColor: 'rgba(30, 26, 48, 0.85)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#A855F7',
    shadowOpacity: 0.36,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  heroEyebrow: {
    fontFamily: fonts.mono,
    fontSize: 10,
    letterSpacing: 1.6,
    color: '#C084FC',
  },
  heroTitle: {
    fontFamily: fonts.heading,
    fontSize: 28,
    lineHeight: 32,
    letterSpacing: -0.6,
    color: '#F8FAFC',
  },
  heroSubtitle: {
    fontSize: 14,
    lineHeight: 20,
    color: '#94A3B8',
    maxWidth: 340,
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
  kvkkConsentStack: {
    gap: spacing.sm,
    padding: spacing.sm + 2,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.borderPearlescent,
    backgroundColor: 'rgba(11, 16, 27, 0.52)',
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  checkboxBox: {
    width: 19,
    height: 19,
    marginTop: 1,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: 'rgba(192, 132, 252, 0.55)',
    backgroundColor: 'rgba(19, 27, 46, 0.85)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxBoxChecked: {
    backgroundColor: colors.accentCyan,
    borderColor: colors.accentCyan,
  },
  checkboxText: {
    flex: 1,
    flexShrink: 1,
    fontSize: 12,
    lineHeight: 17.5,
    color: colors.textSecondary,
  },
  checkboxLink: {
    fontFamily: fonts.heading,
    color: '#D8B4FE',
    textDecorationLine: 'underline',
  },
  kvkkFooterLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 4,
  },
  kvkkFooterText: {
    fontFamily: fonts.mono,
    fontSize: 11.5,
    color: colors.textSecondary,
    textDecorationLine: 'underline',
  },
  requiredHelper: {
    fontFamily: fonts.mono,
    fontSize: 10.5,
    lineHeight: 15,
    color: 'rgba(248, 113, 113, 0.9)',
  },
  errorBox: {
    padding: spacing.sm,
    borderRadius: radii.xs,
    borderWidth: 1,
    borderColor: colors.crimsonBorder,
    backgroundColor: colors.crimsonGlow,
  },
});
