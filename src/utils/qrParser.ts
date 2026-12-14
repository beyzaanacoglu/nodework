import { Connection } from '../types/models';

export type SocialPlatform = 'linkedin' | 'github' | 'x' | 'instagram' | 'web';

export type ParsedQRPayload =
  | {
      kind: 'nodework_peer';
      uid: string;
      eventId?: string;
      sig?: string;
      displayName?: string;
      raw: string;
    }
  | {
      kind: 'nodework_event';
      eventId?: string;
      eventCode?: string;
      raw: string;
    }
  | {
      kind: 'social_url';
      platform: SocialPlatform;
      platformLabel: string;
      handle: string;
      displayName: string;
      url: string;
      raw: string;
    }
  | {
      kind: 'vcard';
      fullName: string;
      company?: string;
      title?: string;
      phone?: string;
      email?: string;
      url?: string;
      raw: string;
    }
  | {
      kind: 'plain_text';
      label: string;
      text: string;
      raw: string;
    };

function parseQueryString(query: string): Record<string, string> {
  const result: Record<string, string> = {};
  const clean = query.startsWith('?') ? query.slice(1) : query;
  if (!clean) return result;
  for (const pair of clean.split('&')) {
    const [k, v = ''] = pair.split('=');
    if (!k) continue;
    try {
      result[decodeURIComponent(k)] = decodeURIComponent(v.replace(/\+/g, ' '));
    } catch {
      result[k] = v;
    }
  }
  return result;
}

function handleToDisplayName(handle: string): string {
  const cleaned = handle
    .replace(/^@/, '')
    .replace(/[-_.]+/g, ' ')
    .replace(/\d+$/g, '')
    .trim();
  if (!cleaned) return handle;
  return cleaned
    .split(/\s+/)
    .map((part) => (part ? part.charAt(0).toUpperCase() + part.slice(1) : ''))
    .join(' ');
}

function parseVCard(raw: string): ParsedQRPayload {
  const lines = raw.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
  let fullName = '';
  let fallbackName = '';
  let company = '';
  let title = '';
  let phone = '';
  let email = '';
  let url = '';

  for (const line of lines) {
    const idx = line.indexOf(':');
    if (idx === -1) continue;
    const key = line.slice(0, idx).toUpperCase();
    const val = line.slice(idx + 1).trim();
    if (!val) continue;

    if (key === 'FN' || key.startsWith('FN;')) {
      fullName = val;
    } else if (key === 'N' || key.startsWith('N;')) {
      const parts = val.split(';').filter(Boolean);
      fallbackName = parts.length >= 2 ? `${parts[1]} ${parts[0]}`.trim() : parts[0] ?? '';
    } else if (key === 'ORG' || key.startsWith('ORG;')) {
      company = val.split(';')[0].trim();
    } else if (key === 'TITLE' || key.startsWith('TITLE;')) {
      title = val;
    } else if ((key === 'TEL' || key.startsWith('TEL;')) && !phone) {
      phone = val;
    } else if ((key === 'EMAIL' || key.startsWith('EMAIL;')) && !email) {
      email = val;
    } else if ((key === 'URL' || key.startsWith('URL;')) && !url) {
      url = val;
    }
  }

  return {
    kind: 'vcard',
    fullName: (fullName || fallbackName || 'Scanned Contact').normalize('NFC').trim(),
    company: company ? company.normalize('NFC').trim() : undefined,
    title: title ? title.normalize('NFC').trim() : undefined,
    phone: phone || undefined,
    email: email || undefined,
    url: url || undefined,
    raw,
  };
}

function parseSocialUrl(rawUrl: string): ParsedQRPayload {
  const normalizedUrl = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
  let host = '';
  let pathSegments: string[] = [];

  try {
    const parsed = new URL(normalizedUrl);
    host = parsed.hostname.replace(/^www\./i, '').toLowerCase();
    pathSegments = parsed.pathname
      .split('/')
      .map((s) => decodeURIComponent(s).trim())
      .filter(Boolean);
  } catch {
    return {
      kind: 'plain_text',
      label: 'DECODED PAYLOAD',
      text: rawUrl,
      raw: rawUrl,
    };
  }

  if (host === 'linkedin.com' || host.endsWith('.linkedin.com')) {
    const inIdx = pathSegments.findIndex((s) => s.toLowerCase() === 'in');
    const handle = inIdx !== -1 && pathSegments[inIdx + 1] ? pathSegments[inIdx + 1] : pathSegments[0] ?? 'member';
    return {
      kind: 'social_url',
      platform: 'linkedin',
      platformLabel: 'LINKEDIN',
      handle: `@${handle}`,
      displayName: handleToDisplayName(handle),
      url: normalizedUrl,
      raw: rawUrl,
    };
  }

  if (host === 'github.com') {
    const handle = pathSegments[0] ?? 'developer';
    return {
      kind: 'social_url',
      platform: 'github',
      platformLabel: 'GITHUB',
      handle: `@${handle}`,
      displayName: handleToDisplayName(handle),
      url: normalizedUrl,
      raw: rawUrl,
    };
  }

  if (host === 'x.com' || host === 'twitter.com') {
    const handle = (pathSegments[0] ?? 'profile').replace(/^@/, '');
    return {
      kind: 'social_url',
      platform: 'x',
      platformLabel: 'X / TWITTER',
      handle: `@${handle}`,
      displayName: handleToDisplayName(handle),
      url: normalizedUrl,
      raw: rawUrl,
    };
  }

  if (host === 'instagram.com') {
    const handle = (pathSegments[0] ?? 'profile').replace(/^@/, '');
    return {
      kind: 'social_url',
      platform: 'instagram',
      platformLabel: 'INSTAGRAM',
      handle: `@${handle}`,
      displayName: handleToDisplayName(handle),
      url: normalizedUrl,
      raw: rawUrl,
    };
  }

  return {
    kind: 'social_url',
    platform: 'web',
    platformLabel: 'PORTFOLIO / WEB',
    handle: host,
    displayName: handleToDisplayName(host.split('.')[0] || host),
    url: normalizedUrl,
    raw: rawUrl,
  };
}

