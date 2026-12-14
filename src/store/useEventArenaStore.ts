import { create } from 'zustand';
import {
  DEMO_CHECKINS,
  DEMO_EVENT_FEED_POSTS,
  DEMO_LEADERBOARD,
  DEMO_VERIFIED_CARDS,
} from '../data/demoData';
import {
  DiscoveredEvent,
  discoverNearbyEvents,
  fetchUserPastEvents,
  getActiveEventId,
  subscribeToEventRoom,
  subscribeToScannedContacts,
} from '../services/eventArenaService';
import {
  EventCheckIn,
  EventFeedPost,
  EventLeaderboardEntry,
  EventVerifiedCard,
  NodeworkEvent,
  PastEventSummary,
  ScannedContact,
} from '../types/models';

export interface CachedEventRoom {
  leaderboard: EventLeaderboardEntry[];
  checkIns: EventCheckIn[];
  verifiedCards: EventVerifiedCard[];
}

interface EventArenaState {
  activeEventId: string | null;
  activeEvent: NodeworkEvent | null;
  leaderboard: EventLeaderboardEntry[];
  checkIns: EventCheckIn[];
  verifiedCards: EventVerifiedCard[];
  roomCacheByEventId: Record<string, CachedEventRoom>;
  demoFeedPostsByEventId: Record<string, EventFeedPost[]>;
  pastEvents: PastEventSummary[];
  loadingPastEvents: boolean;
  nearbyEvents: DiscoveredEvent[];
  scannedContacts: ScannedContact[];
  loadingNearby: boolean;

  hydrateActiveEvent: (uid: string) => Promise<void>;
  subscribeActiveEvent: (eventId: string) => () => void;
  subscribeUserScannedContacts: (uid: string) => () => void;
  refreshNearbyEvents: (maxDistanceKm?: number) => Promise<DiscoveredEvent[]>;
  refreshPastEvents: (uid: string) => Promise<PastEventSummary[]>;
  setActiveEventId: (eventId: string | null) => void;
  enterDemoEvent: (event: NodeworkEvent, fallbackRoom?: CachedEventRoom) => void;
  addDemoFeedPost: (eventId: string, post: EventFeedPost) => void;
  toggleDemoFeedResonate: (eventId: string, postId: string) => void;
  reset: () => void;
}

export const useEventArenaStore = create<EventArenaState>((set) => ({
  activeEventId: null,
  activeEvent: null,
  leaderboard: [],
  checkIns: [],
  verifiedCards: [],
  roomCacheByEventId: {},
  demoFeedPostsByEventId: DEMO_EVENT_FEED_POSTS,
  pastEvents: [],
  loadingPastEvents: false,
  nearbyEvents: [],
  scannedContacts: [],
  loadingNearby: false,

  hydrateActiveEvent: async (uid: string) => {
    const id = await getActiveEventId(uid);
    set({ activeEventId: id });
  },

  subscribeActiveEvent: (eventId: string) => {
    return subscribeToEventRoom(eventId, (room) => {
      set((state) => ({
        activeEvent: room.event,
        leaderboard: room.leaderboard,
        checkIns: room.checkIns,
        verifiedCards: room.verifiedCards,
        roomCacheByEventId: {
          ...state.roomCacheByEventId,
          [eventId]: {
            leaderboard: room.leaderboard,
            checkIns: room.checkIns,
            verifiedCards: room.verifiedCards,
          },
        },
      }));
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

  refreshPastEvents: async (uid: string) => {
    set({ loadingPastEvents: true });
    try {
      const list = await fetchUserPastEvents(uid);
      set({ pastEvents: list, loadingPastEvents: false });
      return list;
    } catch {
      set({ loadingPastEvents: false });
      return [];
    }
  },

  setActiveEventId: (activeEventId) =>
    set((state) => {
      if (activeEventId) {
        return { activeEventId };
      }

      const nextCache = state.activeEventId
        ? {
            ...state.roomCacheByEventId,
            [state.activeEventId]: {
              leaderboard: state.leaderboard,
              checkIns: state.checkIns,
              verifiedCards: state.verifiedCards,
            },
          }
        : state.roomCacheByEventId;

      return {
        activeEventId: null,
        activeEvent: null,
        leaderboard: [],
        checkIns: [],
        verifiedCards: [],
        roomCacheByEventId: nextCache,
      };
    }),

  enterDemoEvent: (event, fallbackRoom) =>
    set((state) => {
      const nextCache = state.activeEventId
        ? {
            ...state.roomCacheByEventId,
            [state.activeEventId]: {
              leaderboard: state.leaderboard,
              checkIns: state.checkIns,
              verifiedCards: state.verifiedCards,
            },
          }
        : state.roomCacheByEventId;

      const restored = nextCache[event.id] ?? fallbackRoom ?? {
        leaderboard: DEMO_LEADERBOARD,
        checkIns: DEMO_CHECKINS,
        verifiedCards: DEMO_VERIFIED_CARDS,
      };

      return {
        activeEventId: event.id,
        activeEvent: event,
        leaderboard: restored.leaderboard,
        checkIns: restored.checkIns,
        verifiedCards: restored.verifiedCards,
        roomCacheByEventId: nextCache,
      };
    }),

  addDemoFeedPost: (eventId, post) =>
    set((state) => ({
      demoFeedPostsByEventId: {
        ...state.demoFeedPostsByEventId,
        [eventId]: [post, ...(state.demoFeedPostsByEventId[eventId] ?? [])],
      },
    })),

  toggleDemoFeedResonate: (eventId, postId) =>
    set((state) => ({
      demoFeedPostsByEventId: {
        ...state.demoFeedPostsByEventId,
        [eventId]: (state.demoFeedPostsByEventId[eventId] ?? []).map((p) =>
          p.id === postId
            ? {
                ...p,
                resonatedByMe: !p.resonatedByMe,
                resonatesCount: p.resonatedByMe
                  ? Math.max(0, p.resonatesCount - 1)
                  : p.resonatesCount + 1,
              }
            : p
        ),
      },
    })),

  reset: () =>
    set({
      activeEventId: null,
      activeEvent: null,
      leaderboard: [],
      checkIns: [],
      verifiedCards: [],
      roomCacheByEventId: {},
      demoFeedPostsByEventId: DEMO_EVENT_FEED_POSTS,
      pastEvents: [],
      loadingPastEvents: false,
      nearbyEvents: [],
      scannedContacts: [],
      loadingNearby: false,
    }),
}));
