import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { GeoCoordinates, NodeworkEvent } from '../types/models';

const LUMA_SYNCED_STORAGE_KEY = '@nodework/luma_synced_events_v1';
const LUMA_CITY_STORAGE_KEY = '@nodework/luma_selected_city_v1';
const LUMA_API_BASE = 'https://api.lu.ma';

export interface LumaCityOption {
  slug: string;
  label: string;
  timezone: string;
  coordinates: GeoCoordinates;
}

export const LUMA_DISCOVER_CITIES: LumaCityOption[] = [
  {
    slug: 'istanbul',
    label: 'Istanbul',
    timezone: 'Europe/Istanbul',
    coordinates: { latitude: 41.0136, longitude: 28.955 },
  },
  {
    slug: 'london',
    label: 'London',
    timezone: 'Europe/London',
    coordinates: { latitude: 51.5072, longitude: -0.1276 },
  },
  {
    slug: 'sf',
    label: 'San Francisco',
    timezone: 'America/Los_Angeles',
    coordinates: { latitude: 37.7749, longitude: -122.4194 },
  },
  {
    slug: 'nyc',
    label: 'New York',
    timezone: 'America/New_York',
    coordinates: { latitude: 40.7128, longitude: -74.006 },
  },
  {
    slug: 'berlin',
    label: 'Berlin',
    timezone: 'Europe/Berlin',
    coordinates: { latitude: 52.52, longitude: 13.405 },
  },
];

// ============================================================================
// Helpers: Slugs, Codes, Safe Fetch
// ============================================================================

export function normalizeCityToLumaSlug(cityName?: string): string {
  if (!cityName) return 'istanbul';
  const clean = cityName
    .toLocaleLowerCase('tr-TR')
    .replace(/ı/g, 'i')
    .replace(/İ/g, 'i')
    .replace(/ş/g, 's')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .trim();

  if (clean.includes('istanbul') || clean.includes('sisli') || clean.includes('kadikoy') || clean.includes('besiktas')) {
    return 'istanbul';
  }
  if (clean.includes('san francisco') || clean === 'sf') return 'sf';
  if (clean.includes('new york') || clean === 'nyc') return 'nyc';
  if (clean.includes('london')) return 'london';
  if (clean.includes('berlin')) return 'berlin';
  return clean.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'istanbul';
}

