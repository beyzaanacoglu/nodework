import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform, Share } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useAuthStore } from '../store/useAuthStore';
import { useEventArenaStore } from '../store/useEventArenaStore';
import { useNetworkStore } from '../store/useNetworkStore';
import { isSupabaseConfigured } from '../services/supabase';
import { addSharedTimelineEvent } from '../services/connectionService';
import { FocusNode, TimelineEvent } from '../types/models';
import { buildNodePassQrPayload } from './qrParser';
import { NETWORK_POINTS_REWARDS, ORGANIC_WARMTH_DELTAS } from './warmthAndPoints';

const EXCHANGE_GUARD_KEY = '@nodework_id_exchange_guards_v1';
const GENERAL_SHARE_COOLDOWN_MS = 10 * 60 * 1000; // 10 minutes session cooldown

interface ExchangeGuardState {
  exchangedPeers: Record<string, true>;
  lastGeneralShareAt: number;
}

let memoryGuard: ExchangeGuardState | null = null;

async function getGuardState(): Promise<ExchangeGuardState> {
  if (memoryGuard) return memoryGuard;
  try {
    const raw = await AsyncStorage.getItem(EXCHANGE_GUARD_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<ExchangeGuardState>;
      memoryGuard = {
        exchangedPeers: parsed.exchangedPeers ?? {},
        lastGeneralShareAt: Number(parsed.lastGeneralShareAt ?? 0),
      };
      return memoryGuard;
    }
  } catch {
    // Ignore storage read errors
  }
  memoryGuard = { exchangedPeers: {}, lastGeneralShareAt: 0 };
  return memoryGuard;
}

async function saveGuardState(state: ExchangeGuardState): Promise<void> {
  memoryGuard = state;
  try {
    await AsyncStorage.setItem(EXCHANGE_GUARD_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage write errors
  }
}

export async function clearExchangeIdGuards(): Promise<void> {
  memoryGuard = { exchangedPeers: {}, lastGeneralShareAt: 0 };
  try {
    await AsyncStorage.removeItem(EXCHANGE_GUARD_KEY);
  } catch {
    // Ignore storage errors
  }
}

async function shareOrCopyPayload(text: string): Promise<void> {
  if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return;
    } catch {
      return;
    }
  }
  try {
    await Share.share({
      title: 'Nodework Verified ID',
      message: text,
    });
  } catch {
    // User dismissed share sheet
  }
}

export interface ExchangeIdResult {
  rewarded: boolean;
  pointsAwarded: number;
  warmthAdded: number;
  toastMessage: string;
  qrPayload: string;
}

/**
 * Unified Exchange ID / Share ID helper used across:
 * - Constellation node profile bottom sheet (`index.tsx`)
 * - Relationship Dossier (`contact/[id].tsx`)
 * - Direct Chat header (`chat/[id].tsx`)
 * - Connect Hub MY NODE PASS (`connect.tsx`)
 */
