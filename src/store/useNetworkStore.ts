import { create } from 'zustand';
import {
  selectFocusNetworkNodes,
  subscribeToUserConnections,
} from '../services/connectionService';
import {
  generateSmartNudges,
  subscribeToReminders,
} from '../services/notificationService';
import { FocusNode, FollowUpReminder, ReminderType } from '../types/models';
import { isSupabaseConfigured, supabase } from '../services/supabase';

export interface SmartNudge {
  connectionId: string;
  peerName: string;
  peerLinkedinUrl?: string;
  type: ReminderType;
  title: string;
  body: string;
}

interface NetworkState {
  allNodes: FocusNode[];
  focusNodes: FocusNode[]; // Top 7-8 orbital nodes for the Constellation Home Screen
  reminders: FollowUpReminder[];
  smartNudges: SmartNudge[];
  searchQuery: string;
  loading: boolean;

  startSubscriptions: (uid: string) => () => void;
  setSearchQuery: (query: string) => void;
  getFilteredNodes: () => FocusNode[];
  upsertNode: (node: FocusNode) => void;
  removeNode: (nodeId: string) => Promise<void>;
  boostWarmthForPeer: (
    peerUid: string,
    delta: number,
    eventTitle?: string
  ) => { node: FocusNode | null; unlockedMilestone: boolean };
  reset: () => void;
}

export const useNetworkStore = create<NetworkState>((set, get) => ({
  allNodes: [],
  focusNodes: [],
  reminders: [],
  smartNudges: [],
  searchQuery: '',
  loading: false,

  startSubscriptions: (uid: string) => {
    set({ loading: true });

    const unsubConnections = subscribeToUserConnections(uid, (nodes) => {
      const sortedAll = [...nodes].sort((a, b) =>
        a.peer.displayName.localeCompare(b.peer.displayName)
      );
      const focusNodes = selectFocusNetworkNodes(nodes, 8);
      const smartNudges = generateSmartNudges(nodes);
      set({
        allNodes: sortedAll,
        focusNodes,
        smartNudges,
        loading: false,
      });
    });

    const unsubReminders = subscribeToReminders(uid, (reminders) => {
      set({ reminders });
    });

    return () => {
      unsubConnections();
      unsubReminders();
    };
  },

  setSearchQuery: (searchQuery) => set({ searchQuery }),

  getFilteredNodes: () => {
    const { allNodes, searchQuery } = get();
    const q = searchQuery.trim().toLowerCase();
    if (!q) return allNodes;

    return allNodes.filter((node) => {
      const { peer, connection, privateData } = node;
      const haystack = [
        peer.displayName,
        peer.title,
        peer.company,
        connection.meetingContext,
        connection.meetingLocation?.formattedAddress,
        ...(connection.sharedTags ?? []),
        ...(privateData?.privateTags ?? []),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      return haystack.includes(q);
    });
  },

  upsertNode: (node) =>
    set((state) => {
      const idx = state.allNodes.findIndex(
        (n) => n.connectionId === node.connectionId || n.peer.uid === node.peer.uid
      );
      const nextAll =
        idx >= 0
          ? state.allNodes.map((n, i) => (i === idx ? node : n))
          : [node, ...state.allNodes];
      return {
        allNodes: nextAll,
        focusNodes: selectFocusNetworkNodes(nextAll, 12),
      };
    }),

  removeNode: async (nodeId: string) => {
    const state = get();
    const target = state.allNodes.find(
      (n) => n.connectionId === nodeId || n.peer.uid === nodeId
    );
    const targetConnId = target?.connectionId ?? nodeId;

    // 1. Optimistic instant removal from constellation & reminders
    const nextAll = state.allNodes.filter(
      (n) => n.connectionId !== targetConnId && n.peer.uid !== nodeId
    );
    const nextFocus = selectFocusNetworkNodes(nextAll, 12);
    const nextNudges = generateSmartNudges(nextAll);
    const nextReminders = state.reminders.filter((r) => r.connectionId !== targetConnId);

    set({
      allNodes: nextAll,
      focusNodes: nextFocus,
      smartNudges: nextNudges,
      reminders: nextReminders,
    });

    // 2. Non-blocking Supabase cleanup (ignores local/external QR nodes like ext_conn_...)
    const isUuid =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(targetConnId);
    if (isUuid && isSupabaseConfigured() && supabase) {
      try {
        await supabase.from('private_notes').delete().eq('connection_id', targetConnId);
        await supabase.from('connections').delete().eq('id', targetConnId);
      } catch (err) {
        console.warn('[NetworkStore] Supabase delete skipped:', err);
      }
    }
  },

  boostWarmthForPeer: (peerUid, delta, eventTitle) => {
    const state = get();
    const target = state.allNodes.find((n) => n.peer.uid === peerUid);
    if (!target) return { node: null, unlockedMilestone: false };

    const nextWarmth = Math.min(100, target.warmthScore + delta);
    const updatedNode: FocusNode = {
      ...target,
      warmthScore: nextWarmth,
      daysSinceLastInteraction: 0,
      connection: {
        ...target.connection,
        lastInteractionAt: Date.now(),
        metAtEventTitle: target.connection.metAtEventTitle ?? eventTitle,
        connectedVia: target.connection.connectedVia ?? 'resonance_match',
      },
    };

    const nextAll = state.allNodes.map((n) =>
      n.connectionId === target.connectionId ? updatedNode : n
    );
    set({
      allNodes: nextAll,
      focusNodes: selectFocusNetworkNodes(nextAll, 12),
    });

    return {
      node: updatedNode,
      unlockedMilestone: nextWarmth >= 75,
    };
  },

  reset: () =>
    set({
      allNodes: [],
      focusNodes: [],
      reminders: [],
      smartNudges: [],
      searchQuery: '',
      loading: false,
    }),
}));