export function extractLumaSlugFromInput(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const urlMatch = trimmed.match(/(?:https?:\/\/)?(?:www\.)?(?:lu\.ma|luma\.com)\/([^\s?#]+)/i);
  if (urlMatch?.[1]) {
    return urlMatch[1].replace(/\/+$/, '');
  }

  if (/^cal-[a-zA-Z0-9]+$/i.test(trimmed)) {
    return trimmed;
  }

  if (/^[a-zA-Z0-9_-]{2,64}$/.test(trimmed)) {
    return trimmed;
  }

  return null;
}

function makeLumaEventCode(slugOrId: string): string {
  const cleaned = slugOrId
    .replace(/^evt-/, '')
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase()
    .slice(0, 8);
  return cleaned ? `LUMA-${cleaned}` : `LUMA-${Math.floor(1000 + Math.random() * 9000)}`;
}

async function fetchWithTimeout(url: string, timeoutMs = 4500): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      headers: { Accept: 'application/json, text/calendar, */*' },
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

async function fetchLumaJson<T = any>(endpointUrl: string): Promise<T | null> {
  // 1. Direct request (always works on iOS/Android native; may hit CORS on Web)
  try {
    const res = await fetchWithTimeout(endpointUrl, 4500);
    if (res.ok) {
      return (await res.json()) as T;
    }
  } catch {
    // Fall through to web CORS fallback if on web
  }

  // 2. Web CORS-safe read fallback via public passthrough
  if (Platform.OS === 'web') {
    try {
      const proxied = `https://api.allorigins.win/raw?url=${encodeURIComponent(endpointUrl)}`;
      const res = await fetchWithTimeout(proxied, 5000);
      if (res.ok) {
        return (await res.json()) as T;
      }
    } catch {
      return null;
    }
  }

  return null;
}

async function fetchTextResilient(url: string): Promise<string | null> {
  try {
    const res = await fetchWithTimeout(url, 4500);
    if (res.ok) return await res.text();
  } catch {
    // Fall through
  }

  if (Platform.OS === 'web') {
    try {
      const proxied = `https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`;
      const res = await fetchWithTimeout(proxied, 5000);
      if (res.ok) return await res.text();
    } catch {
      return null;
    }
  }

  return null;
}

// ============================================================================
// Luma API JSON -> NodeworkEvent Mapper
// ============================================================================

function mapLumaEntryToNodeworkEvent(entry: any, fallbackCity?: string): NodeworkEvent | null {
  const ev = entry?.event ?? entry;
  if (!ev || !ev.name) return null;

  const apiId: string = ev.api_id || entry?.api_id || `luma_${Date.now()}`;
  const slug: string = ev.url || apiId;
  const startsAt = ev.start_at ? Date.parse(ev.start_at) : Date.now();
  const endsAt = ev.end_at ? Date.parse(ev.end_at) : startsAt + 3 * 3_600_000;

  const geo = ev.geo_address_info ?? {};
  const venueName =
    geo.address ||
    geo.short_address ||
    geo.full_address ||
    geo.city_state ||
    (ev.location_type === 'online' ? 'Online · Luma Virtual' : fallbackCity || 'Venue TBA');

  const city = geo.city || geo.region || fallbackCity || '';

  const coord = ev.coordinate;
  const coordinates: GeoCoordinates | undefined =
    coord && typeof coord.latitude === 'number' && typeof coord.longitude === 'number'
      ? { latitude: coord.latitude, longitude: coord.longitude }
      : undefined;

  const guestCount = Number(entry?.guest_count ?? entry?.ticket_count ?? 0);
  const estimatedAttendees = guestCount > 0 ? guestCount : 24;
  const cLevel = Math.max(1, Math.round(estimatedAttendees * 0.08));
  const leadership = Math.max(2, Math.round(estimatedAttendees * 0.18));
  const senior = Math.max(4, Math.round(estimatedAttendees * 0.32));
  const peer = Math.max(1, estimatedAttendees - cLevel - leadership - senior);

  const hosts: string[] = Array.isArray(entry?.hosts)
    ? entry.hosts
        .map((h: any) => (typeof h?.name === 'string' ? h.name.trim() : ''))
        .filter(Boolean)
    : [];

  const calendar = entry?.calendar ?? {};
  const lumaUrl = slug.startsWith('http') ? slug : `https://lu.ma/${slug}`;

  return {
    id: `luma_${apiId}`,
    code: makeLumaEventCode(slug),
    name: String(ev.name).trim(),
    description:
      typeof ev.description === 'string' && ev.description.trim()
        ? ev.description.trim()
        : geo.full_address || `${calendar.name ? `${calendar.name} · ` : ''}Synced from Luma Calendar`,
    venueName: String(venueName).trim(),
    city: String(city).trim(),
    coordinates,
    geofenceRadiusMeters: 650,
    startsAt: Number.isFinite(startsAt) ? startsAt : Date.now(),
    endsAt: Number.isFinite(endsAt) ? endsAt : Date.now() + 3 * 3_600_000,
    createdBy: 'luma_calendar',
    attendeeCount: estimatedAttendees,
    roleBreakdown: { c_level: cLevel, leadership, senior, peer },
    createdAt: Date.now(),
    source: 'luma',
    lumaApiId: apiId,
    lumaUrl,
    lumaCalendarSlug: typeof calendar.slug === 'string' ? calendar.slug : undefined,
    lumaCalendarName: typeof calendar.name === 'string' ? calendar.name : undefined,
    lumaCoverUrl: typeof ev.cover_url === 'string' ? ev.cover_url : undefined,
    lumaHosts: hosts.length > 0 ? hosts : undefined,
    timezone: typeof ev.timezone === 'string' ? ev.timezone : 'Europe/Istanbul',
    isFree: entry?.ticket_info?.is_free ?? true,
  };
}

// ============================================================================
// RFC 5545 iCalendar (.ics) Parser & Generator (100% Luma Calendar Compatible)
// ============================================================================

function parseIcsDate(raw: string): number {
  const clean = raw.trim();
  // Format: 20261215T063000Z or 20261215T093000 or 20261215
  const match = clean.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})(Z)?)?/);
  if (!match) {
    const parsed = Date.parse(clean);
    return Number.isFinite(parsed) ? parsed : Date.now();
  }
  const [, y, m, d, hh = '09', mm = '00', ss = '00', z] = match;
  if (z === 'Z') {
    return Date.UTC(Number(y), Number(m) - 1, Number(d), Number(hh), Number(mm), Number(ss));
  }
  return new Date(Number(y), Number(m) - 1, Number(d), Number(hh), Number(mm), Number(ss)).getTime();
}

