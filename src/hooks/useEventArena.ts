import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  awardEventDepthBonus,
  checkInToEvent,
  checkInToLumaEvent,
  checkOutFromEvent,
  confirmAttendeePresence,
  createEvent,
  CreateEventPayload,
  DEPTH_BONUS_POINTS,
  findEventByCode,
  getTierMeta,
  saveScannedBusinessCard,
  scoreMutualHandshakeAtEvent,
} from '../services/eventArenaService';
import { useAuthStore } from '../store/useAuthStore';
import { useEventArenaStore } from '../store/useEventArenaStore';
import { isSupabaseConfigured } from '../services/supabase';
import { NodeworkEvent, OCRBusinessCardResult, UserProfile } from '../types/models';

/**
 * Full-featured Event Arena hook for:
 * - Discovering nearby GPS events & viewing live C-Level / role stats
 * - Checking in ("Ben şu an şu etkinlikteyim") with GPS verification
 * - Recording OCR business cards & mutual handshakes for Event Arena points
 * - Crowd-verifying other attendees ("Bu kişi kesinlikle burada!")
 * - Tracking personal rank, Constellation tier & progress toward Supernova
 */
export function useEventArena() {
  const profile = useAuthStore((s) => s.profile);
  const isDemoMode = useAuthStore((s) => s.isDemoMode);
  const {
    activeEventId,
    activeEvent,
    leaderboard,
    checkIns,
    verifiedCards,
    nearbyEvents,
    checkedInEventIds,
    scannedContacts,
    loadingNearby,
    selectedLumaCity,
    nearbyCityLabel,
    lumaLiveSynced,
    hasGpsFix,
    hydrateActiveEvent,
    subscribeActiveEvent,
    subscribeUserScannedContacts,
    refreshNearbyEvents: storeRefreshNearbyEvents,
    selectLumaCity: storeSelectLumaCity,
    syncLumaCalendar: storeSyncLumaCalendar,
    optimisticCheckIn,
    setActiveEventId,
  } = useEventArenaStore();

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Hydrate active event ID + subscribe to user's scanned business cards
  useEffect(() => {
    if (isDemoMode || !isSupabaseConfigured() || !profile?.uid) return;
    hydrateActiveEvent(profile.uid).catch(() => {});
    return subscribeUserScannedContacts(profile.uid);
  }, [isDemoMode, profile?.uid, hydrateActiveEvent, subscribeUserScannedContacts]);

  // Subscribe to live room updates whenever activeEventId is a real Supabase UUID
  useEffect(() => {
    if (isDemoMode || !isSupabaseConfigured() || !activeEventId) return;
    const isUuid =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(activeEventId);
    if (!isUuid) return;
    return subscribeActiveEvent(activeEventId);
  }, [isDemoMode, activeEventId, subscribeActiveEvent]);

  const myLeaderboardEntry = useMemo(() => {
    if (!profile) return null;
    const idx = leaderboard.findIndex((e) => e.uid === profile.uid);
    if (idx === -1) return null;
    const entry = leaderboard[idx];
    return {
      ...entry,
      rank: idx + 1,
      tierMeta: getTierMeta(entry.score),
    };
  }, [leaderboard, profile]);

  const myCheckIn = useMemo(() => {
    if (!profile) return null;
    return checkIns.find((c) => c.uid === profile.uid) ?? null;
  }, [checkIns, profile]);

  const handleCreateAndCheckIn = useCallback(
    async (payload: CreateEventPayload) => {
      if (!profile) throw new Error('You must be signed in.');
      setBusy(true);
      setError(null);
      try {
        const event = await createEvent(profile, payload);
        await checkInToEvent(event.id, profile);
        setActiveEventId(event.id);
        return event;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to create event.';
        setError(msg);
        throw err;
      } finally {
        setBusy(false);
      }
    },
    [profile, setActiveEventId]
  );

  const handleCheckIn = useCallback(
    async (eventId: string) => {
      if (!profile) throw new Error('You must be signed in.');
      setBusy(true);
      setError(null);
      try {
        const checkIn = await checkInToEvent(eventId, profile);
        setActiveEventId(eventId);
        return checkIn;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Check-in failed.';
        setError(msg);
        throw err;
      } finally {
        setBusy(false);
      }
    },
    [profile, setActiveEventId]
  );

  const handleCheckInDiscovered = useCallback(
    async (event: NodeworkEvent): Promise<{ alreadyCheckedIn: boolean; pointsAwarded: number }> => {
      if (isDemoMode) {
        const res = optimisticCheckIn(event, profile);
        useEventArenaStore.getState().enterDemoEvent(res.event);
        const pts = res.alreadyCheckedIn ? 0 : 20;
        if (pts > 0) {
          useAuthStore.getState().awardNetworkPoints(pts);
        }
        return { alreadyCheckedIn: res.alreadyCheckedIn, pointsAwarded: pts };
      }

      // 1. Optimistic instant check-in (<100ms, never blocked by GPS distance or web geolocation)
      const res = optimisticCheckIn(event, profile);
      const pts = res.alreadyCheckedIn ? 0 : 20;
      if (pts > 0) {
        useAuthStore.getState().awardNetworkPoints(pts);
      }

      // 2. Non-blocking Supabase sync in background — never reverts optimistic UI state on mock/discovered events
      if (profile && isSupabaseConfigured()) {
        void (async () => {
          try {
            const isUuid =
              /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(event.id);
            if (!isUuid || event.source === 'luma' || event.source === 'luma_ics') {
              await checkInToLumaEvent(event, profile);
            } else {
              await checkInToEvent(event.id, profile);
            }
          } catch (err) {
            console.warn('[EventArena] Background Supabase check-in skipped:', err);
          }
        })();
      }

      return { alreadyCheckedIn: res.alreadyCheckedIn, pointsAwarded: pts };
    },
    [isDemoMode, optimisticCheckIn, profile]
  );

  const refreshNearbyEvents = useCallback(
    async (maxDistanceKm = 80, citySlug?: string) => {
      return storeRefreshNearbyEvents(maxDistanceKm, { citySlug, isDemoMode });
    },
    [storeRefreshNearbyEvents, isDemoMode]
  );

  const selectLumaCity = useCallback(
    async (citySlug: string) => {
      return storeSelectLumaCity(citySlug, { isDemoMode });
    },
    [storeSelectLumaCity, isDemoMode]
  );

  const syncLumaCalendar = useCallback(
    async (rawInput: string) => {
      return storeSyncLumaCalendar(rawInput, { isDemoMode });
    },
    [storeSyncLumaCalendar, isDemoMode]
  );

  const handleJoinByCode = useCallback(
    async (code: string) => {
      if (!profile) throw new Error('You must be signed in.');
      setBusy(true);
      setError(null);
      try {
        const event = await findEventByCode(code);
        if (!event) throw new Error('No event found with that code.');
        await checkInToEvent(event.id, profile);
        setActiveEventId(event.id);
        return event;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Could not join event.';
        setError(msg);
        throw err;
      } finally {
        setBusy(false);
      }
    },
    [profile, setActiveEventId]
  );

  const handleCheckOut = useCallback(async (): Promise<string | null> => {
    const leavingEventName = activeEvent?.name ?? null;
    if (!isDemoMode && isSupabaseConfigured() && profile?.uid) {
      try {
        await checkOutFromEvent(profile.uid);
      } catch {
        // Ignore remote check-out errors and still clear local active event state cleanly
      }
    }
    setActiveEventId(null);
    return leavingEventName;
  }, [activeEvent?.name, isDemoMode, profile?.uid, setActiveEventId]);

  const recordOCRCard = useCallback(
    async (ocr: OCRBusinessCardResult, personalNotes?: string) => {
      if (!profile) throw new Error('You must be signed in.');
      return saveScannedBusinessCard({
        user: profile,
        ocr,
        personalNotes,
        eventId: activeEvent?.id,
        eventName: activeEvent?.name,
      });
    },
    [profile, activeEvent]
  );

  const recordHandshake = useCallback(
    async (peerProfile: UserProfile) => {
      if (!profile || !activeEvent) return null;
      return scoreMutualHandshakeAtEvent({
        eventId: activeEvent.id,
        user: profile,
        peerProfile,
      });
    },
    [profile, activeEvent]
  );

  const confirmPresence = useCallback(
    async (targetUid: string) => {
      if (!profile || !activeEvent) return null;
      return confirmAttendeePresence(activeEvent.id, targetUid, profile);
    },
    [profile, activeEvent]
  );

  const awardDepthBonus = useCallback(
    async (targetId: string, bonusType: keyof typeof DEPTH_BONUS_POINTS) => {
      if (!profile || !activeEvent) return 0;
      return awardEventDepthBonus({
        eventId: activeEvent.id,
        user: profile,
        targetId,
        bonusType,
      });
    },
    [profile, activeEvent]
  );

  return {
    activeEventId,
    activeEvent,
    leaderboard,
    checkIns,
    verifiedCards,
    nearbyEvents,
    checkedInEventIds,
    scannedContacts,
    myLeaderboardEntry,
    myCheckIn,
    busy,
    loadingNearby,
    selectedLumaCity,
    nearbyCityLabel,
    lumaLiveSynced,
    hasGpsFix,
    error,
    refreshNearbyEvents,
    selectLumaCity,
    syncLumaCalendar,
    createAndCheckIn: handleCreateAndCheckIn,
    checkIn: handleCheckIn,
    checkInDiscovered: handleCheckInDiscovered,
    joinByCode: handleJoinByCode,
    checkOut: handleCheckOut,
    recordOCRCard,
    recordHandshake,
    confirmPresence,
    awardDepthBonus,
  };
}
