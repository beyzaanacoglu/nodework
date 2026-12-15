import React, { useEffect, useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  Clock,
  Globe,
  Lock,
  MapPin,
  Radar,
  RefreshCw,
  Sparkles,
  Users,
  X,
} from 'lucide-react-native';
import { colors, fonts, radii, spacing, typography } from '../../theme/theme';
import { TelemetryBadge, TelemetryButton, TelemetryInput } from '../ui';
import { LUMA_DISCOVER_CITIES } from '../../services/lumaCalendarService';
import { SeniorityLevel } from '../../types/models';

export type EventCategory = 'SUMMIT' | 'HACKATHON' | 'NETWORKING' | 'WORKSHOP' | 'DEMO DAY';
export type EventDurationPreset = 'live_4h' | 'today_2359' | 'multi_day';
export type EventVisibilityMode = 'public_radar' | 'code_only';
export type OrganizerRoleOption = 'HOST / ORGANIZER' | 'C-LEVEL' | 'SPEAKER' | 'PEER';

export interface LaunchEventFormResult {
  name: string;
  category: EventCategory;
  description: string;
  venueName: string;
  city: string;
  startsAt: number;
  endsAt: number;
  code: string;
  geofenceRadiusMeters: number;
  visibility: EventVisibilityMode;
  organizerRole: OrganizerRoleOption;
  organizerSeniority: SeniorityLevel;
  expectedCapacity: string;
}

interface LaunchEventModalProps {
  visible: boolean;
  hasGpsFix: boolean;
  defaultCityLabel?: string;
  busy?: boolean;
  onClose: () => void;
  onLaunch: (payload: LaunchEventFormResult) => Promise<void> | void;
}

const CATEGORIES: EventCategory[] = ['SUMMIT', 'HACKATHON', 'NETWORKING', 'WORKSHOP', 'DEMO DAY'];

const DURATION_OPTIONS: Array<{ key: EventDurationPreset; label: string }> = [
  { key: 'live_4h', label: 'LIVE NOW (4H)' },
  { key: 'today_2359', label: 'TODAY (UNTIL 23:59)' },
  { key: 'multi_day', label: 'MULTI-DAY' },
];

const RADIUS_OPTIONS: Array<{ meters: number; label: string }> = [
  { meters: 100, label: '100M' },
  { meters: 250, label: '250M' },
  { meters: 500, label: '500M' },
  { meters: 50000, label: 'OPEN / REMOTE' },
];

const ROLE_OPTIONS: Array<{ label: OrganizerRoleOption; seniority: SeniorityLevel }> = [
  { label: 'HOST / ORGANIZER', seniority: 'leadership' },
  { label: 'C-LEVEL', seniority: 'c_level' },
  { label: 'SPEAKER', seniority: 'leadership' },
  { label: 'PEER', seniority: 'peer' },
];

const CAPACITY_OPTIONS = ['50', '150', '300+'] as const;

function generateCodeFromName(name: string): string {
  const prefix = name
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase()
    .slice(0, 6);
  const suffix = String(Math.floor(10 + Math.random() * 90));
  return `${prefix || 'NODE'}${suffix}`;
}

function computeTimeWindow(preset: EventDurationPreset): { startsAt: number; endsAt: number } {
  const now = Date.now();
  if (preset === 'live_4h') {
    return { startsAt: now, endsAt: now + 4 * 3_600_000 };
  }
  if (preset === 'today_2359') {
    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);
    const endsAt = Math.max(now + 2 * 3_600_000, endOfDay.getTime());
    return { startsAt: now, endsAt };
  }
  return { startsAt: now, endsAt: now + 72 * 3_600_000 };
}

