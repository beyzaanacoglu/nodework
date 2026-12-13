import { useCallback, useEffect, useMemo, useState } from 'react';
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
  AudioMemo,
  ConnectionPriority,
  LocationTag,
  PrivateNoteData,
  ReminderType,
  TimelineEventType,
} from '../types/models';

/**
 * Full-featured hook for the Contact Detail / Bottom Sheet -> Full Screen view.
 * Cleanly separates SHARED (collaborative) actions from STRICTLY PRIVATE actions.
 */
export function useConnectionDetail(connectionId: string | null) {
  const uid = useAuthStore((s) => s.firebaseUser?.id ?? null);
  const isDemoMode = useAuthStore((s) => s.isDemoMode);
  const allNodes = useNetworkStore((s) => s.allNodes);
  const [privateData, setPrivateData] = useState<PrivateNoteData | undefined>(undefined);

  const node = useMemo(
    () => (connectionId ? allNodes.find((n) => n.connectionId === connectionId) ?? null : null),
    [allNodes, connectionId]
  );

  useEffect(() => {
    if (isDemoMode || !isSupabaseConfigured() || !uid || !connectionId) {
      setPrivateData(undefined);
      return;
    }
    return subscribeToPrivateData(uid, connectionId, setPrivateData);
  }, [isDemoMode, uid, connectionId]);

  const mergedTimeline = useMemo(() => {
    if (!node) return [];
    return getMergedTimeline(node.connection, privateData ?? node.privateData, 'desc');
  }, [node, privateData]);

  const sharedPhotos = useMemo(() => {
    if (!node?.connection.sharedPhotos) return [];
    return Object.values(node.connection.sharedPhotos).sort((a, b) => b.createdAt - a.createdAt);
  }, [node]);

  const quotes = useMemo(() => {
    const map = (privateData ?? node?.privateData)?.inspirationQuotes ?? {};
    return Object.values(map).sort((a, b) => b.createdAt - a.createdAt);
  }, [privateData, node]);

  const audioMemos = useMemo(() => {
    const map = (privateData ?? node?.privateData)?.audioMemos ?? {};
    return Object.values(map).sort((a, b) => b.createdAt - a.createdAt);
  }, [privateData, node]);

  const saveNotes = useCallback(
    async (text: string) => {
      if (!uid || !connectionId) return;
      await savePersonalNotes(uid, connectionId, text);
    },
    [uid, connectionId]
  );

  const addQuote = useCallback(
    async (text: string, context?: string) => {
      if (!uid || !connectionId) return;
      return addInspirationQuote(uid, connectionId, text, context);
    },
    [uid, connectionId]
  );

  const removeQuote = useCallback(
    async (quoteId: string) => {
      if (!uid || !connectionId) return;
      await deleteInspirationQuote(uid, connectionId, quoteId);
    },
    [uid, connectionId]
  );

  const removeAudioMemo = useCallback(
    async (memo: AudioMemo) => {
      if (!uid || !connectionId) return;
      await deletePrivateAudioMemo(uid, connectionId, memo);
    },
    [uid, connectionId]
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
      if (!uid || !connectionId) return;
      const base = {
        type: params.type,
        title: params.title,
        description: params.description,
        date: params.date ?? Date.now(),
        locationName: params.locationName,
        photoUrl: params.photoUrl,
        createdBy: uid,
      };
      if (params.isShared) {
        return addSharedTimelineEvent(connectionId, base);
      }
      return addPrivateTimelineEvent(uid, connectionId, base);
    },
    [uid, connectionId]
  );

  const uploadPhoto = useCallback(
    async (localUri: string, caption?: string) => {
      if (!uid || !connectionId) return;
      return uploadSharedPhoto(connectionId, localUri, uid, caption);
    },
    [uid, connectionId]
  );

  const setSharedTags = useCallback(
    async (tags: string[]) => {
      if (!connectionId) return;
      await updateSharedTags(connectionId, tags);
    },
    [connectionId]
  );

  const setPrivateTags = useCallback(
    async (tags: string[]) => {
      if (!uid || !connectionId) return;
      await updatePrivateTags(uid, connectionId, tags);
    },
    [uid, connectionId]
  );

  const setPriority = useCallback(
    async (priority: ConnectionPriority) => {
      if (!uid || !connectionId) return;
      await updateConnectionPriority(uid, connectionId, priority);
    },
    [uid, connectionId]
  );

  const setPinned = useCallback(
    async (isPinned: boolean) => {
      if (!uid || !connectionId) return;
      await toggleFocusPin(uid, connectionId, isPinned);
    },
    [uid, connectionId]
  );

  const editMeetingInfo = useCallback(
    async (updates: { meetingContext?: string; meetingLocation?: LocationTag }) => {
      if (!connectionId) return;
      await updateMeetingInfo(connectionId, updates);
    },
    [connectionId]
  );

  const scheduleReminder = useCallback(
    async (params: { type: ReminderType; title: string; body: string; scheduledFor: number }) => {
      if (!uid || !connectionId || !node) return;
      return scheduleFollowUpReminder({
        uid,
        connectionId,
        peerUid: node.peer.uid,
        peerName: node.peer.displayName,
        peerLinkedinUrl: node.peer.linkedinUrl,
        ...params,
      });
    },
    [uid, connectionId, node]
  );

  const openPeerLinkedIn = useCallback(async () => {
    if (!node) return false;
    return openLinkedInProfile(node.peer.linkedinUrl, node.peer.displayName);
  }, [node]);

  const disconnect = useCallback(async () => {
    if (!uid || !connectionId || !node) return;
    await removeConnection(connectionId, uid, node.peer.uid);
  }, [uid, connectionId, node]);

  return {
    node,
    privateData: privateData ?? node?.privateData,
    mergedTimeline,
    sharedPhotos,
    quotes,
    audioMemos,
    saveNotes,
    addQuote,
    removeQuote,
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