/**
 * Unified Universal QR & Code Parser.
 * Never throws on unrecognized or non-Nodework inputs.
 */
export function parseScannedPayload(rawInput: string): ParsedQRPayload {
  const raw = rawInput.trim();
  if (!raw) {
    return { kind: 'plain_text', label: 'EMPTY PAYLOAD', text: '', raw: '' };
  }

  // 1. vCard digital business card
  if (/BEGIN:VCARD/i.test(raw)) {
    return parseVCard(raw);
  }

  // 2. Nodework Peer QR: nodework://connect?uid=<uid>&event=<event_id>&sig=<token>
  if (/^nodework:\/\/connect/i.test(raw)) {
    const qIdx = raw.indexOf('?');
    const params = qIdx !== -1 ? parseQueryString(raw.slice(qIdx)) : {};
    return {
      kind: 'nodework_peer',
      uid: params.uid || params.user || 'peer_qr_node',
      eventId: params.event || undefined,
      sig: params.sig || undefined,
      displayName: params.name || undefined,
      raw,
    };
  }

  // 3. Nodework Event Orbit QR: nodework://event?code=... or nodework://event?id=...
  if (/^nodework:\/\/event/i.test(raw)) {
    const qIdx = raw.indexOf('?');
    const params = qIdx !== -1 ? parseQueryString(raw.slice(qIdx)) : {};
    return {
      kind: 'nodework_event',
      eventId: params.id || params.event || undefined,
      eventCode: params.code ? params.code.toUpperCase() : undefined,
      raw,
    };
  }

  // 4. External Social / Portfolio URLs
  if (/^(https?:\/\/|www\.)/i.test(raw) || /^[a-z0-9-]+\.(com|io|dev|app|org|net|co|ai|tr)(\/|$)/i.test(raw)) {
    return parseSocialUrl(raw);
  }

  // 5. Standalone Event Access Code (e.g. SUMMIT26, ITUAI26, FINTECH26)
  if (/^[A-Za-z][A-Za-z0-9_-]{3,14}$/.test(raw) && !raw.includes(' ')) {
    return {
      kind: 'nodework_event',
      eventCode: raw.toUpperCase(),
      raw,
    };
  }

  // 6. Wi-Fi QR or Plain Informational Text
  if (/^WIFI:/i.test(raw)) {
    const ssid = raw.match(/S:([^;]*)/i)?.[1] ?? 'Unknown Network';
    const pass = raw.match(/P:([^;]*)/i)?.[1];
    return {
      kind: 'plain_text',
      label: 'WI-FI NETWORK',
      text: pass ? `SSID: ${ssid}\nPassword: ${pass}` : `SSID: ${ssid}`,
      raw,
    };
  }

  return {
    kind: 'plain_text',
    label: 'INFORMATIONAL QR',
    text: raw,
    raw,
  };
}

/**
 * Builds the scannable Node Pass QR URI for the current user.
 */
export function buildNodePassQrPayload(uid: string, activeEventId?: string | null): string {
  let hash = 5381;
  const seed = `${uid}:${activeEventId ?? 'standby'}`;
  for (let i = 0; i < seed.length; i++) {
    hash = ((hash << 5) + hash + seed.charCodeAt(i)) >>> 0;
  }
  const sig = hash.toString(36).slice(0, 8);
  const eventPart = activeEventId ? `&event=${encodeURIComponent(activeEventId)}` : '';
  return `nodework://connect?uid=${encodeURIComponent(uid)}${eventPart}&sig=${sig}`;
}

/**
 * Builds the concise meeting provenance badge string shown in profile sheets & Direct Chat.
 * Example: "CONNECTED AT SUMMIT ARENA • VIA LINKEDIN QR"
 */
export function formatProvenanceBadge(connection: Connection): string {
  const venue =
    connection.metAtEventTitle ||
    connection.meetingContext ||
    connection.meetingLocation?.formattedAddress ||
    'VERIFIED ORBIT';

  const viaMap: Record<NonNullable<Connection['connectedVia']>, string> = {
    qr_scan: 'QR SCAN',
    event_orbit: 'EVENT ORBIT',
    resonance_match: 'RESONANCE MATCH',
    share_id: 'SHARE ID',
    external_qr: 'EXTERNAL QR',
  };

  const viaLabel =
    connection.connectedSourceLabel ||
    (connection.connectedVia ? viaMap[connection.connectedVia] : connection.handshakeMethod.toUpperCase());

  return `CONNECTED AT ${venue.toUpperCase()} • VIA ${viaLabel.toUpperCase()}`;
}