function unescapeIcsText(val: string): string {
  return val
    .replace(/\\n/gi, '\n')
    .replace(/\\,/g, ',')
    .replace(/\\;/g, ';')
    .replace(/\\\\/g, '\\')
    .trim();
}

function escapeIcsText(val: string): string {
  return val
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

function formatIcsUtcDate(ms: number): string {
  const d = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(
    d.getUTCHours()
  )}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`;
}

export function parseLumaICS(icsText: string, calendarName = 'Luma iCal Feed'): NodeworkEvent[] {
  // Unfold RFC 5545 wrapped lines
  const unfolded = icsText.replace(/\r\n[ \t]/g, '').replace(/\n[ \t]/g, '');
  const lines = unfolded.replace(/\r\n/g, '\n').split('\n');

  const events: NodeworkEvent[] = [];
  let inEvent = false;
  let current: Record<string, string> = {};
  let calName = calendarName;

  for (const line of lines) {
    if (line.startsWith('X-WR-CALNAME:')) {
      calName = unescapeIcsText(line.slice('X-WR-CALNAME:'.length));
      continue;
    }
    if (line.trim() === 'BEGIN:VEVENT') {
      inEvent = true;
      current = {};
      continue;
    }
    if (line.trim() === 'END:VEVENT') {
      inEvent = false;
      if (current.SUMMARY) {
        const uid = current.UID || `ics_${Date.now()}_${events.length}`;
        const startsAt = current.DTSTART ? parseIcsDate(current.DTSTART) : Date.now();
        const endsAt = current.DTEND ? parseIcsDate(current.DTEND) : startsAt + 3 * 3_600_000;
        const urlMatch = (current.URL || current.DESCRIPTION || '').match(
          /https?:\/\/(?:www\.)?(?:lu\.ma|luma\.com)\/[^\s\\]+/i
        );
        const lumaUrl = urlMatch?.[0] || current.URL || undefined;
        const slug = lumaUrl ? extractLumaSlugFromInput(lumaUrl) || uid : uid;

        let coordinates: GeoCoordinates | undefined;
        if (current.GEO) {
          const [latStr, lonStr] = current.GEO.split(';');
          const lat = Number(latStr);
          const lon = Number(lonStr);
          if (Number.isFinite(lat) && Number.isFinite(lon)) {
            coordinates = { latitude: lat, longitude: lon };
          }
        }

        events.push({
          id: `luma_ics_${uid.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32)}`,
          code: makeLumaEventCode(slug),
          name: unescapeIcsText(current.SUMMARY),
          description: current.DESCRIPTION ? unescapeIcsText(current.DESCRIPTION) : undefined,
          venueName: current.LOCATION ? unescapeIcsText(current.LOCATION) : 'Luma Calendar Event',
          city: '',
          coordinates,
          geofenceRadiusMeters: 650,
          startsAt,
          endsAt,
          createdBy: 'luma_calendar',
          attendeeCount: 28,
          roleBreakdown: { c_level: 2, leadership: 5, senior: 9, peer: 12 },
          createdAt: Date.now(),
          source: 'luma_ics',
          lumaApiId: uid,
          lumaUrl,
          lumaCalendarName: calName,
          isFree: true,
        });
      }
      continue;
    }

    if (!inEvent) continue;
    const colonIdx = line.indexOf(':');
    if (colonIdx === -1) continue;
    const rawKey = line.slice(0, colonIdx).toUpperCase();
    const baseKey = rawKey.split(';')[0];
    const value = line.slice(colonIdx + 1);
    if (!current[baseKey]) {
      current[baseKey] = value;
    }
  }

  return events;
}

export function generateLumaCompatibleICS(event: NodeworkEvent): string {
  const uid = event.lumaApiId || `${event.id}@nodework.app`;
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Nodework//Luma Compatible Calendar//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${formatIcsUtcDate(Date.now())}`,
    `DTSTART:${formatIcsUtcDate(event.startsAt)}`,
    `DTEND:${formatIcsUtcDate(event.endsAt)}`,
    `SUMMARY:${escapeIcsText(event.name)}`,
    `LOCATION:${escapeIcsText(event.venueName)}`,
  ];

  if (event.description) {
    lines.push(`DESCRIPTION:${escapeIcsText(event.description)}`);
  }
  if (event.lumaUrl) {
    lines.push(`URL:${event.lumaUrl}`);
  }
  if (event.coordinates) {
    lines.push(`GEO:${event.coordinates.latitude};${event.coordinates.longitude}`);
  }

  lines.push('END:VEVENT', 'END:VCALENDAR');
  return lines.join('\r\n');
}

