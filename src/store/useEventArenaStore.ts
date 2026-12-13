import { create } from 'zustand';
import {
  DiscoveredEvent,
  discoverNearbyEvents,
  getActiveEventId,
  subscribeToEventRoom,
  subscribeToScannedContacts,
} from '../services/eventArenaService';
import {
  EventCheckIn,
  EventLeaderboardEntry,
  EventVerifiedCard,
  NodeworkEvent,
  ScannedContact,
} from '../types/models';

interface EventArenaState {
  activeEventId: string | null;
  activeEvent: NodeworkEvent | null;
  leaderboard: EventLeaderboardEntry[];
  checkIns: EventCheckIn[];
  verifiedCards: EventVerifiedCard[];
  nearbyEvents: DiscoveredEvent[];
  scannedContacts: ScannedContact[];
  loadingNearby: boolean;

  hydrateActiveEvent: (uid: string) => Promise<void>;
  subscribeActiveEvent: (eventId: string) => () => void;
  subscribeUserScannedContacts: (uid: string) => () => void;
  refreshNearbyEvents: (maxDistanceKm?: number) => Promise<DiscoveredEvent[]>;
  setActiveEventId: (eventId: string | null) => void;
  reset: () => void;
}

export const useEventArenaStore = create<EventArenaState>((set) => ({
  activeEventId: null,
  activeEvent: null,
  leaderboard: [],
  checkIns: [],
  verifiedCards: [],
  nearbyEvents: [],
  scannedContacts: [],
  loadingNearby: false,

  hydrateActiveEvent: async (uid: string) => {
    const id = await getActiveEventId(uid);
    set({ activeEventId: id });
  },

  subscribeActiveEvent: (eventId: string) => {
    return subscribeToEventRoom(eventId, (room) => {
      set({
        activeEvent: room.event,
        leaderboard: room.leaderboard,
        checkIns: room.checkIns,
        verifiedCards: room.verifiedCards,
      });
    });
  },

  subscribeUserScannedContacts: (uid: string) => {
    return subscribeToScannedContacts(uid, (scannedContacts) => {
      set({ scannedContacts });
    });
  },

  refreshNearbyEvents: async (maxDistanceKm = 50) => {
    set({ loadingNearby: true });
    try {
      const list = await discoverNearbyEvents(maxDistanceKm);
      set({ nearbyEvents: list, loadingNearby: false });
      return list;
    } catch {
      set({ loadingNearby: false });
      return [];
    }
  },

  setActiveEventId: (activeEventId) =>
    set(
      activeEventId
        ? { activeEventId }
        : {
            activeEventId: null,
            activeEvent: null,
            leaderboard: [],
            checkIns: [],
            verifiedCards: [],
          }
    ),

  reset: () =>
    set({
      activeEventId: null,
      activeEvent: null,
      leaderboard: [],
      checkIns: [],
      verifiedCards: [],
      nearbyEvents: [],
      scannedContacts: [],
      loadingNearby: false,
    }),
}));
