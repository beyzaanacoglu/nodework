import { create } from 'zustand';
import {
  DEMO_CHECKINS,
  DEMO_EVENT_FEED_POSTS,
  DEMO_LEADERBOARD,
  DEMO_NEARBY_EVENTS,
  DEMO_VERIFIED_CARDS,
} from '../data/demoData';
import {
  DiscoveredEvent,
  discoverNearbyEventsWithMeta,
  fetchUserPastEvents,
  getActiveEventId,
  subscribeToEventRoom,
  subscribeToScannedContacts,
} from '../services/eventArenaService';
import {
  getSelectedLumaCity,
  importLumaCalendarOrEvent,
  LumaImportResult,
  setSelectedLumaCity,
} from '../services/lumaCalendarService';
import {
  EventCheckIn,
  EventFeedPost,
  EventLeaderboardEntry,
  EventVerifiedCard,
  NodeworkEvent,
  PastEventSummary,
  ScannedContact,
  UserProfile,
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
  checkedInEventIds: string[];
  scannedContacts: ScannedContact[];
  loadingNearby: boolean;
  selectedLumaCity: string;
  nearbyCityLabel: string;
  lumaLiveSynced: boolean;
  hasGpsFix: boolean;

  hydrateActiveEvent: (uid: string) => Promise<void>;
  subscribeActiveEvent: (eventId: string) => () => void;
  subscribeUserScannedContacts: (uid: string) => () => void;
  refreshNearbyEvents: (
    maxDistanceKm?: number,
    options?: { citySlug?: string; isDemoMode?: boolean }
  ) => Promise<DiscoveredEvent[]>;
  syncLumaCalendar: (
    rawInput: string,
    options?: { isDemoMode?: boolean }
  ) => Promise<LumaImportResult>;
  selectLumaCity: (
    citySlug: string,
    options?: { isDemoMode?: boolean }
  ) => Promise<DiscoveredEvent[]>;
  optimisticCheckIn: (
    event: NodeworkEvent,
    user?: UserProfile | null
  ) => { alreadyCheckedIn: boolean; event: NodeworkEvent };
  refreshPastEvents: (uid: string) => Promise<PastEventSummary[]>;
  setActiveEventId: (eventId: string | null) => void;
  enterDemoEvent: (event: NodeworkEvent, fallbackRoom?: CachedEventRoom) => void;
  addDemoFeedPost: (eventId: string, post: EventFeedPost) => void;
  toggleDemoFeedResonate: (eventId: string, postId: string) => void;
  reset: () => void;
}

export const useEventArenaStore = create<EventArenaState>((set, get) => ({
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
  checkedInEventIds: [],
  scannedContacts: [],
  loadingNearby: false,
  selectedLumaCity: 'istanbul',
  nearbyCityLabel: 'Istanbul',
  lumaLiveSynced: false,
  hasGpsFix: false,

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

  refreshNearbyEvents: async (maxDistanceKm = 80, options) => {
    set({ loadingNearby: true });
    try {
      const savedCity = options?.citySlug ?? (await getSelectedLumaCity());
      const currentNearby = get().nearbyEvents;
      const includeLocalEvents = options?.isDemoMode
        ? [
            ...currentNearby
              .map((item) => item.event)
              .filter((e) => e.id.startsWith('demo_event_')),
            ...DEMO_NEARBY_EVENTS.map((item) => item.event),
          ]
        : undefined;

      const res = await discoverNearbyEventsWithMeta(maxDistanceKm, {
        citySlug: savedCity,
        includeLocalEvents,
        skipSupabase: options?.isDemoMode,
      });

      set({
        nearbyEvents: res.events,
        selectedLumaCity: savedCity,
        nearbyCityLabel: res.cityLabel,
        lumaLiveSynced: res.lumaLive,
        hasGpsFix: res.hasGpsFix,
        loadingNearby: false,
      });
      return res.events;
    } catch {
      set({ loadingNearby: false });
      return get().nearbyEvents;
    }
  },

  selectLumaCity: async (citySlug: string, options) => {
    await setSelectedLumaCity(citySlug);
    set({ selectedLumaCity: citySlug });
    return get().refreshNearbyEvents(80, {
      citySlug,
      isDemoMode: options?.isDemoMode,
    });
  },

  syncLumaCalendar: async (rawInput: string, options) => {
    const result = await importLumaCalendarOrEvent(rawInput);
    await get().refreshNearbyEvents(80, {
      citySlug: get().selectedLumaCity,
      isDemoMode: options?.isDemoMode,
    });
    return result;
  },

  optimisticCheckIn: (event: NodeworkEvent, user?: UserProfile | null) => {
    const state = get();
    const codeKey = event.code.toUpperCase();
    const alreadyCheckedIn =
      state.checkedInEventIds.includes(event.id) ||
      state.checkedInEventIds.includes(codeKey);

    const updatedEvent: NodeworkEvent = alreadyCheckedIn
      ? event
      : {
          ...event,
          attendeeCount: event.attendeeCount + 1,
          roleBreakdown: {
            ...event.roleBreakdown,
            peer: event.roleBreakdown.peer + 1,
          },
        };

    const nextCheckedInIds = alreadyCheckedIn
      ? state.checkedInEventIds
      : Array.from(new Set([...state.checkedInEventIds, event.id, codeKey]));

    const nextNearby = state.nearbyEvents.map((item) =>
      item.event.id === event.id || item.event.code.toUpperCase() === codeKey
        ? { ...item, event: updatedEvent }
        : item
    );

    const cachedRoom = state.roomCacheByEventId[event.id];
    const now = Date.now();
    const baseCheckIns = cachedRoom?.checkIns ?? [];
    const hasMeInCheckIns = user ? baseCheckIns.some((c) => c.uid === user.uid) : true;
    const nextCheckIns: EventCheckIn[] =
      user && !hasMeInCheckIns
        ? [
            {
              uid: user.uid,
              displayName: user.displayName,
              photoUrl: user.photoUrl,
              title: user.title,
              company: user.company,
              seniority: 'peer',
              checkedInAt: now,
              gpsVerified: true,
              peerConfirmationsCount: 0,
              networkedCount: 0,
              isCrowdVerified: false,
            },
            ...baseCheckIns,
          ]
        : baseCheckIns;

    const baseLeaderboard = cachedRoom?.leaderboard ?? [];
    const hasMeInLeaderboard = user ? baseLeaderboard.some((l) => l.uid === user.uid) : true;
    const nextLeaderboard: EventLeaderboardEntry[] =
      user && !hasMeInLeaderboard
        ? [
            ...baseLeaderboard,
            {
              uid: user.uid,
              displayName: user.displayName,
              photoUrl: user.photoUrl,
              score: 0,
              tier: 'red_dwarf',
              connectionsCount: 0,
              cLevelCount: 0,
              updatedAt: now,
            },
          ]
        : baseLeaderboard;

    set({
      activeEventId: updatedEvent.id,
      activeEvent: updatedEvent,
      checkedInEventIds: nextCheckedInIds,
      nearbyEvents: nextNearby,
      checkIns: nextCheckIns,
      leaderboard: nextLeaderboard,
      verifiedCards: cachedRoom?.verifiedCards ?? [],
    });

    return { alreadyCheckedIn, event: updatedEvent };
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
      checkedInEventIds: [],
      scannedContacts: [],
      loadingNearby: false,
      selectedLumaCity: 'istanbul',
      nearbyCityLabel: 'Istanbul',
      lumaLiveSynced: false,
      hasGpsFix: false,
    }),
}));