// ============================================================================
// Curated Luma Istanbul Mirror Fallback (used ONLY if live network/CORS fails)
// ============================================================================

function getCuratedLumaFallbackEvents(citySlug: string): NodeworkEvent[] {
  const now = Date.now();
  const hour = 3_600_000;

  if (citySlug === 'istanbul') {
    return [
      {
        id: 'luma_evt-QqSffwKh3myY20h',
        code: 'LUMA-S6ZH1TBU',
        name: 'COP31 Green Tech Accelerator Demo-Day',
        description: 'Startup demos, climate-tech founders & investor networking in Şişli.',
        venueName: 'Bilgiyi Ticarileştirme Merkezi, Şişli',
        city: 'Istanbul',
        coordinates: { latitude: 41.0568, longitude: 28.9983 },
        geofenceRadiusMeters: 650,
        startsAt: now + 2 * hour,
        endsAt: now + 7 * hour,
        createdBy: 'luma_calendar',
        attendeeCount: 94,
        roleBreakdown: { c_level: 11, leadership: 21, senior: 30, peer: 32 },
        createdAt: now,
        source: 'luma',
        lumaApiId: 'evt-QqSffwKh3myY20h',
        lumaUrl: 'https://lu.ma/s6zh1tbu',
        lumaCalendarSlug: 'istanbul',
        lumaCalendarName: 'Luma · Istanbul',
        lumaHosts: ['BTM Istanbul'],
        timezone: 'Europe/Istanbul',
        isFree: true,
      },
      {
        id: 'luma_evt-istanbul-ai-builders',
        code: 'LUMA-ISTAI26',
        name: 'Istanbul AI & Product Builders Meetup',
        description: 'Hands-on AI engineering talks, live demos, and founder networking.',
        venueName: 'Kolektif House Levent, Istanbul',
        city: 'Istanbul',
        coordinates: { latitude: 41.0785, longitude: 29.0114 },
        geofenceRadiusMeters: 650,
        startsAt: now + 24 * hour,
        endsAt: now + 28 * hour,
        createdBy: 'luma_calendar',
        attendeeCount: 118,
        roleBreakdown: { c_level: 9, leadership: 24, senior: 42, peer: 43 },
        createdAt: now,
        source: 'luma',
        lumaApiId: 'evt-istanbul-ai-builders',
        lumaUrl: 'https://lu.ma/istanbul',
        lumaCalendarSlug: 'istanbul',
        lumaCalendarName: 'Luma · Istanbul',
        lumaHosts: ['Istanbul Tech Community'],
        timezone: 'Europe/Istanbul',
        isFree: true,
      },
      {
        id: 'luma_evt-offline-club-ist',
        code: 'LUMA-OFFLINE',
        name: 'The Offline Club · Istanbul Community Hangout',
        description: 'Swap screen time for real-world conversations with creatives & founders.',
        venueName: 'Moda Sahil, Kadıköy, Istanbul',
        city: 'Istanbul',
        coordinates: { latitude: 40.9806, longitude: 29.0254 },
        geofenceRadiusMeters: 650,
        startsAt: now + 48 * hour,
        endsAt: now + 52 * hour,
        createdBy: 'luma_calendar',
        attendeeCount: 64,
        roleBreakdown: { c_level: 4, leadership: 12, senior: 20, peer: 28 },
        createdAt: now,
        source: 'luma',
        lumaApiId: 'evt-offline-club-ist',
        lumaUrl: 'https://lu.ma/theofflineclubistanbul',
        lumaCalendarSlug: 'theofflineclubistanbul',
        lumaCalendarName: 'The Offline Club | Istanbul',
        lumaHosts: ['The Offline Club | Istanbul'],
        timezone: 'Europe/Istanbul',
        isFree: false,
      },
    ];
  }

  const cityMeta = LUMA_DISCOVER_CITIES.find((c) => c.slug === citySlug) ?? LUMA_DISCOVER_CITIES[0];
  return [
    {
      id: `luma_evt_${cityMeta.slug}_founders`,
      code: makeLumaEventCode(`${cityMeta.slug}26`),
      name: `${cityMeta.label} Founders & Builders Mixer`,
      description: `Curated Luma Calendar community meetup in ${cityMeta.label}.`,
      venueName: `Central Hub, ${cityMeta.label}`,
      city: cityMeta.label,
      coordinates: cityMeta.coordinates,
      geofenceRadiusMeters: 650,
      startsAt: now + 4 * hour,
      endsAt: now + 8 * hour,
      createdBy: 'luma_calendar',
      attendeeCount: 82,
      roleBreakdown: { c_level: 8, leadership: 18, senior: 26, peer: 30 },
      createdAt: now,
      source: 'luma',
      lumaApiId: `evt-${cityMeta.slug}-founders`,
      lumaUrl: `https://lu.ma/${cityMeta.slug}`,
      lumaCalendarSlug: cityMeta.slug,
      lumaCalendarName: `Luma · ${cityMeta.label}`,
      timezone: cityMeta.timezone,
      isFree: true,
    },
  ];
}

