import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  approveHandshake,
  buildHandshakeQRPayload,
  cancelHandshakeSession,
  createHandshakeSession,
  joinHandshakeByCode,
  joinHandshakeBySessionId,
  parseHandshakeQRPayload,
  subscribeToHandshakeSession,
} from '../services/handshakeService';
import { scheduleDefaultMilestonesForNewConnection } from '../services/notificationService';
import { useAuthStore } from '../store/useAuthStore';
import { HandshakeMethod, HandshakeSession } from '../types/models';

/**
 * Manages the bilateral authentic connection handshake (QR Code or 6-digit Shared Code).
 * Both users must approve before a Connection is formed.
 */
export function useHandshake() {
  const profile = useAuthStore((s) => s.profile);
  const [session, setSession] = useState<HandshakeSession | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const milestonesScheduledRef = useRef<string | null>(null);

  useEffect(() => {
    if (!session?.sessionId) return;
    return subscribeToHandshakeSession(session.sessionId, (liveSession) => {
      setSession(liveSession);
    });
  }, [session?.sessionId]);

  // Auto-schedule 3-day follow-up and 6-month milestone reminders once handshake completes
  useEffect(() => {
    if (
      !profile ||
      !session ||
      session.status !== 'completed' ||
      !session.connectionId ||
      milestonesScheduledRef.current === session.connectionId
    ) {
      return;
    }

    milestonesScheduledRef.current = session.connectionId;
    const isInitiator = session.initiatorUid === profile.uid;
    const peerUid = isInitiator ? session.responderUid : session.initiatorUid;
    const peerName = isInitiator ? session.responderName : session.initiatorName;

    if (peerUid && peerName) {
      scheduleDefaultMilestonesForNewConnection({
        uid: profile.uid,
        connectionId: session.connectionId,
        peerUid,
        peerName,
      }).catch(() => {});
    }
  }, [profile, session]);

  const startSession = useCallback(
    async (method: HandshakeMethod = 'qr', meetingContext?: string) => {
      if (!profile) throw new Error('You must be signed in to connect.');
      setLoading(true);
      setError(null);
      try {
        const created = await createHandshakeSession(profile, method, meetingContext);
        setSession(created);
        return created;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to start handshake session.';
        setError(msg);
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [profile]
  );

  const joinByQR = useCallback(
    async (rawQRData: string) => {
      if (!profile) throw new Error('You must be signed in to connect.');
      const parsed = parseHandshakeQRPayload(rawQRData);
      if (!parsed) {
        const msg = 'Invalid Nodework QR code.';
        setError(msg);
        throw new Error(msg);
      }
      setLoading(true);
      setError(null);
      try {
        const joined = await joinHandshakeBySessionId(parsed.sessionId, profile);
        setSession(joined);
        return joined;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Could not join handshake session.';
        setError(msg);
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [profile]
  );

  const joinByCode = useCallback(
    async (sixDigitCode: string) => {
      if (!profile) throw new Error('You must be signed in to connect.');
      setLoading(true);
      setError(null);
      try {
        const joined = await joinHandshakeByCode(sixDigitCode, profile);
        setSession(joined);
        return joined;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Could not join with this code.';
        setError(msg);
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [profile]
  );

  const approve = useCallback(async () => {
    if (!profile || !session) return;
    setLoading(true);
    setError(null);
    try {
      return await approveHandshake(session.sessionId, profile.uid);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Approval failed.';
      setError(msg);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [profile, session]);

  const cancel = useCallback(async () => {
    if (!session) return;
    await cancelHandshakeSession(session.sessionId).catch(() => {});
    setSession(null);
    setError(null);
  }, [session]);

  const reset = useCallback(() => {
    setSession(null);
    setError(null);
  }, []);

  const qrPayload = useMemo(() => {
    if (!session) return null;
    return buildHandshakeQRPayload(session.sessionId, session.code);
  }, [session]);

  const isInitiator = Boolean(profile && session && session.initiatorUid === profile.uid);
  const myApproved = Boolean(
    session && (isInitiator ? session.initiatorApproved : session.responderApproved)
  );
  const peerApproved = Boolean(
    session && (isInitiator ? session.responderApproved : session.initiatorApproved)
  );

  return {
    session,
    qrPayload,
    loading,
    error,
    isInitiator,
    myApproved,
    peerApproved,
    startSession,
    joinByQR,
    joinByCode,
    approve,
    cancel,
    reset,
  };
}
