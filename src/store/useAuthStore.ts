import { User } from '@supabase/supabase-js';
import { create } from 'zustand';
import {
  getUserProfile,
  signIn as authSignIn,
  signOut as authSignOut,
  signUp as authSignUp,
  SignUpPayload,
  subscribeToAuthState,
  updateUserProfile,
  uploadUserAvatar,
} from '../services/authService';
import { UserProfile } from '../types/models';
import {
  DEMO_CHECKINS,
  DEMO_EVENT,
  DEMO_EVENT_FEED_POSTS,
  DEMO_FOCUS_NODES,
  DEMO_LEADERBOARD,
  DEMO_NEARBY_EVENTS,
  DEMO_PAST_EVENTS,
  DEMO_REMINDERS,
  DEMO_SCANNED_CONTACTS,
  DEMO_USER,
  DEMO_VERIFIED_CARDS,
} from '../data/demoData';
import { useNetworkStore } from './useNetworkStore';
import { useEventArenaStore } from './useEventArenaStore';
import { useThemeStore } from './useThemeStore';
import {
  clearDemoPersistence,
  loadDemoSnapshot,
  saveDemoSnapshot,
} from '../utils/demoPersistence';
import { clearExchangeIdGuards } from '../utils/exchangeId';
import { getStellarProgression } from '../constants/stellarTiers';
import { formatNetworkPointsToast } from '../utils/warmthAndPoints';
import { isSupabaseConfigured, supabase } from '../services/supabase';

const DEFAULT_DEMO_NETWORK_PTS = 265;

let demoSyncUnsubscribers: Array<() => void> = [];
let demoSaveTimer: ReturnType<typeof setTimeout> | null = null;

function stopDemoPersistenceSync() {
  if (demoSaveTimer) {
    clearTimeout(demoSaveTimer);
    demoSaveTimer = null;
  }
  for (const unsub of demoSyncUnsubscribers) {
    unsub();
  }
  demoSyncUnsubscribers = [];
}

function scheduleDemoSnapshotSave() {
  if (demoSaveTimer) clearTimeout(demoSaveTimer);
  demoSaveTimer = setTimeout(() => {
    demoSaveTimer = null;
    const authState = useAuthStore.getState();
    if (!authState.isDemoMode || !authState.profile) return;

    const arena = useEventArenaStore.getState();
    const network = useNetworkStore.getState();

    saveDemoSnapshot({
      version: 1,
      savedAt: Date.now(),
      profile: authState.profile,
      networkPts: authState.networkPts,
      eventArena: {
        activeEventId: arena.activeEventId,
        activeEvent: arena.activeEvent,
        leaderboard: arena.leaderboard,
        checkIns: arena.checkIns,
        verifiedCards: arena.verifiedCards,
        roomCacheByEventId: arena.roomCacheByEventId,
        demoFeedPostsByEventId: arena.demoFeedPostsByEventId,
        pastEvents: arena.pastEvents,
        nearbyEvents: arena.nearbyEvents,
        scannedContacts: arena.scannedContacts,
      },
      network: {
        allNodes: network.allNodes,
        focusNodes: network.focusNodes,
        reminders: network.reminders,
        smartNudges: network.smartNudges,
      },
    }).catch(() => {});
  }, 30);
}

function startDemoPersistenceSync() {
  stopDemoPersistenceSync();
  demoSyncUnsubscribers = [
    useAuthStore.subscribe(() => {
      if (useAuthStore.getState().isDemoMode) scheduleDemoSnapshotSave();
    }),
    useEventArenaStore.subscribe(() => {
      if (useAuthStore.getState().isDemoMode) scheduleDemoSnapshotSave();
    }),
    useNetworkStore.subscribe(() => {
      if (useAuthStore.getState().isDemoMode) scheduleDemoSnapshotSave();
    }),
  ];
}

interface AuthState {
  firebaseUser: User | null;
  profile: UserProfile | null;
  networkPts: number;
  isDemoMode: boolean;
  initialized: boolean;
  loading: boolean;
  error: string | null;

