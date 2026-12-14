import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  EventCheckIn,
  EventFeedPost,
  EventLeaderboardEntry,
  EventVerifiedCard,
  FocusNode,
  FollowUpReminder,
  NodeworkEvent,
  PastEventSummary,
  ScannedContact,
  UserProfile,
} from '../types/models';
import { DiscoveredEvent } from '../services/eventArenaService';
import type { CachedEventRoom } from '../store/useEventArenaStore';
import type { SmartNudge } from '../store/useNetworkStore';

const DEMO_SNAPSHOT_KEY = '@nodework_demo_state_v1';
const DEMO_CHAT_PREFIX = '@nodework_demo_chat_v1:';

export interface PersistedDemoSnapshot {
  version: 1;
  savedAt: number;
  profile: UserProfile;
  networkPts?: number;
  eventArena: {
    activeEventId: string | null;
    activeEvent: NodeworkEvent | null;
    leaderboard: EventLeaderboardEntry[];
    checkIns: EventCheckIn[];
    verifiedCards: EventVerifiedCard[];
    roomCacheByEventId: Record<string, CachedEventRoom>;
    demoFeedPostsByEventId: Record<string, EventFeedPost[]>;
    pastEvents: PastEventSummary[];
    nearbyEvents: DiscoveredEvent[];
    scannedContacts: ScannedContact[];
  };
  network: {
    allNodes: FocusNode[];
    focusNodes: FocusNode[];
    reminders: FollowUpReminder[];
    smartNudges: SmartNudge[];
  };
}

export async function loadDemoSnapshot(): Promise<PersistedDemoSnapshot | null> {
  try {
    const raw = await AsyncStorage.getItem(DEMO_SNAPSHOT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PersistedDemoSnapshot>;
    if (!parsed || parsed.version !== 1 || !parsed.profile || !parsed.eventArena || !parsed.network) {
      return null;
    }
    return parsed as PersistedDemoSnapshot;
  } catch {
    return null;
  }
}

export async function saveDemoSnapshot(snapshot: PersistedDemoSnapshot): Promise<void> {
  try {
    await AsyncStorage.setItem(DEMO_SNAPSHOT_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore storage quota or serialization errors gracefully
  }
}

export async function clearDemoPersistence(): Promise<void> {
  try {
    const allKeys = await AsyncStorage.getAllKeys();
    const demoKeys = allKeys.filter(
      (k) => k === DEMO_SNAPSHOT_KEY || k.startsWith(DEMO_CHAT_PREFIX)
    );
    if (demoKeys.length > 0) {
      await AsyncStorage.multiRemove(demoKeys);
    }
  } catch {
    // Ignore storage errors
  }
}

export async function loadDemoChatMessages<T>(connectionId: string): Promise<T[] | null> {
  if (!connectionId) return null;
  try {
    const raw = await AsyncStorage.getItem(`${DEMO_CHAT_PREFIX}${connectionId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : null;
  } catch {
    return null;
  }
}

export async function saveDemoChatMessages<T>(connectionId: string, messages: T[]): Promise<void> {
  if (!connectionId) return;
  try {
    await AsyncStorage.setItem(`${DEMO_CHAT_PREFIX}${connectionId}`, JSON.stringify(messages));
  } catch {
    // Ignore storage errors
  }
}
