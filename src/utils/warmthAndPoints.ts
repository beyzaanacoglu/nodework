import { ConnectedVia } from '../types/models';
import { getStellarProgression } from '../constants/stellarTiers';

export const NETWORK_POINTS_REWARDS = {
  nodework_peer_qr: 25,
  external_qr: 15,
  event_checkin: 20,
  exchange_id: 20,
  dossier_interaction: 10,
  vault_note: 10,
  feed_resonate: 5,
} as const;

export const ORGANIC_WARMTH_DELTAS = {
  exchange_id: 8,
  dossier_interaction: 6,
  vault_note: 5,
  direct_chat: 5,
  feed_resonate: 5,
} as const;

function tokenizeKeywords(text?: string): Set<string> {
  if (!text) return new Set();
  const stopWords = new Set(['and', 'the', 'for', 'with', 'at', 'in', 'of', 'to', 'a', 'an', 'profile']);
  return new Set(
    text
      .normalize('NFC')
      .toLowerCase()
      .split(/[^a-z0-9çğıöşü]+/i)
      .filter((w) => w.length >= 3 && !stopWords.has(w))
  );
}

function deterministicHashVariance(seed: string): number {
  let hash = 5381;
  for (let i = 0; i < seed.length; i++) {
    hash = ((hash << 5) + hash + seed.charCodeAt(i)) >>> 0;
  }
  // Returns a realistic deterministic offset in [3, 11]
  return 3 + (hash % 9);
}

/**
 * Computes a realistic, context-aware initial Warmth % for newly added connections
 * (replaces the old hardcoded 72% / 88% defaults):
 * - External Social / vCard QR: Base 28%
 * - Nodework Peer QR: Base 42%
 * - Event Orbit Discovery: Base 32%
 * - +10% if both users share the same active event orbit
 * - +4% per overlapping interest/role keyword (max +12%) OR deterministic variance (+3%..+11%)
 */
export function computeInitialWarmth(params: {
  source: ConnectedVia;
  peerKey: string;
  sameActiveEvent: boolean;
  myRoleContext?: string;
  peerRoleContext?: string;
}): number {
  const baseBySource: Record<ConnectedVia, number> = {
    external_qr: 28,
    qr_scan: 42,
    event_orbit: 32,
    share_id: 36,
    resonance_match: 40,
  };

  const base = baseBySource[params.source] ?? 28;
  const eventBonus = params.sameActiveEvent ? 10 : 0;

  const myTokens = tokenizeKeywords(params.myRoleContext);
  const peerTokens = tokenizeKeywords(params.peerRoleContext);
  let overlapCount = 0;
  for (const token of peerTokens) {
    if (myTokens.has(token)) overlapCount += 1;
  }

  const contextModifier =
    overlapCount > 0
      ? Math.min(12, overlapCount * 4)
      : deterministicHashVariance(params.peerKey || 'nodework');

  return Math.min(70, Math.max(28, base + eventBonus + contextModifier));
}

/**
 * Formats a concise telemetry toast message when Network Pts increase:
 * e.g. "+15 NETWORK PTS • WHITE STAR PROGRESS 87%" or "+25 NETWORK PTS • EVOLVED TO WHITE STAR!"
 */
export function formatNetworkPointsToast(
  addedPts: number,
  previousPts: number,
  newPts: number
): string {
  const prevProg = getStellarProgression(previousPts);
  const nextProg = getStellarProgression(newPts);

  if (nextProg.current.tierNumber > prevProg.current.tierNumber) {
    return `+${addedPts} NETWORK PTS • EVOLVED TO ${nextProg.current.name.toUpperCase()}!`;
  }

  if (nextProg.next) {
    const pct = Math.min(100, Math.round(nextProg.progress * 100));
    return `+${addedPts} NETWORK PTS • ${nextProg.next.name.toUpperCase()} PROGRESS ${pct}%`;
  }

  return `+${addedPts} NETWORK PTS • ${newPts} PTS TOTAL`;
}