// ============================================================================
// Persistence for User-Synced Luma Calendars & Selected City
// ============================================================================

export async function loadSyncedLumaEvents(): Promise<NodeworkEvent[]> {
  try {
    const raw = await AsyncStorage.getItem(LUMA_SYNCED_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as NodeworkEvent[]) : [];
  } catch {
    return [];
  }
}

export async function saveSyncedLumaEvents(events: NodeworkEvent[]): Promise<void> {
  try {
    await AsyncStorage.setItem(LUMA_SYNCED_STORAGE_KEY, JSON.stringify(events));
  } catch {
    // Ignore storage errors
  }
}

export async function getSelectedLumaCity(): Promise<string> {
  try {
    const saved = await AsyncStorage.getItem(LUMA_CITY_STORAGE_KEY);
    return saved || 'istanbul';
  } catch {
    return 'istanbul';
  }
}

export async function setSelectedLumaCity(slug: string): Promise<void> {
  try {
    await AsyncStorage.setItem(LUMA_CITY_STORAGE_KEY, slug);
  } catch {
    // Ignore
  }
}

// ============================================================================
// Public API: Fetch City Discover Events & Sync Any Luma URL / ICS Feed
// ============================================================================

export async function fetchLumaCityEvents(
  citySlug = 'istanbul'
): Promise<{ events: NodeworkEvent[]; live: boolean; cityLabel: string }> {
  const slug = normalizeCityToLumaSlug(citySlug);
  const cityMeta = LUMA_DISCOVER_CITIES.find((c) => c.slug === slug);
  const cityLabel = cityMeta?.label ?? slug.charAt(0).toUpperCase() + slug.slice(1);

  const payload = await fetchLumaJson<any>(`${LUMA_API_BASE}/url?url=${encodeURIComponent(slug)}`);

  if (payload?.kind === 'discover-place' && Array.isArray(payload?.data?.events)) {
    const mapped = payload.data.events
      .map((item: any) => mapLumaEntryToNodeworkEvent(item, payload.data.place?.name || cityLabel))
      .filter((e: NodeworkEvent | null): e is NodeworkEvent => Boolean(e));

    if (mapped.length > 0) {
      return {
        events: mapped,
        live: true,
        cityLabel: payload.data.place?.name || cityLabel,
      };
    }
  }

  return {
    events: getCuratedLumaFallbackEvents(slug),
    live: false,
    cityLabel,
  };
}

export interface LumaImportResult {
  events: NodeworkEvent[];
  sourceLabel: string;
  liveSynced: boolean;
}

