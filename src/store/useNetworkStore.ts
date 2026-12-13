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
