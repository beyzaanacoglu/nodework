import { useCallback, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  addSharedTimelineEvent,
  removeConnection,
  toggleFocusPin,
  updateMeetingInfo,
  updateSharedTags,
  uploadSharedPhoto,
} from '../services/connectionService';
import {
  addInspirationQuote,
  addPrivateTimelineEvent,
  deleteInspirationQuote,
  getMergedTimeline,
  savePersonalNotes,
  subscribeToPrivateData,
  updateConnectionPriority,
  updatePrivateTags,
} from '../services/privateDataService';
import { deletePrivateAudioMemo } from '../services/audioService';
import { openLinkedInProfile, scheduleFollowUpReminder } from '../services/notificationService';
import { useAuthStore } from '../store/useAuthStore';
import { useNetworkStore } from '../store/useNetworkStore';
import { isSupabaseConfigured } from '../services/supabase';
import {
  NETWORK_POINTS_REWARDS,
  ORGANIC_WARMTH_DELTAS,
} from '../utils/warmthAndPoints';
import {
  AudioMemo,
  ConnectionPriority,
  FocusNode,
  InspirationQuote,
  LocationTag,
  PrivateNoteData,
  ReminderType,
  TimelineEvent,
  TimelineEventType,
} from '../types/models';

const LOCAL_DOSSIER_PREFIX = '@nodework_dossier_local_v1:';

interface LocalDossierPatch {
  sharedTimeline: Record<string, TimelineEvent>;
  privateData?: PrivateNoteData;
  isPinnedToFocus?: boolean;
}

async function loadLocalDossierPatch(connectionId: string): Promise<LocalDossierPatch | null> {
  try {
    const raw = await AsyncStorage.getItem(`${LOCAL_DOSSIER_PREFIX}${connectionId}`);
    if (!raw) return null;
    return JSON.parse(raw) as LocalDossierPatch;
  } catch {
    return null;
  }
}

async function saveLocalDossierPatch(
  connectionId: string,
  patch: LocalDossierPatch
): Promise<void> {
  try {
    await AsyncStorage.setItem(`${LOCAL_DOSSIER_PREFIX}${connectionId}`, JSON.stringify(patch));
  } catch {
    // Ignore storage errors gracefully
  }
}

/**
 * Full-featured hook for the Relationship Dossier view.
 * Persists Timeline interactions, Private Vault notes, quotes, and memos to Supabase
 * when available, with automatic local store + AsyncStorage persistence for offline,
 * Demo Mode, and external QR vault contacts.
 */