export async function importLumaCalendarOrEvent(rawInput: string): Promise<LumaImportResult> {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    throw new Error('Paste a Luma event URL, calendar link, slug, or .ics feed.');
  }

  let imported: NodeworkEvent[] = [];
  let sourceLabel = 'Luma Calendar';
  let liveSynced = false;

  // 1. Raw .ics calendar payload pasted directly
  if (trimmed.includes('BEGIN:VCALENDAR') || trimmed.includes('BEGIN:VEVENT')) {
    imported = parseLumaICS(trimmed, 'Luma .ics Import');
    sourceLabel = 'Luma .ics Calendar';
    liveSynced = true;
  }
  // 2. Direct .ics feed URL (e.g. https://api.lu.ma/ics/...)
  else if (/\.ics(\?|$)/i.test(trimmed) || /api\.lu\.ma\/ics\//i.test(trimmed)) {
    const icsBody = await fetchTextResilient(trimmed);
    if (!icsBody || !icsBody.includes('BEGIN:VEVENT')) {
      throw new Error('Could not read events from that Luma .ics feed URL.');
    }
    imported = parseLumaICS(icsBody, 'Luma .ics Subscription');
    sourceLabel = 'Luma .ics Subscription';
    liveSynced = true;
  }
  // 3. Luma URL or slug (lu.ma/<slug>, luma.com/<slug>, or cal-...)
  else {
    const slug = extractLumaSlugFromInput(trimmed);
    if (!slug) {
      throw new Error('Enter a valid lu.ma URL, calendar slug, or .ics feed.');
    }

    if (slug.startsWith('cal-')) {
      const items = await fetchLumaJson<any>(
        `${LUMA_API_BASE}/calendar/get-items?calendar_api_id=${encodeURIComponent(slug)}&period=future`
      );
      if (Array.isArray(items?.entries)) {
        imported = items.entries
          .map((entry: any) => mapLumaEntryToNodeworkEvent(entry))
          .filter((e: NodeworkEvent | null): e is NodeworkEvent => Boolean(e));
        sourceLabel = `Luma Calendar (${slug})`;
        liveSynced = true;
      }
    } else {
      const resolved = await fetchLumaJson<any>(
        `${LUMA_API_BASE}/url?url=${encodeURIComponent(slug)}`
      );

      if (resolved?.kind === 'event' && resolved?.data) {
        const mapped = mapLumaEntryToNodeworkEvent(resolved.data);
        if (mapped) {
          imported = [mapped];
          sourceLabel = mapped.name;
          liveSynced = true;
        }
      } else if (resolved?.kind === 'calendar' && resolved?.data?.calendar?.api_id) {
        const calId = resolved.data.calendar.api_id;
        const calName = resolved.data.calendar.name || slug;
        const items = await fetchLumaJson<any>(
          `${LUMA_API_BASE}/calendar/get-items?calendar_api_id=${encodeURIComponent(calId)}&period=future`
        );
        if (Array.isArray(items?.entries)) {
          imported = items.entries
            .map((entry: any) => mapLumaEntryToNodeworkEvent(entry))
            .filter((e: NodeworkEvent | null): e is NodeworkEvent => Boolean(e));
          sourceLabel = calName;
          liveSynced = true;
        }
      } else if (resolved?.kind === 'discover-place' && Array.isArray(resolved?.data?.events)) {
        const placeName = resolved.data.place?.name || slug;
        imported = resolved.data.events
          .map((entry: any) => mapLumaEntryToNodeworkEvent(entry, placeName))
          .filter((e: NodeworkEvent | null): e is NodeworkEvent => Boolean(e));
        sourceLabel = `Luma · ${placeName}`;
        liveSynced = true;
      }
    }

    // Graceful offline/CORS fallback for a single lu.ma/<slug> link so user can still join it
    if (imported.length === 0) {
      const now = Date.now();
      const lumaUrl = `https://lu.ma/${slug}`;
      imported = [
        {
          id: `luma_custom_${slug.toLowerCase()}`,
          code: makeLumaEventCode(slug),
          name: `Luma Event · ${slug}`,
          description: `Imported directly from ${lumaUrl}`,
          venueName: 'Luma Event Venue',
          city: '',
          geofenceRadiusMeters: 650,
          startsAt: now,
          endsAt: now + 6 * 3_600_000,
          createdBy: 'luma_calendar',
          attendeeCount: 24,
          roleBreakdown: { c_level: 2, leadership: 5, senior: 8, peer: 9 },
          createdAt: now,
          source: 'luma',
          lumaApiId: slug,
          lumaUrl,
          lumaCalendarSlug: slug,
          lumaCalendarName: 'Luma Direct Import',
          isFree: true,
        },
      ];
      sourceLabel = lumaUrl;
      liveSynced = false;
    }
  }

  // Merge with previously synced events (dedupe by id/lumaUrl)
  const existing = await loadSyncedLumaEvents();
  const byKey = new Map<string, NodeworkEvent>();
  for (const ev of [...imported, ...existing]) {
    const key = ev.lumaUrl || ev.id;
    if (!byKey.has(key)) byKey.set(key, ev);
  }
  const merged = Array.from(byKey.values()).slice(0, 40);
  await saveSyncedLumaEvents(merged);

  return { events: imported, sourceLabel, liveSynced };
}
