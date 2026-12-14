import { createRealtimeChannelName, isSupabaseConfigured, supabase } from './supabase';
import { captureCurrentLocationTag } from './locationService';
import {
  ConstellationTier,
  EventCheckIn,
  EventLeaderboardEntry,
  EventScoreBreakdown,
  EventVerifiedCard,
  GeoCoordinates,
  LocationTag,
  NodeworkEvent,
  OCRBusinessCardResult,
  PastEventSummary,
  RoleBreakdown,
  ScannedContact,
  SeniorityLevel,
  UserProfile,
} from '../types/models';
import {
  getStellarProgression,
  STELLAR_TIERS,
  StellarTierConfig,
} from '../constants/stellarTiers';
import {
  BASE_CONTACT_POINTS,
  buildEventContactHash,
  calculateNetworkScore,
  DEPTH_BONUSES,
  ROLE_MULTIPLIERS,
} from '../utils/calculateNetworkScore';
import { isEventArchived } from '../utils/eventLifecycle';
import {
  fetchLumaCityEvents,
  loadSyncedLumaEvents,
  LUMA_DISCOVER_CITIES,
  normalizeCityToLumaSlug,
} from './lumaCalendarService';

// ============================================================================
// Scoring Constants & Astrophysical Stellar Tier Definitions
// ============================================================================

export const BASE_POINTS = {
  ocr_scan: BASE_CONTACT_POINTS,
  mutual_handshake: 25,
  peer_verify: 5,
} as const;

export const DEPTH_BONUS_POINTS = {
  photo: DEPTH_BONUSES.sharedPhoto.points,
  note: DEPTH_BONUSES.personalNote.points,
} as const;

export const SENIORITY_MULTIPLIERS: Record<SeniorityLevel, number> = {
  c_level: ROLE_MULTIPLIERS.c_level.multiplier,
  leadership: ROLE_MULTIPLIERS.leadership.multiplier,
  senior: ROLE_MULTIPLIERS.senior.multiplier,
  peer: ROLE_MULTIPLIERS.peer.multiplier,
};

export interface TierMeta {
  tier: ConstellationTier;
  label: string;
  roleTag: string;
  temperatureLabel: string;
  minScore: number;
  nextTierScore: number | null;
  config: StellarTierConfig;
}

export const TIER_THRESHOLDS: TierMeta[] = STELLAR_TIERS.map((t) => ({
  tier: t.id,
  label: t.name,
  roleTag: t.roleTag,
  temperatureLabel: t.temperatureLabel,
  minScore: t.minScore,
  nextTierScore: t.nextTierScore,
  config: t,
}));

export function getTierMeta(score: number): TierMeta & { progress: number } {
  const prog = getStellarProgression(score);
  return {
    tier: prog.current.id,
    label: prog.current.name,
    roleTag: prog.current.roleTag,
    temperatureLabel: prog.current.temperatureLabel,
    minScore: prog.current.minScore,
    nextTierScore: prog.current.nextTierScore,
    config: prog.current,
    progress: prog.progress,
  };
}

export { buildEventContactHash, calculateNetworkScore };

export function classifySeniority(title?: string): SeniorityLevel {
  if (!title || !title.trim()) return 'peer';
  const normalized = title.normalize('NFC').toLocaleLowerCase('tr-TR');

  const hasKeyword = (keywords: string[]) =>
    keywords.some((kw) => {
      const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return new RegExp(`(^|[^\\p{L}\\p{N}])${escaped}(?=$|[^\\p{L}\\p{N}])`, 'iu').test(
        normalized
      );
    });

  if (
    hasKeyword([
      'ceo',
      'cto',
      'cfo',
      'coo',
      'cmo',
      'cio',
      'cpo',
      'cso',
      'founder',
      'co-founder',
      'cofounder',
      'chief',
      'president',
      'chairman',
      'kurucu',
      'genel müdür',
      'genel mudur',
      'yönetim kurulu',
      'yonetim kurulu',
      'partner',
    ])
  ) {
    return 'c_level';
  }

  if (
    hasKeyword([
      'vp',
      'vice president',
      'director',
      'head of',
      'manager',
      'lead',
      'principal',
      'prof',
      'professor',
      'dr',
      'dean',
      'direktör',
      'direktor',
      'müdür',
      'mudur',
      'yönetici',
      'yonetici',
      'lider',
    ])
  ) {
    return 'leadership';
  }

  if (
    hasKeyword([
      'senior',
      'sr',
      'staff',
      'architect',
      'engineer',
      'developer',
      'designer',
      'scientist',
      'specialist',
      'consultant',
      'analyst',
      'mühendis',
      'muhendis',
      'mühendisi',
      'tasarımcı',
      'tasarimci',
      'uzman',
      'uzmanı',
      'danışman',
      'danisman',
      'danışmanı',
      'geliştirici',
      'gelistirici',
    ])
  ) {
    return 'senior';
  }

  return 'peer';
}