export function LaunchEventModal({
  visible,
  hasGpsFix,
  defaultCityLabel = 'Istanbul',
  busy = false,
  onClose,
  onLaunch,
}: LaunchEventModalProps) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<EventCategory>('SUMMIT');
  const [description, setDescription] = useState('');
  const [venueName, setVenueName] = useState('');
  const [city, setCity] = useState(defaultCityLabel);
  const [duration, setDuration] = useState<EventDurationPreset>('today_2359');
  const [eventCode, setEventCode] = useState(() => generateCodeFromName('SUMMIT'));
  const [codeManuallyEdited, setCodeManuallyEdited] = useState(false);
  const [radiusMeters, setRadiusMeters] = useState<number>(500);
  const [visibility, setVisibility] = useState<EventVisibilityMode>('public_radar');
  const [organizerRole, setOrganizerRole] = useState<OrganizerRoleOption>('HOST / ORGANIZER');
  const [expectedCapacity, setExpectedCapacity] = useState<string>('150');
  const [touched, setTouched] = useState({ name: false, venue: false, code: false });

  useEffect(() => {
    if (!visible) return;
    setCity(defaultCityLabel || 'Istanbul');
  }, [visible, defaultCityLabel]);

  // Auto-update suggested event code from event name unless user manually edited it
  useEffect(() => {
    if (codeManuallyEdited) return;
    if (name.trim().length >= 3) {
      setEventCode(generateCodeFromName(name));
    }
  }, [name, codeManuallyEdited]);

  const isNameValid = name.trim().length >= 2;
  const isVenueValid = venueName.trim().length >= 2;
  const cleanCode = eventCode.replace(/[^a-zA-Z0-9-]/g, '').toUpperCase().slice(0, 10);
  const isCodeValid = cleanCode.length >= 4;
  const canSubmit = isNameValid && isVenueValid && isCodeValid && !busy;

  const organizerSeniority = useMemo<SeniorityLevel>(() => {
    return ROLE_OPTIONS.find((r) => r.label === organizerRole)?.seniority ?? 'leadership';
  }, [organizerRole]);

  const handleRegenerateCode = () => {
    setCodeManuallyEdited(false);
    setEventCode(generateCodeFromName(name.trim() || category));
  };

  const resetForm = () => {
    setName('');
    setCategory('SUMMIT');
    setDescription('');
    setVenueName('');
    setDuration('today_2359');
    setEventCode(generateCodeFromName('SUMMIT'));
    setCodeManuallyEdited(false);
    setRadiusMeters(500);
    setVisibility('public_radar');
    setOrganizerRole('HOST / ORGANIZER');
    setExpectedCapacity('150');
    setTouched({ name: false, venue: false, code: false });
  };

  const handleSubmit = async () => {
    setTouched({ name: true, venue: true, code: true });
    if (!canSubmit) return;

    const { startsAt, endsAt } = computeTimeWindow(duration);
    const taggedDesc = [
      `[${category}]`,
      description.trim(),
      `Capacity: ${expectedCapacity}`,
    ]
      .filter(Boolean)
      .join(' · ');

    await onLaunch({
      name: name.trim(),
      category,
      description: taggedDesc,
      venueName: venueName.trim(),
      city: city.trim() || defaultCityLabel,
      startsAt,
      endsAt,
      code: cleanCode,
      geofenceRadiusMeters: radiusMeters,
      visibility,
      organizerRole,
      organizerSeniority,
      expectedCapacity,
    });
    resetForm();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdropWrap}>
        {/* Separate sibling overlay so modal scrolling is never blocked */}
        <Pressable style={styles.backdropDismiss} onPress={onClose} />

        <View style={styles.sheet}>
          {/* Sticky Header */}
          <View style={styles.header}>
            <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
              <View style={styles.headerBadges}>
                <TelemetryBadge
                  label="EVENT ARENA STUDIO"
                  tone="cyan"
                  icon={<Sparkles size={10} color={colors.accentCyan} />}
                />
                <TelemetryBadge
                  label={hasGpsFix ? 'GPS LOCKED' : city.toUpperCase()}
                  tone={hasGpsFix ? 'cyan' : 'neutral'}
                  icon={<MapPin size={10} color={hasGpsFix ? colors.accentCyan : colors.textSecondary} />}
                />
              </View>
              <Text
                style={styles.title}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.8}
              >
                Launch Event Arena
              </Text>
            </View>
            <Pressable
              onPress={onClose}
              hitSlop={10}
              accessibilityLabel="Close Launch Event Arena"
              style={styles.closeBtn}
            >
              <X size={16} color={colors.textSecondary} />
            </Pressable>
          </View>

          {/* Bounded ScrollView Body */}
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator
            nestedScrollEnabled
            keyboardShouldPersistTaps="handled"
          >
            {/* Section 1: Event Identity & Category */}
            <View style={styles.section}>
              <Text style={styles.sectionEyebrow}>01 · EVENT IDENTITY &amp; CATEGORY</Text>

              <TelemetryInput
                label="EVENT NAME"
                required
                hasError={touched.name && !isNameValid}
                value={name}
                onChangeText={setName}
                onBlur={() => setTouched((t) => ({ ...t, name: true }))}
                placeholder="Istanbul Tech Summit 2026"
              />

              <View style={{ gap: 6 }}>
                <Text style={typography.telemetryLabel}>EVENT CATEGORY</Text>
                <View style={styles.pillWrap}>
                  {CATEGORIES.map((cat) => {
                    const active = category === cat;
                    return (
                      <Pressable
                        key={cat}
                        onPress={() => setCategory(cat)}
                        style={[styles.pill, active && styles.pillActive]}
                      >
                        <Text style={[styles.pillText, active && styles.pillTextActive]}>
                          {cat}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <TelemetryInput
                label="SHORT DESCRIPTION / AGENDA TAGLINE"
                value={description}
                onChangeText={setDescription}
                placeholder="Founders, builders & AI demos in one orbit..."
                multiline
                numberOfLines={2}
                style={styles.multilineInput}
              />
            </View>

            {/* Section 2: Venue, Date & Time Window */}
            <View style={styles.section}>
              <Text style={styles.sectionEyebrow}>02 · VENUE &amp; TIME WINDOW</Text>

              <TelemetryInput
                label="VENUE / LOCATION"
                required
                hasError={touched.venue && !isVenueValid}
                value={venueName}
                onChangeText={setVenueName}
                onBlur={() => setTouched((t) => ({ ...t, venue: true }))}
                placeholder="Zorlu PSM, Istanbul"
              />

              <View style={{ gap: 6 }}>
                <Text style={typography.telemetryLabel}>CITY</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.cityRow}
                >
                  {LUMA_DISCOVER_CITIES.map((c) => {
                    const active = city.toLowerCase() === c.label.toLowerCase();
                    return (
                      <Pressable
                        key={c.slug}
                        onPress={() => setCity(c.label)}
                        style={[styles.pill, active && styles.pillActive]}
                      >
                        <Text style={[styles.pillText, active && styles.pillTextActive]}>
                          {c.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </View>

              <View style={{ gap: 6 }}>
                <View style={styles.labelWithIcon}>
                  <Clock size={11} color="#D8B4FE" />
                  <Text style={typography.telemetryLabel}>DATE &amp; DURATION</Text>
                </View>
                <View style={styles.pillWrap}>
                  {DURATION_OPTIONS.map((opt) => {
                    const active = duration === opt.key;
                    return (
                      <Pressable
                        key={opt.key}
                        onPress={() => setDuration(opt.key)}
                        style={[styles.pill, active && styles.pillActive]}
                      >
                        <Text style={[styles.pillText, active && styles.pillTextActive]}>
                          {opt.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            </View>

            {/* Section 3: Arena Access & Geofence Telemetry Controls */}
            <View style={styles.section}>
              <Text style={styles.sectionEyebrow}>03 · ACCESS &amp; GEOFENCE CONTROLS</Text>

              <View style={{ gap: 6 }}>
                <View style={styles.codeHeaderRow}>
                  <Text style={typography.telemetryLabel}>
                    CUSTOM EVENT CODE<Text style={{ color: '#F87171' }}> *</Text>
                  </Text>
                  <Pressable onPress={handleRegenerateCode} hitSlop={8} style={styles.regenBtn}>
                    <RefreshCw size={10} color="#D8B4FE" />
                    <Text style={styles.regenText}>REGENERATE</Text>
                  </Pressable>
                </View>
                <TelemetryInput
                  hasError={touched.code && !isCodeValid}
                  value={eventCode}
                  onChangeText={(txt) => {
                    setCodeManuallyEdited(true);
                    setEventCode(txt.toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 10));
                  }}
                  onBlur={() => setTouched((t) => ({ ...t, code: true }))}
                  placeholder="SUMMIT26"
                  autoCapitalize="characters"
                  maxLength={10}
                />
              </View>

              <View style={{ gap: 6 }}>
                <View style={styles.labelWithIcon}>
                  <Radar size={11} color={colors.accentCyan} />
                  <Text style={typography.telemetryLabel}>CHECK-IN RADIUS (GEOFENCE)</Text>
                </View>
                <View style={styles.pillWrap}>
                  {RADIUS_OPTIONS.map((opt) => {
                    const active = radiusMeters === opt.meters;
                    return (
                      <Pressable
                        key={opt.label}
                        onPress={() => setRadiusMeters(opt.meters)}
                        style={[styles.pill, active && styles.pillActiveCyan]}
                      >
                        <Text style={[styles.pillText, active && styles.pillTextCyan]}>
                          {opt.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View style={{ gap: 6 }}>
                <Text style={typography.telemetryLabel}>VISIBILITY &amp; PRIVACY MODE</Text>
                <View style={styles.visibilityRow}>
                  <Pressable
                    onPress={() => setVisibility('public_radar')}
                    style={[
                      styles.visibilityCard,
                      visibility === 'public_radar' && styles.visibilityCardActive,
                    ]}
                  >
                    <View style={styles.labelWithIcon}>
                      <Globe
                        size={13}
                        color={visibility === 'public_radar' ? '#D8B4FE' : colors.textSecondary}
                      />
                      <Text
                        style={[
                          styles.visTitle,
                          visibility === 'public_radar' && { color: '#EDE9FE' },
                        ]}
                        numberOfLines={1}
                      >
                        PUBLIC RADAR
                      </Text>
                    </View>
                    <Text style={styles.visSub}>Visible in CHECK-IN discovery</Text>
                  </Pressable>

                  <Pressable
                    onPress={() => setVisibility('code_only')}
                    style={[
                      styles.visibilityCard,
                      visibility === 'code_only' && styles.visibilityCardActive,
                    ]}
                  >
                    <View style={styles.labelWithIcon}>
                      <Lock
                        size={13}
                        color={visibility === 'code_only' ? '#D8B4FE' : colors.textSecondary}
                      />
                      <Text
                        style={[
                          styles.visTitle,
                          visibility === 'code_only' && { color: '#EDE9FE' },
                        ]}
                        numberOfLines={1}
                      >
                        CODE-ONLY ORBIT
                      </Text>
                    </View>
                    <Text style={styles.visSub}>Private · Join via code only</Text>
                  </Pressable>
                </View>
              </View>
            </View>

            {/* Section 4: Organizer Check-In Role & Capacity */}
            <View style={styles.section}>
              <Text style={styles.sectionEyebrow}>04 · ORGANIZER ROLE &amp; CAPACITY</Text>

              <View style={{ gap: 6 }}>
                <View style={styles.labelWithIcon}>
                  <Users size={11} color="#D8B4FE" />
                  <Text style={typography.telemetryLabel}>YOUR ATTENDEE ROLE</Text>
                </View>
                <View style={styles.pillWrap}>
                  {ROLE_OPTIONS.map((opt) => {
                    const active = organizerRole === opt.label;
                    return (
                      <Pressable
                        key={opt.label}
                        onPress={() => setOrganizerRole(opt.label)}
                        style={[styles.pill, active && styles.pillActive]}
                      >
                        <Text style={[styles.pillText, active && styles.pillTextActive]}>
                          {opt.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View style={{ gap: 6 }}>
                <Text style={typography.telemetryLabel}>EXPECTED CAPACITY</Text>
                <View style={styles.pillWrap}>
                  {CAPACITY_OPTIONS.map((cap) => {
                    const active = expectedCapacity === cap;
                    return (
                      <Pressable
                        key={cap}
                        onPress={() => setExpectedCapacity(cap)}
                        style={[styles.pill, active && styles.pillActiveCyan]}
                      >
                        <Text style={[styles.pillText, active && styles.pillTextCyan]}>
                          {cap} ATTENDEES
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            </View>
          </ScrollView>

          {/* Sticky Bottom Action Bar */}
          <View style={styles.footer}>
            {!canSubmit && (touched.name || touched.venue || touched.code) ? (
              <Text style={styles.helperError}>
                Event name, venue, and a 4–10 char event code are required.
              </Text>
            ) : null}
            <TelemetryButton
              label={busy ? 'LAUNCHING...' : 'CREATE & CHECK IN'}
              onPress={handleSubmit}
              disabled={!canSubmit}
              loading={busy}
              variant="cyan"
              size="lg"
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdropWrap: {
    flex: 1,
    backgroundColor: 'rgba(6, 10, 18, 0.80)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.sm + 4,
  },
  backdropDismiss: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  sheet: {
    width: '100%',
    maxWidth: 480,
    maxHeight: '85%',
    backgroundColor: 'rgba(19, 27, 46, 0.97)',
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: 'rgba(192, 132, 252, 0.42)',
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm + 4,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderPearlescent,
  },
  headerBadges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  title: {
    fontFamily: fonts.heading,
    fontSize: 18,
    color: colors.textPrimary,
    letterSpacing: -0.3,
  },
  closeBtn: {
    width: 30,
    height: 30,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.borderPearlescent,
    backgroundColor: 'rgba(11, 16, 27, 0.72)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: {
    flexGrow: 0,
  },
  scrollContent: {
    padding: spacing.md,
    paddingBottom: 20,
    gap: spacing.md,
  },
  section: {
    backgroundColor: 'rgba(11, 16, 27, 0.52)',
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.borderPearlescent,
    padding: spacing.sm + 4,
    gap: spacing.sm + 2,
  },
  sectionEyebrow: {
    fontFamily: fonts.mono,
    fontSize: 10,
    letterSpacing: 0.9,
    color: '#D8B4FE',
  },
  labelWithIcon: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  pillWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  cityRow: {
    flexDirection: 'row',
    gap: 6,
  },
  pill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radii.orbitalCircle,
    borderWidth: 1,
    borderColor: colors.borderPearlescent,
    backgroundColor: 'rgba(19, 27, 46, 0.78)',
  },
  pillActive: {
    borderColor: 'rgba(192, 132, 252, 0.65)',
    backgroundColor: 'rgba(168, 85, 247, 0.2)',
  },
  pillActiveCyan: {
    borderColor: 'rgba(165, 216, 230, 0.6)',
    backgroundColor: 'rgba(165, 216, 230, 0.16)',
  },
  pillText: {
    fontFamily: fonts.mono,
    fontSize: 10,
    color: colors.textSecondary,
    letterSpacing: 0.4,
  },
  pillTextActive: {
    color: '#EDE9FE',
  },
  pillTextCyan: {
    color: colors.accentCyan,
  },
  multilineInput: {
    minHeight: 58,
    textAlignVertical: 'top',
  },
  codeHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  regenBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.xs,
    borderWidth: 1,
    borderColor: 'rgba(192, 132, 252, 0.4)',
    backgroundColor: 'rgba(168, 85, 247, 0.12)',
  },
  regenText: {
    fontFamily: fonts.mono,
    fontSize: 9.5,
    color: '#D8B4FE',
    letterSpacing: 0.5,
  },
  visibilityRow: {
    flexDirection: 'row',
    gap: spacing.xs + 2,
  },
  visibilityCard: {
    flex: 1,
    minWidth: 0,
    padding: spacing.sm + 2,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.borderPearlescent,
    backgroundColor: 'rgba(19, 27, 46, 0.65)',
    gap: 4,
  },
  visibilityCardActive: {
    borderColor: 'rgba(192, 132, 252, 0.62)',
    backgroundColor: 'rgba(168, 85, 247, 0.16)',
  },
  visTitle: {
    fontFamily: fonts.mono,
    fontSize: 10,
    color: colors.textSecondary,
    flexShrink: 1,
  },
  visSub: {
    fontSize: 11,
    lineHeight: 15,
    color: colors.textSecondary,
  },
  footer: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 4,
    borderTopWidth: 1,
    borderTopColor: colors.borderPearlescent,
    backgroundColor: 'rgba(11, 16, 27, 0.85)',
    gap: spacing.xs + 2,
  },
  helperError: {
    fontFamily: fonts.mono,
    fontSize: 10,
    color: 'rgba(248, 113, 113, 0.92)',
  },
});