export async function triggerExchangeId(options?: {
  peerNode?: FocusNode | null;
  skipNativeShare?: boolean;
}): Promise<ExchangeIdResult> {
  const auth = useAuthStore.getState();
  const arena = useEventArenaStore.getState();
  const network = useNetworkStore.getState();

  const profile = auth.profile;
  const activeEvent = arena.activeEvent;
  const myUid = profile?.uid ?? 'demo_user_01';
  const qrPayload = buildNodePassQrPayload(myUid, activeEvent?.id);

  const shareMessage = [
    `${profile?.displayName ?? 'Nodework Operator'} — Verified Nodework ID`,
    [profile?.title, profile?.company].filter(Boolean).join(' · '),
    activeEvent ? `Active Orbit: ${activeEvent.name} (${activeEvent.code})` : 'Standby Orbit',
    profile?.email ? `Email: ${profile.email}` : '',
    profile?.phone ? `Phone: ${profile.phone}` : '',
    profile?.linkedinUrl ? `LinkedIn: ${profile.linkedinUrl}` : '',
    `Connect: ${qrPayload}`,
  ]
    .filter(Boolean)
    .join('\n');

  if (!options?.skipNativeShare) {
    await shareOrCopyPayload(shareMessage);
  }

  const guard = await getGuardState();
  const now = Date.now();
  const peerNode = options?.peerNode ?? null;

  // Case 1: Exchange ID with a specific peer node
  if (peerNode) {
    const peerKey = peerNode.connectionId;
    const alreadyExchanged = Boolean(guard.exchangedPeers[peerKey]);

    if (!alreadyExchanged) {
      await saveGuardState({
        ...guard,
        exchangedPeers: { ...guard.exchangedPeers, [peerKey]: true },
      });

      auth.awardNetworkPoints(NETWORK_POINTS_REWARDS.exchange_id);

      const timelineId = `ev_id_exchange_${now}`;
      const exchangeEvent: TimelineEvent = {
        id: timelineId,
        type: 'milestone',
        title: 'Verified Node ID Exchanged',
        description: `Verified contact payload exchanged with ${peerNode.peer.displayName}.`,
        date: now,
        locationName:
          activeEvent?.name ??
          peerNode.connection.metAtEventTitle ??
          peerNode.connection.meetingLocation?.formattedAddress,
        createdBy: myUid,
        isShared: true,
        createdAt: now,
      };

      const latestNode =
        network.allNodes.find((n) => n.connectionId === peerNode.connectionId) ?? peerNode;
      const nextWarmth = Math.min(100, latestNode.warmthScore + ORGANIC_WARMTH_DELTAS.exchange_id);

      network.upsertNode({
        ...latestNode,
        warmthScore: nextWarmth,
        daysSinceLastInteraction: 0,
        connection: {
          ...latestNode.connection,
          lastInteractionAt: now,
          connectedVia: latestNode.connection.connectedVia ?? 'share_id',
          timeline: {
            ...(latestNode.connection.timeline ?? {}),
            [timelineId]: exchangeEvent,
          },
        },
      });

      if (
        !auth.isDemoMode &&
        isSupabaseConfigured() &&
        !peerNode.connectionId.startsWith('ext_conn_')
      ) {
        addSharedTimelineEvent(peerNode.connectionId, {
          type: exchangeEvent.type,
          title: exchangeEvent.title,
          description: exchangeEvent.description,
          date: exchangeEvent.date,
          locationName: exchangeEvent.locationName,
          createdBy: myUid,
        }).catch(() => {});
      }

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      return {
        rewarded: true,
        pointsAwarded: NETWORK_POINTS_REWARDS.exchange_id,
        warmthAdded: ORGANIC_WARMTH_DELTAS.exchange_id,
        toastMessage: `+${NETWORK_POINTS_REWARDS.exchange_id} NETWORK PTS • ID EXCHANGED (+${ORGANIC_WARMTH_DELTAS.exchange_id}% WARMTH)`,
        qrPayload,
      };
    }

    Haptics.selectionAsync().catch(() => {});
    return {
      rewarded: false,
      pointsAwarded: 0,
      warmthAdded: 0,
      toastMessage: `Verified Node ID shared with ${peerNode.peer.displayName}`,
      qrPayload,
    };
  }

  // Case 2: General SHARE ID (MY NODE PASS)
  const withinCooldown = now - guard.lastGeneralShareAt < GENERAL_SHARE_COOLDOWN_MS;
  if (!withinCooldown) {
    await saveGuardState({
      ...guard,
      lastGeneralShareAt: now,
    });

    auth.awardNetworkPoints(NETWORK_POINTS_REWARDS.exchange_id);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    return {
      rewarded: true,
      pointsAwarded: NETWORK_POINTS_REWARDS.exchange_id,
      warmthAdded: 0,
      toastMessage: `+${NETWORK_POINTS_REWARDS.exchange_id} NETWORK PTS • VERIFIED NODE ID SHARED`,
      qrPayload,
    };
  }

  Haptics.selectionAsync().catch(() => {});
  return {
    rewarded: false,
    pointsAwarded: 0,
    warmthAdded: 0,
    toastMessage: 'Verified Node ID payload copied & shared.',
    qrPayload,
  };
}