  initAuthListener: () => () => void;
  enterDemoMode: () => Promise<void>;
  resetDemoData: () => Promise<void>;
  awardNetworkPoints: (delta: number) => {
    previousPts: number;
    newPts: number;
    toastText: string;
    tierUpgraded: boolean;
  };
  signUp: (payload: SignUpPayload) => Promise<UserProfile>;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  updateProfile: (
    updates: Partial<Omit<UserProfile, 'uid' | 'email' | 'createdAt'>>
  ) => Promise<void>;
  uploadAvatar: (localImageUri: string) => Promise<string>;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  firebaseUser: null,
  profile: null,
  networkPts: DEFAULT_DEMO_NETWORK_PTS,
  isDemoMode: false,
  initialized: false,
  loading: false,
  error: null,

  initAuthListener: () => {
    return subscribeToAuthState(async (user) => {
      if (get().isDemoMode) return;
      if (!user) {
        set({ firebaseUser: null, profile: null, initialized: true, loading: false });
        return;
      }
      set({ firebaseUser: user, loading: true });
      try {
        const profile = await getUserProfile(user.id);
        set({ profile, initialized: true, loading: false });
      } catch (err) {
        set({
          initialized: true,
          loading: false,
          error: err instanceof Error ? err.message : 'Failed to load profile.',
        });
      }
    });
  },

  enterDemoMode: async () => {
    stopDemoPersistenceSync();
    const saved = await loadDemoSnapshot();

    const defaultSmartNudges = [
      {
        connectionId: 'demo_conn_7',
        peerName: 'Kaan Öztürk',
        peerLinkedinUrl: 'https://linkedin.com/in/peer_07',
        type: 'linkedin_nudge' as const,
        title: "Check Kaan Öztürk's LinkedIn",
        body: '35 days since last sync — check for career updates and congratulate!',
      },
    ];

    useNetworkStore.setState({
      allNodes: saved?.network.allNodes ?? DEMO_FOCUS_NODES,
      focusNodes: saved?.network.focusNodes ?? DEMO_FOCUS_NODES.slice(0, 8),
      reminders: saved?.network.reminders ?? DEMO_REMINDERS,
      smartNudges: saved?.network.smartNudges ?? defaultSmartNudges,
      loading: false,
    });

    useEventArenaStore.setState({
      activeEventId: saved ? saved.eventArena.activeEventId : DEMO_EVENT.id,
      activeEvent: saved ? saved.eventArena.activeEvent : DEMO_EVENT,
      leaderboard: saved ? saved.eventArena.leaderboard : DEMO_LEADERBOARD,
      checkIns: saved ? saved.eventArena.checkIns : DEMO_CHECKINS,
      verifiedCards: saved ? saved.eventArena.verifiedCards : DEMO_VERIFIED_CARDS,
      roomCacheByEventId: saved?.eventArena.roomCacheByEventId ?? {},
      demoFeedPostsByEventId: {
        ...DEMO_EVENT_FEED_POSTS,
        ...(saved?.eventArena.demoFeedPostsByEventId ?? {}),
      },
      pastEvents:
        saved?.eventArena.pastEvents && saved.eventArena.pastEvents.length > 0
          ? saved.eventArena.pastEvents
          : DEMO_PAST_EVENTS,
      loadingPastEvents: false,
      nearbyEvents:
        saved?.eventArena.nearbyEvents && saved.eventArena.nearbyEvents.length > 0
          ? saved.eventArena.nearbyEvents
          : DEMO_NEARBY_EVENTS,
      scannedContacts: saved?.eventArena.scannedContacts ?? DEMO_SCANNED_CONTACTS,
      loadingNearby: false,
    });

    const mySavedLb = saved?.eventArena.leaderboard.find(
      (e) => e.uid === (saved.profile?.uid ?? DEMO_USER.uid)
    );
    const hydratedNetworkPts = Math.max(
      saved?.networkPts ?? DEFAULT_DEMO_NETWORK_PTS,
      mySavedLb?.score ?? DEFAULT_DEMO_NETWORK_PTS
    );

    set({
      isDemoMode: true,
      firebaseUser: null,
      profile: saved?.profile ?? DEMO_USER,
      networkPts: hydratedNetworkPts,
      initialized: true,
      loading: false,
      error: null,
    });

    startDemoPersistenceSync();
  },

