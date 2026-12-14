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

interface AuthState {
  firebaseUser: User | null;
  profile: UserProfile | null;
  isDemoMode: boolean;
  initialized: boolean;
  loading: boolean;
  error: string | null;

  initAuthListener: () => () => void;
  enterDemoMode: () => void;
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

  enterDemoMode: () => {
    set({
      isDemoMode: true,
      firebaseUser: null,
      profile: DEMO_USER,
      initialized: true,
      loading: false,
      error: null,
    });
    useNetworkStore.setState({
      allNodes: DEMO_FOCUS_NODES,
      focusNodes: DEMO_FOCUS_NODES.slice(0, 8),
      reminders: DEMO_REMINDERS,
      smartNudges: [
        {
          connectionId: 'demo_conn_7',
          peerName: 'Kaan Öztürk',
          peerLinkedinUrl: 'https://linkedin.com/in/peer_07',
          type: 'linkedin_nudge',
          title: "Check Kaan Öztürk's LinkedIn",
          body: '35 days since last sync — check for career updates and congratulate!',
        },
      ],
      loading: false,
    });
    useEventArenaStore.setState({
      activeEventId: DEMO_EVENT.id,
      activeEvent: DEMO_EVENT,
      leaderboard: DEMO_LEADERBOARD,
      checkIns: DEMO_CHECKINS,
      verifiedCards: DEMO_VERIFIED_CARDS,
      demoFeedPostsByEventId: DEMO_EVENT_FEED_POSTS,
      pastEvents: DEMO_PAST_EVENTS,
      loadingPastEvents: false,
      nearbyEvents: DEMO_NEARBY_EVENTS,
      scannedContacts: DEMO_SCANNED_CONTACTS,
      loadingNearby: false,
    });
  },

  signUp: async (payload) => {
    set({ loading: true, error: null });
    try {
      const profile = await authSignUp(payload);
      set({ profile, loading: false });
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
      set({ profile, loading: false });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Sign in failed.';
      set({ loading: false, error: message });
      throw err;
    }
  },

  signOut: async () => {
    if (get().isDemoMode) {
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