export function calculateDistanceMeters(a: GeoCoordinates, b: GeoCoordinates): number {
  const R = 6_371_000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const lat1 = toRad(a.latitude);
  const lat2 = toRad(b.latitude);

  const sinLat = Math.sin(dLat / 2);
  const sinLon = Math.sin(dLon / 2);
  const h = sinLat * sinLat + Math.cos(lat1) * Math.cos(lat2) * sinLon * sinLon;
  return 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

export function buildCardDedupeHash(input: {
  email?: string;
  phone?: string;
  fullName?: string;
  company?: string;
}): string {
  const keySource =
    input.email?.trim().toLowerCase() ||
    input.phone?.replace(/\D/g, '').slice(-10) ||
    `${input.fullName ?? ''}_${input.company ?? ''}`.trim().toLowerCase();

  let hash = 5381;
  for (let i = 0; i < keySource.length; i++) {
    hash = ((hash << 5) + hash + keySource.charCodeAt(i)) >>> 0;
  }
  return `card_${hash.toString(36)}`;
}

function generateEventCode(name: string): string {
  const transliterated = name
    .normalize('NFC')
    .replace(/[çÇ]/g, 'C')
    .replace(/[ğĞ]/g, 'G')
    .replace(/[ıİ]/g, 'I')
    .replace(/[öÖ]/g, 'O')
    .replace(/[şŞ]/g, 'S')
    .replace(/[üÜ]/g, 'U');
  const prefix = transliterated
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase()
    .slice(0, 6);
  const suffix = Math.floor(10 + Math.random() * 90).toString();
  return `${prefix || 'NODE'}${suffix}`;
}

function emptyRoleBreakdown(): RoleBreakdown {
  return { c_level: 0, leadership: 0, senior: 0, peer: 0 };
}

// ============================================================================
// Row Mappers
// ============================================================================

interface EventRow {
  id: string;
  code: string;
  name: string;
  description?: string;
  venue_name: string;
  city?: string;
  coordinates?: GeoCoordinates | null;
  geofence_radius_meters: number;
  starts_at: number;
  ends_at: number;
  created_by: string;
  attendee_count: number;
  role_breakdown: RoleBreakdown;
  created_at: number;
}

function mapEventRow(r: EventRow): NodeworkEvent {
  return {
    id: r.id,
    code: r.code,
    name: r.name,
    description: r.description || '',
    venueName: r.venue_name,
    city: r.city || '',
    coordinates: r.coordinates ?? undefined,
    geofenceRadiusMeters: r.geofence_radius_meters ?? 500,
    startsAt: Number(r.starts_at),
    endsAt: Number(r.ends_at),
    createdBy: r.created_by,
    attendeeCount: r.attendee_count ?? 0,
    roleBreakdown: r.role_breakdown ?? emptyRoleBreakdown(),
    createdAt: Number(r.created_at),
  };
}

// ============================================================================
// Event Creation, Discovery & GPS Check-In
// ============================================================================

export interface CreateEventPayload {
  name: string;
  description?: string;
  venueName?: string;
  code?: string;
  geofenceRadiusMeters?: number;
  startsAt?: number;
  endsAt?: number;
  useCurrentLocation?: boolean;
}

export async function createEvent(
  creator: UserProfile,
  payload: CreateEventPayload
): Promise<NodeworkEvent> {
  if (!isSupabaseConfigured() || !supabase) {
    throw new Error('Supabase is not configured.');
  }

  const now = Date.now();
  const locationTag =
    payload.useCurrentLocation !== false ? await captureCurrentLocationTag() : undefined;

  const code = (payload.code?.trim().toUpperCase() || generateEventCode(payload.name)).replace(
    /\s+/g,
    ''
  );

  const { data, error } = await supabase
    .from('events')
    .insert({
      code,
      name: payload.name.trim(),
      description: payload.description?.trim() || '',
      venue_name: payload.venueName?.trim() || locationTag?.formattedAddress || 'Event Venue',
      city: locationTag?.city || '',
      coordinates: locationTag?.coordinates ?? null,
      geofence_radius_meters: payload.geofenceRadiusMeters ?? 500,
      starts_at: payload.startsAt ?? now,
      ends_at: payload.endsAt ?? now + 12 * 60 * 60 * 1000,
      created_by: creator.uid,
      attendee_count: 0,
      role_breakdown: emptyRoleBreakdown(),
      created_at: now,
    })
    .select()
    .single();

  if (error || !data) throw new Error(error?.message ?? 'Failed to create event.');
  return mapEventRow(data as EventRow);
}

export interface DiscoveredEvent {
  event: NodeworkEvent;
  distanceMeters?: number;
  isWithinGeofence: boolean;
}

export interface DiscoverNearbyOptions {
  citySlug?: string;
  includeLocalEvents?: NodeworkEvent[];
  skipSupabase?: boolean;
}

export interface DiscoverNearbyResult {
  events: DiscoveredEvent[];
  lumaLive: boolean;
  cityLabel: string;
  hasGpsFix: boolean;
}

export async function discoverNearbyEventsWithMeta(
  maxDistanceKm = 80,
  options?: DiscoverNearbyOptions
): Promise<DiscoverNearbyResult> {
  const now = Date.now();

  const fetchSupabaseEvents = async (): Promise<NodeworkEvent[]> => {
    if (options?.skipSupabase || !isSupabaseConfigured() || !supabase) return [];
    try {
      const { data } = await supabase
        .from('events')
        .select('*')
        .gte('ends_at', now - 2 * 60 * 60 * 1000);
      return ((data ?? []) as EventRow[]).map(mapEventRow);
    } catch {
      return [];
    }
  };

  const [supabaseEvents, userLocation, syncedLumaEvents] = await Promise.all([
    fetchSupabaseEvents(),
    captureCurrentLocationTag(),
    loadSyncedLumaEvents(),
  ]);

  const resolvedCitySlug =
    options?.citySlug ||
    (userLocation?.city ? normalizeCityToLumaSlug(userLocation.city) : 'istanbul');

  const lumaCityResult = await fetchLumaCityEvents(resolvedCitySlug);

  // Merge all sources cleanly (deduplicated by code / lumaUrl / id)
  const mergedMap = new Map<string, NodeworkEvent>();
  const addEvent = (ev: NodeworkEvent) => {
    const key = (ev.lumaUrl || ev.code || ev.id).toLowerCase();
    if (!mergedMap.has(key)) {
      mergedMap.set(key, ev);
    }
  };

  for (const ev of options?.includeLocalEvents ?? []) addEvent(ev);
  for (const ev of supabaseEvents) addEvent(ev);
  for (const ev of syncedLumaEvents) addEvent(ev);
  for (const ev of lumaCityResult.events) addEvent(ev);

  const cityFallbackCoord = LUMA_DISCOVER_CITIES.find(
    (c) => c.slug === resolvedCitySlug
  )?.coordinates;
  const refCoord = userLocation?.coordinates ?? cityFallbackCoord;

  const enriched: DiscoveredEvent[] = Array.from(mergedMap.values()).map((event) => {
    if (refCoord && event.coordinates) {
      const distanceMeters = Math.round(calculateDistanceMeters(refCoord, event.coordinates));
      return {
        event,
        distanceMeters,
        isWithinGeofence:
          Boolean(userLocation?.coordinates) &&
          distanceMeters <= (event.geofenceRadiusMeters || 500),
      };
    }
    return { event, isWithinGeofence: false };
  });

  const filtered = enriched
    .filter((item) => {
      // Always keep user-synced Luma events & local demo events regardless of distance
      if (item.event.source === 'luma_ics' || item.event.id.startsWith('demo_event_')) {
        return true;
      }
      return item.distanceMeters === undefined || item.distanceMeters <= maxDistanceKm * 1000;
    })
    .sort((a, b) => {
      if (a.isWithinGeofence !== b.isWithinGeofence) {
        return a.isWithinGeofence ? -1 : 1;
      }
      if (a.distanceMeters !== undefined && b.distanceMeters !== undefined) {
        return a.distanceMeters - b.distanceMeters;
      }
      return a.event.startsAt - b.event.startsAt;
    });

  return {
    events: filtered,
    lumaLive: lumaCityResult.live,
    cityLabel: lumaCityResult.cityLabel,
    hasGpsFix: Boolean(userLocation?.coordinates),
  };
}

export async function discoverNearbyEvents(maxDistanceKm = 80): Promise<DiscoveredEvent[]> {
  const res = await discoverNearbyEventsWithMeta(maxDistanceKm);
  return res.events;
}

/**
 * Checks a signed-in user into a Luma Calendar event in Supabase mode by
 * finding an existing Nodework Event Arena room with the same Luma code,
 * or automatically creating one so Luma attendees share the same live room.
 */
export async function checkInToLumaEvent(
  lumaEvent: NodeworkEvent,
  user: UserProfile
): Promise<{ event: NodeworkEvent; checkIn: EventCheckIn }> {
  if (!isSupabaseConfigured() || !supabase) {
    throw new Error('Supabase is not configured.');
  }

  let targetEvent = await findEventByCode(lumaEvent.code);
  if (!targetEvent) {
    const now = Date.now();
    const { data, error } = await supabase
      .from('events')
      .insert({
        code: lumaEvent.code.toUpperCase(),
        name: lumaEvent.name,
        description: lumaEvent.lumaUrl
          ? `${lumaEvent.description || ''}\nLuma: ${lumaEvent.lumaUrl}`.trim()
          : lumaEvent.description || '',
        venue_name: lumaEvent.venueName,
        city: lumaEvent.city || '',
        coordinates: lumaEvent.coordinates ?? null,
        geofence_radius_meters: lumaEvent.geofenceRadiusMeters || 650,
        starts_at: lumaEvent.startsAt || now,
        ends_at: lumaEvent.endsAt || now + 6 * 3_600_000,
        created_by: user.uid,
        attendee_count: 0,
        role_breakdown: emptyRoleBreakdown(),
        created_at: now,
      })
      .select()
      .single();

    if (error || !data) {
      // Handle race condition where another attendee just created the same Luma code
      targetEvent = await findEventByCode(lumaEvent.code);
      if (!targetEvent) {
        throw new Error(error?.message ?? 'Could not initialize Luma event room.');
      }
    } else {
      targetEvent = mapEventRow(data as EventRow);
    }
  }

  const checkIn = await checkInToEvent(targetEvent.id, user);
  return {
    event: {
      ...targetEvent,
      source: lumaEvent.source,
      lumaUrl: lumaEvent.lumaUrl,
      lumaApiId: lumaEvent.lumaApiId,
      lumaCalendarName: lumaEvent.lumaCalendarName,
      lumaHosts: lumaEvent.lumaHosts,
    },
    checkIn,
  };
}

export async function findEventByCode(code: string): Promise<NodeworkEvent | null> {
  if (!isSupabaseConfigured() || !supabase) return null;
  const normalized = code.trim().toUpperCase();
  if (!normalized) return null;

  const { data } = await supabase
    .from('events')
    .select('*')
    .eq('code', normalized)
    .maybeSingle();

  return data ? mapEventRow(data as EventRow) : null;
}

export async function checkInToEvent(eventId: string, user: UserProfile): Promise<EventCheckIn> {
  if (!isSupabaseConfigured() || !supabase) {
    throw new Error('Supabase is not configured.');
  }

  const { data: eventRaw } = await supabase
    .from('events')
    .select('*')
    .eq('id', eventId)
    .maybeSingle();
  if (!eventRaw) throw new Error('Event not found.');
  const event = mapEventRow(eventRaw as EventRow);

  const { data: existingRaw } = await supabase
    .from('event_checkins')
    .select('*')
    .eq('event_id', eventId)
    .eq('uid', user.uid)
    .maybeSingle();

  const userLoc = await captureCurrentLocationTag();
  let gpsVerified = false;
  if (userLoc?.coordinates && event.coordinates) {
    const dist = calculateDistanceMeters(userLoc.coordinates, event.coordinates);
    gpsVerified = dist <= (event.geofenceRadiusMeters || 500);
  }

  const seniority = classifySeniority(user.title);
  const now = Date.now();

  const checkInRow = {
    event_id: eventId,
    uid: user.uid,
    display_name: user.displayName,
    photo_url: user.photoUrl || '',
    title: user.title || '',
    company: user.company || '',
    seniority,
    checked_in_at: existingRaw ? Number(existingRaw.checked_in_at) : now,
    gps_verified: Boolean(existingRaw?.gps_verified || gpsVerified),
    peer_confirmations_count: existingRaw?.peer_confirmations_count ?? 0,
    confirmed_by: existingRaw?.confirmed_by ?? {},
    networked_count: existingRaw?.networked_count ?? 0,
    is_crowd_verified: existingRaw?.is_crowd_verified ?? false,
  };

  await supabase.from('event_checkins').upsert(checkInRow);
  await supabase.from('profiles').update({ active_event_id: eventId }).eq('uid', user.uid);

  if (!existingRaw) {
    const nextBreakdown: RoleBreakdown = {
      ...event.roleBreakdown,
      [seniority]: (event.roleBreakdown[seniority] ?? 0) + 1,
    };
    await supabase
      .from('events')
      .update({
        attendee_count: event.attendeeCount + 1,
        role_breakdown: nextBreakdown,
      })
      .eq('id', eventId);

    await supabase.from('event_leaderboard').upsert(
      {
        event_id: eventId,
        uid: user.uid,
        display_name: user.displayName,
        photo_url: user.photoUrl || '',
        score: 0,
        tier: 'red_dwarf',
        connections_count: 0,
        c_level_count: 0,
        updated_at: now,
      },
      { onConflict: 'event_id,uid', ignoreDuplicates: true }
    );
  }

  return {
    uid: checkInRow.uid,
    displayName: checkInRow.display_name,
    photoUrl: checkInRow.photo_url,
    title: checkInRow.title,
    company: checkInRow.company,
    seniority,
    checkedInAt: checkInRow.checked_in_at,
    gpsVerified: checkInRow.gps_verified,
    peerConfirmationsCount: checkInRow.peer_confirmations_count,
    confirmedBy: checkInRow.confirmed_by,
    networkedCount: checkInRow.networked_count,
    isCrowdVerified: checkInRow.is_crowd_verified,
  };
}

export async function checkOutFromEvent(uid: string): Promise<void> {
  if (!uid || !isSupabaseConfigured() || !supabase) return;
  try {
    await supabase.from('profiles').update({ active_event_id: null }).eq('uid', uid);
  } catch {
    // Gracefully fall back to local state clear
  }
}

export async function getActiveEventId(uid: string): Promise<string | null> {
  if (!isSupabaseConfigured() || !supabase) return null;
  const { data } = await supabase
    .from('profiles')
    .select('active_event_id')
    .eq('uid', uid)
    .maybeSingle();
  return (data?.active_event_id as string | null) ?? null;
}

export async function fetchEventById(eventId: string): Promise<NodeworkEvent | null> {
  if (!isSupabaseConfigured() || !supabase || !eventId) return null;
  const { data } = await supabase
    .from('events')
    .select('*')
    .eq('id', eventId)
    .maybeSingle();
  return data ? mapEventRow(data as EventRow) : null;
}

export async function checkIsEventAttendee(eventId: string, uid: string): Promise<boolean> {
  if (!isSupabaseConfigured() || !supabase || !eventId || !uid) return false;
  const { data } = await supabase
    .from('event_checkins')
    .select('uid')
    .eq('event_id', eventId)
    .eq('uid', uid)
    .maybeSingle();
  return Boolean(data);
}

/**
 * Returns all events the user checked into whose event day has passed (end_date < today),
 * ordered newest first, with per-event posts & connections counts.
 */
export async function fetchUserPastEvents(uid: string): Promise<PastEventSummary[]> {
  if (!isSupabaseConfigured() || !supabase || !uid) return [];

  const { data: checkInRows } = await supabase
    .from('event_checkins')
    .select('event_id, checked_in_at, gps_verified, networked_count')
    .eq('uid', uid);

  if (!checkInRows || checkInRows.length === 0) return [];

  const eventIds = checkInRows.map((r) => r.event_id as string);
  const checkInByEvent = new Map(
    checkInRows.map((r) => [
      r.event_id as string,
      {
        attendedAt: Number(r.checked_in_at),
        gpsVerified: Boolean(r.gps_verified),
        networkedCount: Number(r.networked_count ?? 0),
      },
    ])
  );

  const [{ data: eventRows }, { data: postRows }, { data: lbRows }] = await Promise.all([
    supabase.from('events').select('*').in('id', eventIds),
    supabase.from('feed_posts').select('event_id').in('event_id', eventIds),
    supabase
      .from('event_leaderboard')
      .select('event_id, connections_count')
      .eq('uid', uid)
      .in('event_id', eventIds),
  ]);

  const postsCountByEvent = new Map<string, number>();
  for (const row of postRows ?? []) {
    const id = row.event_id as string;
    postsCountByEvent.set(id, (postsCountByEvent.get(id) ?? 0) + 1);
  }

  const lbConnCountByEvent = new Map<string, number>();
  for (const row of lbRows ?? []) {
    lbConnCountByEvent.set(row.event_id as string, Number(row.connections_count ?? 0));
  }

  return ((eventRows ?? []) as EventRow[])
    .map(mapEventRow)
    .filter((ev) => isEventArchived(ev))
    .sort((a, b) => b.endsAt - a.endsAt)
    .map((event) => {
      const ci = checkInByEvent.get(event.id);
      return {
        event,
        attendedAt: ci?.attendedAt ?? event.startsAt,
        gpsVerified: ci?.gpsVerified ?? false,
        connectionsCount: lbConnCountByEvent.get(event.id) ?? ci?.networkedCount ?? 0,
        postsCount: postsCountByEvent.get(event.id) ?? 0,
      };
    });
}

// ============================================================================
// Scoring Engine, OCR Business Card Recording & Crowd Verification
// ============================================================================

async function applyLeaderboardPoints(params: {
  eventId: string;
  user: UserProfile;
  pointsToAdd: number;
  incrementConnections: boolean;
  isCLevel: boolean;
}): Promise<{ newTotalScore: number; newTier: ConstellationTier; tierUpgraded: boolean }> {
  const { data: prev } = await supabase
    .from('event_leaderboard')
    .select('*')
    .eq('event_id', params.eventId)
    .eq('uid', params.user.uid)
    .maybeSingle();

  const oldTier = (prev?.tier as ConstellationTier) ?? 'red_dwarf';
  const newTotalScore = (prev?.score ?? 0) + params.pointsToAdd;
  const newTier = getTierMeta(newTotalScore).tier;

  await supabase.from('event_leaderboard').upsert({
    event_id: params.eventId,
    uid: params.user.uid,
    display_name: params.user.displayName,
    photo_url: params.user.photoUrl || '',
    score: newTotalScore,
    tier: newTier,
    connections_count: (prev?.connections_count ?? 0) + (params.incrementConnections ? 1 : 0),
    c_level_count: (prev?.c_level_count ?? 0) + (params.isCLevel ? 1 : 0),
    updated_at: Date.now(),
  });

  return { newTotalScore, newTier, tierUpgraded: oldTier !== newTier };
}

export async function saveScannedBusinessCard(params: {
  user: UserProfile;
  ocr: OCRBusinessCardResult;
  personalNotes?: string;
  eventId?: string;
  eventName?: string;
}): Promise<{ contact: ScannedContact; scoreBreakdown?: EventScoreBreakdown }> {
  const fullName = params.ocr.fullName?.trim() || 'Unknown Contact';
  const seniority = classifySeniority(params.ocr.title);
  const cardHash = buildCardDedupeHash({
    email: params.ocr.email,
    phone: params.ocr.phone,
    fullName,
    company: params.ocr.company,
  });

  const locationTag = await captureCurrentLocationTag();
  let scoreBreakdown: EventScoreBreakdown | undefined;

  if (params.eventId && isSupabaseConfigured() && supabase) {
    const { data: already } = await supabase
      .from('event_scored_hashes')
      .select('points')
      .eq('event_id', params.eventId)
      .eq('user_id', params.user.uid)
      .eq('target_hash', cardHash)
      .maybeSingle();

    if (already) {
      const { data: lb } = await supabase
        .from('event_leaderboard')
        .select('score')
        .eq('event_id', params.eventId)
        .eq('uid', params.user.uid)
        .maybeSingle();
      const curScore = lb?.score ?? 0;
      scoreBreakdown = {
        basePoints: 0,
        seniority,
        multiplier: SENIORITY_MULTIPLIERS[seniority],
        depthBonus: 0,
        totalPoints: 0,
        newTotalScore: curScore,
        newTier: getTierMeta(curScore).tier,
        tierUpgraded: false,
        alreadyScored: true,
      };
    } else {
      const basePoints = BASE_POINTS.ocr_scan;
      const multiplier = SENIORITY_MULTIPLIERS[seniority];
      const depthBonus = params.personalNotes?.trim() ? DEPTH_BONUS_POINTS.note : 0;
      const totalPoints = Math.round(basePoints * multiplier) + depthBonus;
      const now = Date.now();

      await supabase.from('event_scored_hashes').insert({
        event_id: params.eventId,
        user_id: params.user.uid,
        target_hash: cardHash,
        points: totalPoints,
        scored_at: now,
      });

      const lbResult = await applyLeaderboardPoints({
        eventId: params.eventId,
        user: params.user,
        pointsToAdd: totalPoints,
        incrementConnections: true,
        isCLevel: seniority === 'c_level',
      });

      const { data: existingCard } = await supabase
        .from('event_verified_cards')
        .select('*')
        .eq('event_id', params.eventId)
        .eq('card_hash', cardHash)
        .maybeSingle();

      if (!existingCard) {
        await supabase.from('event_verified_cards').insert({
          event_id: params.eventId,
          card_hash: cardHash,
          display_name: fullName,
          title: params.ocr.title || '',
          company: params.ocr.company || '',
          seniority,
          verified_by_count: 1,
          added_to_network_count: 1,
          is_crowd_verified: false,
          first_seen_at: now,
          last_seen_at: now,
        });
      } else {
        const nextCount = (existingCard.verified_by_count ?? 0) + 1;
        await supabase
          .from('event_verified_cards')
          .update({
            verified_by_count: nextCount,
            added_to_network_count: (existingCard.added_to_network_count ?? 0) + 1,
            is_crowd_verified: nextCount >= 2,
            last_seen_at: now,
          })
          .eq('event_id', params.eventId)
          .eq('card_hash', cardHash);
      }

      scoreBreakdown = {
        basePoints,
        seniority,
        multiplier,
        depthBonus,
        totalPoints,
        newTotalScore: lbResult.newTotalScore,
        newTier: lbResult.newTier,
        tierUpgraded: lbResult.tierUpgraded,
        alreadyScored: false,
      };
    }
  }

  const now = Date.now();
  let contactId = `scan_${now}`;
  if (isSupabaseConfigured() && supabase) {
    const { data } = await supabase
      .from('scanned_contacts')
      .insert({
        user_id: params.user.uid,
        card_hash: cardHash,
        full_name: fullName,
        title: params.ocr.title || '',
        company: params.ocr.company || '',
        email: params.ocr.email || '',
        phone: params.ocr.phone || '',
        linkedin_url: params.ocr.linkedinUrl || '',
        website: params.ocr.website || '',
        seniority,
        event_id: params.eventId ?? null,
        event_name: params.eventName ?? null,
        location_tag: locationTag ?? null,
        personal_notes: params.personalNotes?.trim() || '',
        points_awarded: scoreBreakdown?.totalPoints ?? 0,
        created_at: now,
      })
      .select('id')
      .single();
    if (data?.id) contactId = data.id as string;
  }

  const contact: ScannedContact = {
    id: contactId,
    cardHash,
    fullName,
    title: params.ocr.title || '',
    company: params.ocr.company || '',
    email: params.ocr.email || '',
    phone: params.ocr.phone || '',
    linkedinUrl: params.ocr.linkedinUrl || '',
    website: params.ocr.website || '',
    seniority,
    eventId: params.eventId,
    eventName: params.eventName,
    locationTag,
    personalNotes: params.personalNotes?.trim() || '',
    pointsAwarded: scoreBreakdown?.totalPoints ?? 0,
    createdAt: now,
  };

  return { contact, scoreBreakdown };
}

export async function scoreMutualHandshakeAtEvent(params: {
  eventId: string;
  user: UserProfile;
  peerProfile: UserProfile;
}): Promise<EventScoreBreakdown> {
  const dedupeKey = `peer_${params.peerProfile.uid}`;
  const seniority = classifySeniority(params.peerProfile.title);

  const { data: already } = await supabase
    .from('event_scored_hashes')
    .select('points')
    .eq('event_id', params.eventId)
    .eq('user_id', params.user.uid)
    .eq('target_hash', dedupeKey)
    .maybeSingle();

  if (already) {
    const { data: lb } = await supabase
      .from('event_leaderboard')
      .select('score')
      .eq('event_id', params.eventId)
      .eq('uid', params.user.uid)
      .maybeSingle();
    const curScore = lb?.score ?? 0;
    return {
      basePoints: 0,
      seniority,
      multiplier: SENIORITY_MULTIPLIERS[seniority],
      depthBonus: 0,
      totalPoints: 0,
      newTotalScore: curScore,
      newTier: getTierMeta(curScore).tier,
      tierUpgraded: false,
      alreadyScored: true,
    };
  }

  const basePoints = BASE_POINTS.mutual_handshake;
  const multiplier = SENIORITY_MULTIPLIERS[seniority];
  const totalPoints = Math.round(basePoints * multiplier);

  await supabase.from('event_scored_hashes').insert({
    event_id: params.eventId,
    user_id: params.user.uid,
    target_hash: dedupeKey,
    points: totalPoints,
    scored_at: Date.now(),
  });

  const lbResult = await applyLeaderboardPoints({
    eventId: params.eventId,
    user: params.user,
    pointsToAdd: totalPoints,
    incrementConnections: true,
    isCLevel: seniority === 'c_level',
  });

  return {
    basePoints,
    seniority,
    multiplier,
    depthBonus: 0,
    totalPoints,
    newTotalScore: lbResult.newTotalScore,
    newTier: lbResult.newTier,
    tierUpgraded: lbResult.tierUpgraded,
    alreadyScored: false,
  };
}

export async function confirmAttendeePresence(
  eventId: string,
  targetUid: string,
  confirmer: UserProfile
): Promise<{ confirmed: boolean; newConfirmCount: number; isCrowdVerified: boolean }> {
  if (targetUid === confirmer.uid) {
    throw new Error('You cannot verify your own presence.');
  }

  const { data: target } = await supabase
    .from('event_checkins')
    .select('*')
    .eq('event_id', eventId)
    .eq('uid', targetUid)
    .maybeSingle();

  if (!target) throw new Error('Attendee is not checked in to this event.');

  const confirmedBy = (target.confirmed_by ?? {}) as Record<string, true>;
  if (confirmedBy[confirmer.uid]) {
    return {
      confirmed: false,
      newConfirmCount: target.peer_confirmations_count ?? 0,
      isCrowdVerified: Boolean(target.is_crowd_verified),
    };
  }

  const newConfirmCount = (target.peer_confirmations_count ?? 0) + 1;
  const isCrowdVerified = newConfirmCount >= 2 || (Boolean(target.gps_verified) && newConfirmCount >= 1);

  await supabase
    .from('event_checkins')
    .update({
      peer_confirmations_count: newConfirmCount,
      is_crowd_verified: isCrowdVerified,
      confirmed_by: { ...confirmedBy, [confirmer.uid]: true },
    })
    .eq('event_id', eventId)
    .eq('uid', targetUid);

  await applyLeaderboardPoints({
    eventId,
    user: confirmer,
    pointsToAdd: BASE_POINTS.peer_verify,
    incrementConnections: false,
    isCLevel: false,
  });

  return { confirmed: true, newConfirmCount, isCrowdVerified };
}

export async function awardEventDepthBonus(params: {
  eventId: string;
  user: UserProfile;
  targetId: string;
  bonusType: keyof typeof DEPTH_BONUS_POINTS;
}): Promise<number> {
  if (!isSupabaseConfigured() || !supabase) return 0;

  const key = `depth_${params.targetId}_${params.bonusType}`;
  const { data: exists } = await supabase
    .from('event_scored_hashes')
    .select('points')
    .eq('event_id', params.eventId)
    .eq('user_id', params.user.uid)
    .eq('target_hash', key)
    .maybeSingle();

  if (exists) return 0;

  const points = DEPTH_BONUS_POINTS[params.bonusType];
  await supabase.from('event_scored_hashes').insert({
    event_id: params.eventId,
    user_id: params.user.uid,
    target_hash: key,
    points,
    scored_at: Date.now(),
  });

  await applyLeaderboardPoints({
    eventId: params.eventId,
    user: params.user,
    pointsToAdd: points,
    incrementConnections: false,
    isCLevel: false,
  });

  return points;
}

// ============================================================================
// Real-Time Event Room & Scanned Contacts Subscriptions
// ============================================================================

export interface LiveEventRoomState {
  event: NodeworkEvent | null;
  leaderboard: EventLeaderboardEntry[];
  checkIns: EventCheckIn[];
  verifiedCards: EventVerifiedCard[];
}

export function subscribeToEventRoom(
  eventId: string,
  callback: (state: LiveEventRoomState) => void
): () => void {
  if (!isSupabaseConfigured() || !supabase) return () => {};

  const load = async () => {
    const [evRes, lbRes, ciRes, vcRes] = await Promise.all([
      supabase.from('events').select('*').eq('id', eventId).maybeSingle(),
      supabase
        .from('event_leaderboard')
        .select('*')
        .eq('event_id', eventId)
        .order('score', { ascending: false }),
      supabase
        .from('event_checkins')
        .select('*')
        .eq('event_id', eventId)
        .order('peer_confirmations_count', { ascending: false }),
      supabase
        .from('event_verified_cards')
        .select('*')
        .eq('event_id', eventId)
        .order('verified_by_count', { ascending: false }),
    ]);

    const event = evRes.data ? mapEventRow(evRes.data as EventRow) : null;
    const leaderboard: EventLeaderboardEntry[] = (lbRes.data ?? []).map((r) => ({
      uid: r.uid,
      displayName: r.display_name,
      photoUrl: r.photo_url || '',
      score: r.score,
      tier: r.tier as ConstellationTier,
      connectionsCount: r.connections_count,
      cLevelCount: r.c_level_count,
      updatedAt: Number(r.updated_at),
    }));
    const checkIns: EventCheckIn[] = (ciRes.data ?? []).map((r) => ({
      uid: r.uid,
      displayName: r.display_name,
      photoUrl: r.photo_url || '',
      title: r.title || '',
      company: r.company || '',
      seniority: r.seniority as SeniorityLevel,
      checkedInAt: Number(r.checked_in_at),
      gpsVerified: Boolean(r.gps_verified),
      peerConfirmationsCount: r.peer_confirmations_count ?? 0,
      confirmedBy: r.confirmed_by ?? {},
      networkedCount: r.networked_count ?? 0,
      isCrowdVerified: Boolean(r.is_crowd_verified),
    }));
    const verifiedCards: EventVerifiedCard[] = (vcRes.data ?? []).map((r) => ({
      cardHash: r.card_hash,
      displayName: r.display_name,
      title: r.title || '',
      company: r.company || '',
      seniority: r.seniority as SeniorityLevel,
      verifiedByCount: r.verified_by_count ?? 1,
      addedToNetworkCount: r.added_to_network_count ?? 1,
      isCrowdVerified: Boolean(r.is_crowd_verified),
      firstSeenAt: Number(r.first_seen_at),
      lastSeenAt: Number(r.last_seen_at),
    }));

    callback({ event, leaderboard, checkIns, verifiedCards });
  };

  load().catch(() => {});

  const channel = supabase
    .channel(createRealtimeChannelName(`event-room-${eventId}`))
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'event_leaderboard', filter: `event_id=eq.${eventId}` },
      () => load().catch(() => {})
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'event_checkins', filter: `event_id=eq.${eventId}` },
      () => load().catch(() => {})
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'event_verified_cards', filter: `event_id=eq.${eventId}` },
      () => load().catch(() => {})
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}

export function subscribeToScannedContacts(
  uid: string,
  callback: (contacts: ScannedContact[]) => void
): () => void {
  if (!isSupabaseConfigured() || !supabase) return () => {};

  const load = () => {
    supabase
      .from('scanned_contacts')
      .select('*')
      .eq('user_id', uid)
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        const mapped: ScannedContact[] = (data ?? []).map((r) => ({
          id: r.id,
          cardHash: r.card_hash,
          fullName: r.full_name,
          title: r.title || '',
          company: r.company || '',
          email: r.email || '',
          phone: r.phone || '',
          linkedinUrl: r.linkedin_url || '',
          website: r.website || '',
          seniority: r.seniority as SeniorityLevel,
          eventId: r.event_id || undefined,
          eventName: r.event_name || undefined,
          locationTag: (r.location_tag as LocationTag | null) ?? undefined,
          personalNotes: r.personal_notes || '',
          pointsAwarded: r.points_awarded ?? 0,
          createdAt: Number(r.created_at),
        }));
        callback(mapped);
      });
  };

  load();

  const channel = supabase
    .channel(createRealtimeChannelName(`scanned-contacts-${uid}`))
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'scanned_contacts', filter: `user_id=eq.${uid}` },
      load
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}