  resetDemoData: async () => {
    stopDemoPersistenceSync();
    await clearDemoPersistence();
    await clearExchangeIdGuards();
    await get().enterDemoMode();
  },

  awardNetworkPoints: (delta: number) => {
    const safeDelta = Math.max(0, Math.round(delta));
    const state = get();
    const myUid = state.profile?.uid ?? state.firebaseUser?.id;
    const arenaState = useEventArenaStore.getState();
    const currentLbEntry = myUid
      ? arenaState.leaderboard.find((e) => e.uid === myUid)
      : undefined;

    const previousPts = Math.max(state.networkPts, currentLbEntry?.score ?? 0);
    const newPts = previousPts + safeDelta;
    const prevTier = getStellarProgression(previousPts).current;
    const nextTier = getStellarProgression(newPts).current;
    const toastText = formatNetworkPointsToast(safeDelta, previousPts, newPts);

    set({ networkPts: newPts });

    // Sync user's live leaderboard score & tier immediately across Event Arena & Profile
    if (myUid && safeDelta > 0) {
      useEventArenaStore.setState((arena) => {
        const updateList = (list: typeof arena.leaderboard) =>
          list
            .map((entry) =>
              entry.uid === myUid
                ? {
                    ...entry,
                    score: newPts,
                    tier: nextTier.id,
                    updatedAt: Date.now(),
                  }
                : entry
            )
            .sort((a, b) => b.score - a.score);

        const nextCache = Object.fromEntries(
          Object.entries(arena.roomCacheByEventId).map(([evId, room]) => [
            evId,
            {
              ...room,
              leaderboard: updateList(room.leaderboard),
            },
          ])
        );

        return {
          leaderboard: updateList(arena.leaderboard),
          roomCacheByEventId: nextCache,
        };
      });

      if (!state.isDemoMode && isSupabaseConfigured() && supabase) {
        void Promise.resolve(
          supabase.from('profiles').update({ network_pts: newPts }).eq('uid', myUid)
        ).catch(() => {});
      }
    }

    return {
      previousPts,
      newPts,
      toastText,
      tierUpgraded: nextTier.tierNumber > prevTier.tierNumber,
    };
  },

  signUp: async (payload) => {
    set({ loading: true, error: null });
    try {
      const profile = await authSignUp(payload);
      useThemeStore.getState().setDemoPreviewTier(null);
      set({ profile, isDemoMode: false, loading: false });
      return profile;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Sign up failed.';
      set({ loading: false, error: message });
      throw err;
    }
  },

  signIn: async (email, password) => {
    set({ loading: true, error: null });
    try {
      const profile = await authSignIn(email, password);
      useThemeStore.getState().setDemoPreviewTier(null);
      set({ profile, isDemoMode: false, loading: false });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Sign in failed.';
      set({ loading: false, error: message });
      throw err;
    }
  },

  signOut: async () => {
    useThemeStore.getState().setDemoPreviewTier(null);
    if (get().isDemoMode) {
      stopDemoPersistenceSync();
      useNetworkStore.getState().reset();
      useEventArenaStore.getState().reset();
      set({ isDemoMode: false, firebaseUser: null, profile: null, loading: false });
      return;
    }
    set({ loading: true, error: null });
    try {
      await authSignOut();
      useNetworkStore.getState().reset();
      useEventArenaStore.getState().reset();
      set({ firebaseUser: null, profile: null, loading: false });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Sign out failed.';
      set({ loading: false, error: message });
      throw err;
    }
  },

  refreshProfile: async () => {
    const uid = get().firebaseUser?.id;
    if (!uid) return;
    const profile = await getUserProfile(uid);
    if (profile) set({ profile });
  },

  updateProfile: async (updates) => {
    const uid = get().firebaseUser?.id;
    if (!uid) throw new Error('Not authenticated.');
    await updateUserProfile(uid, updates);
    await get().refreshProfile();
  },

  uploadAvatar: async (localImageUri) => {
    const uid = get().firebaseUser?.id;
    if (!uid) throw new Error('Not authenticated.');
    const url = await uploadUserAvatar(uid, localImageUri);
    await get().refreshProfile();
    return url;
  },

  clearError: () => set({ error: null }),
}));