export function useConnectionDetail(connectionId: string | null) {
  const uid = useAuthStore((s) => s.firebaseUser?.id ?? s.profile?.uid ?? 'demo_user_01');
  const isDemoMode = useAuthStore((s) => s.isDemoMode);
  const awardNetworkPoints = useAuthStore((s) => s.awardNetworkPoints);
  const allNodes = useNetworkStore((s) => s.allNodes);
  const upsertNode = useNetworkStore((s) => s.upsertNode);

  const [remotePrivateData, setRemotePrivateData] = useState<PrivateNoteData | undefined>(undefined);
  const [localPatch, setLocalPatch] = useState<LocalDossierPatch | null>(null);

  const isLocalOnlyConnection = Boolean(
    isDemoMode || !isSupabaseConfigured() || !connectionId || connectionId.startsWith('ext_conn_')
  );

  const node = useMemo(
    () => (connectionId ? allNodes.find((n) => n.connectionId === connectionId) ?? null : null),
    [allNodes, connectionId]
  );

  // Hydrate any locally persisted timeline/vault data for this connection
  useEffect(() => {
    if (!connectionId) {
      setLocalPatch(null);
      return;
    }
    let cancelled = false;
    loadLocalDossierPatch(connectionId)
      .then((saved) => {
        if (!cancelled) setLocalPatch(saved);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [connectionId]);

  // Subscribe to remote Supabase private notes when connected to a real bilateral node
  useEffect(() => {
    if (isLocalOnlyConnection || !uid || !connectionId) {
      setRemotePrivateData(undefined);
      return;
    }
    return subscribeToPrivateData(uid, connectionId, setRemotePrivateData);
  }, [isLocalOnlyConnection, uid, connectionId]);

  const effectivePrivateData = useMemo<PrivateNoteData | undefined>(() => {
    const base = remotePrivateData ?? node?.privateData;
    const local = localPatch?.privateData;
    if (!base && !local) return undefined;
    if (!local) return base;
    if (!base) return local;
    return {
      ...base,
      personalNotes: local.updatedAt >= base.updatedAt ? local.personalNotes : base.personalNotes,
      inspirationQuotes: {
        ...(base.inspirationQuotes ?? {}),
        ...(local.inspirationQuotes ?? {}),
      },
      audioMemos: {
        ...(base.audioMemos ?? {}),
        ...(local.audioMemos ?? {}),
      },
      privateTimeline: {
        ...(base.privateTimeline ?? {}),
        ...(local.privateTimeline ?? {}),
      },
      privateTags: local.privateTags ?? base.privateTags,
      priority: local.priority ?? base.priority,
      updatedAt: Math.max(base.updatedAt, local.updatedAt),
    };
  }, [remotePrivateData, node?.privateData, localPatch?.privateData]);

  const effectiveConnection = useMemo(() => {
    if (!node) return null;
    if (!localPatch?.sharedTimeline) return node.connection;
    return {
      ...node.connection,
      timeline: {
        ...(node.connection.timeline ?? {}),
        ...localPatch.sharedTimeline,
      },
    };
  }, [node, localPatch?.sharedTimeline]);

  const mergedTimeline = useMemo(() => {
    if (!effectiveConnection) return [];
    return getMergedTimeline(effectiveConnection, effectivePrivateData, 'desc');
  }, [effectiveConnection, effectivePrivateData]);

  const sharedPhotos = useMemo(() => {
    if (!node?.connection.sharedPhotos) return [];
    return Object.values(node.connection.sharedPhotos).sort((a, b) => b.createdAt - a.createdAt);
  }, [node]);

  const quotes = useMemo(() => {
    const map = effectivePrivateData?.inspirationQuotes ?? {};
    return Object.values(map).sort((a, b) => b.createdAt - a.createdAt);
  }, [effectivePrivateData]);

  const audioMemos = useMemo(() => {
    const map = effectivePrivateData?.audioMemos ?? {};
    return Object.values(map).sort((a, b) => b.createdAt - a.createdAt);
  }, [effectivePrivateData]);

  const persistLocalNodeMutation = useCallback(
    async (
      nextNode: FocusNode,
      nextPatch: LocalDossierPatch
    ) => {
      if (!connectionId) return;
      upsertNode(nextNode);
      setLocalPatch(nextPatch);
      await saveLocalDossierPatch(connectionId, nextPatch);
    },
    [connectionId, upsertNode]
  );

  const saveNotes = useCallback(
    async (text: string) => {
      if (!connectionId || !node) return;
      const now = Date.now();
      const normalized = text.normalize('NFC');
      const nextPrivate: PrivateNoteData = {
        ...(effectivePrivateData ?? {
          connectionId,
          personalNotes: '',
          priority: 'normal',
          updatedAt: now,
        }),
        personalNotes: normalized,
        updatedAt: now,
      };

      const nextNode: FocusNode = {
        ...node,
        warmthScore: Math.min(100, node.warmthScore + ORGANIC_WARMTH_DELTAS.vault_note),
        daysSinceLastInteraction: 0,
        privateData: nextPrivate,
      };
      const nextPatch: LocalDossierPatch = {
        sharedTimeline: localPatch?.sharedTimeline ?? {},
        privateData: nextPrivate,
        isPinnedToFocus: localPatch?.isPinnedToFocus,
      };

      await persistLocalNodeMutation(nextNode, nextPatch);
      const reward = awardNetworkPoints(NETWORK_POINTS_REWARDS.vault_note);

      if (!isLocalOnlyConnection && uid) {
        try {
          await savePersonalNotes(uid, connectionId, normalized);
        } catch {
          // Already persisted locally in AsyncStorage + store
        }
      }
      return reward;
    },
    [
      connectionId,
      node,
      effectivePrivateData,
      localPatch,
      persistLocalNodeMutation,
      awardNetworkPoints,
      isLocalOnlyConnection,
      uid,
    ]
  );

  const addQuote = useCallback(
    async (text: string, context?: string) => {
      if (!connectionId || !node || !text.trim()) return;
      const now = Date.now();
      const quote: InspirationQuote = {
        id: `q_${now}`,
        text: text.normalize('NFC').trim(),
        context,
        createdAt: now,
      };

      const nextPrivate: PrivateNoteData = {
        ...(effectivePrivateData ?? {
          connectionId,
          personalNotes: '',
          priority: 'normal',
          updatedAt: now,
        }),
        inspirationQuotes: {
          ...(effectivePrivateData?.inspirationQuotes ?? {}),
          [quote.id]: quote,
        },
        updatedAt: now,
      };

      const nextNode: FocusNode = {
        ...node,
        privateData: nextPrivate,
      };
      const nextPatch: LocalDossierPatch = {
        sharedTimeline: localPatch?.sharedTimeline ?? {},
        privateData: nextPrivate,
        isPinnedToFocus: localPatch?.isPinnedToFocus,
      };

      await persistLocalNodeMutation(nextNode, nextPatch);

      if (!isLocalOnlyConnection && uid) {
        try {
          return await addInspirationQuote(uid, connectionId, quote.text, context);
        } catch {
          return quote;
        }
      }
      return quote;
    },
    [
      connectionId,
      node,
      effectivePrivateData,
      localPatch,
      persistLocalNodeMutation,
      isLocalOnlyConnection,
      uid,
    ]
  );

  const removeQuote = useCallback(
    async (quoteId: string) => {
      if (!uid || !connectionId) return;
      if (!isLocalOnlyConnection) {
        await deleteInspirationQuote(uid, connectionId, quoteId);
      }
    },
    [uid, connectionId, isLocalOnlyConnection]
  );

  const addLocalAudioMemo = useCallback(
    async (durationMs: number, label = 'Quick voice memo') => {
      if (!connectionId || !node) return;
      const now = Date.now();
      const memo: AudioMemo = {
        id: `memo_${now}`,
        connectionId,
        durationMs: Math.max(1000, durationMs),
        label,
        createdAt: now,
      };

      const nextPrivate: PrivateNoteData = {
        ...(effectivePrivateData ?? {
          connectionId,
          personalNotes: '',
          priority: 'normal',
          updatedAt: now,
        }),
        audioMemos: {
          ...(effectivePrivateData?.audioMemos ?? {}),
          [memo.id]: memo,
        },
        updatedAt: now,
      };

      await persistLocalNodeMutation(
        { ...node, privateData: nextPrivate },
        {
          sharedTimeline: localPatch?.sharedTimeline ?? {},
          privateData: nextPrivate,
          isPinnedToFocus: localPatch?.isPinnedToFocus,
        }
      );
      return memo;
    },
    [connectionId, node, effectivePrivateData, localPatch, persistLocalNodeMutation]
  );

  const removeAudioMemo = useCallback(
    async (memo: AudioMemo) => {
      if (!uid || !connectionId) return;
      if (!isLocalOnlyConnection) {
        await deletePrivateAudioMemo(uid, connectionId, memo);
      }
    },
    [uid, connectionId, isLocalOnlyConnection]
  );

  const addTimelineEntry = useCallback(
    async (params: {
      isShared: boolean;
      type: TimelineEventType;
      title: string;
      description?: string;
      date?: number;
      locationName?: string;
      photoUrl?: string;
    }) => {
      if (!connectionId || !node) return;
      const now = Date.now();
      const eventId = `ev_${now}`;
      const newEvent: TimelineEvent = {
        id: eventId,
        type: params.type,
        title: params.title.normalize('NFC').trim(),
        description: params.description?.normalize('NFC').trim() || undefined,
        date: params.date ?? now,
        locationName: params.locationName,
        photoUrl: params.photoUrl,
        createdBy: uid,
        isShared: params.isShared,
        createdAt: now,
      };

      if (params.isShared) {
        const nextSharedMap = {
          ...(localPatch?.sharedTimeline ?? {}),
          [eventId]: newEvent,
        };
        const nextNode: FocusNode = {
          ...node,
          daysSinceLastInteraction: 0,
          warmthScore: Math.min(100, node.warmthScore + ORGANIC_WARMTH_DELTAS.dossier_interaction),
          connection: {
            ...node.connection,
            lastInteractionAt: now,
            timeline: {
              ...(node.connection.timeline ?? {}),
              [eventId]: newEvent,
            },
          },
        };
        await persistLocalNodeMutation(nextNode, {
          sharedTimeline: nextSharedMap,
          privateData: localPatch?.privateData,
          isPinnedToFocus: localPatch?.isPinnedToFocus,
        });
      } else {
        const nextPrivate: PrivateNoteData = {
          ...(effectivePrivateData ?? {
            connectionId,
            personalNotes: '',
            priority: 'normal',
            updatedAt: now,
          }),
          privateTimeline: {
            ...(effectivePrivateData?.privateTimeline ?? {}),
            [eventId]: newEvent,
          },
          updatedAt: now,
        };
        const nextNode: FocusNode = {
          ...node,
          daysSinceLastInteraction: 0,
          warmthScore: Math.min(100, node.warmthScore + ORGANIC_WARMTH_DELTAS.dossier_interaction),
          privateData: nextPrivate,
        };
        await persistLocalNodeMutation(nextNode, {
          sharedTimeline: localPatch?.sharedTimeline ?? {},
          privateData: nextPrivate,
          isPinnedToFocus: localPatch?.isPinnedToFocus,
        });
      }

      const reward = awardNetworkPoints(NETWORK_POINTS_REWARDS.dossier_interaction);

      if (!isLocalOnlyConnection && uid) {
        try {
          const base = {
            type: newEvent.type,
            title: newEvent.title,
            description: newEvent.description,
            date: newEvent.date,
            locationName: newEvent.locationName,
            photoUrl: newEvent.photoUrl,
            createdBy: uid,
          };
          if (params.isShared) {
            await addSharedTimelineEvent(connectionId, base);
          } else {
            await addPrivateTimelineEvent(uid, connectionId, base);
          }
        } catch {
          // Already persisted locally in AsyncStorage + store
        }
      }

      return { event: newEvent, reward };
    },
    [
      connectionId,
      node,
      uid,
      localPatch,
      effectivePrivateData,
      persistLocalNodeMutation,
      awardNetworkPoints,
      isLocalOnlyConnection,
    ]
  );

  const uploadPhoto = useCallback(
    async (localUri: string, caption?: string) => {
      if (!uid || !connectionId || isLocalOnlyConnection) return;
      return uploadSharedPhoto(connectionId, localUri, uid, caption);
    },
    [uid, connectionId, isLocalOnlyConnection]
  );

  const setSharedTags = useCallback(
    async (tags: string[]) => {
      if (!connectionId || isLocalOnlyConnection) return;
      await updateSharedTags(connectionId, tags);
    },
    [connectionId, isLocalOnlyConnection]
  );

  const setPrivateTags = useCallback(
    async (tags: string[]) => {
      if (!uid || !connectionId || isLocalOnlyConnection) return;
      await updatePrivateTags(uid, connectionId, tags);
    },
    [uid, connectionId, isLocalOnlyConnection]
  );

  const setPriority = useCallback(
    async (priority: ConnectionPriority) => {
      if (!uid || !connectionId || isLocalOnlyConnection) return;
      await updateConnectionPriority(uid, connectionId, priority);
    },
    [uid, connectionId, isLocalOnlyConnection]
  );

  const setPinned = useCallback(
    async (isPinned: boolean) => {
      if (!connectionId || !node) return;
      await persistLocalNodeMutation(
        { ...node, isPinnedToFocus: isPinned },
        {
          sharedTimeline: localPatch?.sharedTimeline ?? {},
          privateData: localPatch?.privateData,
          isPinnedToFocus: isPinned,
        }
      );
      if (!isLocalOnlyConnection && uid) {
        try {
          await toggleFocusPin(uid, connectionId, isPinned);
        } catch {
          // Ignore remote error; local state updated
        }
      }
    },
    [connectionId, node, localPatch, persistLocalNodeMutation, isLocalOnlyConnection, uid]
  );

  const editMeetingInfo = useCallback(
    async (updates: { meetingContext?: string; meetingLocation?: LocationTag }) => {
      if (!connectionId || isLocalOnlyConnection) return;
      await updateMeetingInfo(connectionId, updates);
    },
    [connectionId, isLocalOnlyConnection]
  );

  const scheduleReminder = useCallback(
    async (params: { type: ReminderType; title: string; body: string; scheduledFor: number }) => {
      if (!uid || !connectionId || !node || isLocalOnlyConnection) return;
      return scheduleFollowUpReminder({
        uid,
        connectionId,
        peerUid: node.peer.uid,
        peerName: node.peer.displayName,
        peerLinkedinUrl: node.peer.linkedinUrl,
        ...params,
      });
    },
    [uid, connectionId, node, isLocalOnlyConnection]
  );

  const openPeerLinkedIn = useCallback(async () => {
    if (!node) return false;
    return openLinkedInProfile(node.peer.linkedinUrl, node.peer.displayName);
  }, [node]);

  const disconnect = useCallback(async () => {
    if (!uid || !connectionId || !node || isLocalOnlyConnection) return;
    await removeConnection(connectionId, uid, node.peer.uid);
  }, [uid, connectionId, node, isLocalOnlyConnection]);

  return {
    node,
    privateData: effectivePrivateData,
    mergedTimeline,
    sharedPhotos,
    quotes,
    audioMemos,
    saveNotes,
    addQuote,
    removeQuote,
    addLocalAudioMemo,
    removeAudioMemo,
    addTimelineEntry,
    uploadPhoto,
    setSharedTags,
    setPrivateTags,
    setPriority,
    setPinned,
    editMeetingInfo,
    scheduleReminder,
    openPeerLinkedIn,
    disconnect,
  };
}
