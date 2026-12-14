import { createRealtimeChannelName, isSupabaseConfigured, supabase } from './supabase';
import { captureCurrentLocationTag } from './locationService';
import {
  HandshakeMethod,
  HandshakeSession,
  HandshakeStatus,
  LocationTag,
  TimelineEvent,
  UserProfile,
} from '../types/models';

const HANDSHAKE_TTL_MS = 5 * 60 * 1000; // 5 minutes

interface HandshakeRow {
  session_id: string;
  code: string;
  method: HandshakeMethod;
  initiator_uid: string;
  initiator_name: string;
  initiator_photo_url?: string;
  responder_uid?: string | null;
  responder_name?: string | null;
  responder_photo_url?: string | null;
  initiator_approved: boolean;
  responder_approved: boolean;
  status: HandshakeStatus;
  connection_id?: string | null;
  meeting_location?: LocationTag | null;
  meeting_context?: string | null;
  created_at: number;
  expires_at: number;
}

function mapHandshakeRow(r: HandshakeRow): HandshakeSession {
  return {
    sessionId: r.session_id,
    code: r.code,
    method: r.method,
    initiatorUid: r.initiator_uid,
    initiatorName: r.initiator_name,
    initiatorPhotoUrl: r.initiator_photo_url || '',
    responderUid: r.responder_uid || undefined,
    responderName: r.responder_name || undefined,
    responderPhotoUrl: r.responder_photo_url || undefined,
    initiatorApproved: r.initiator_approved,
    responderApproved: r.responder_approved,
    status: r.status,
    connectionId: r.connection_id || undefined,
    meetingLocation: r.meeting_location || undefined,
    meetingContext: r.meeting_context || '',
    createdAt: Number(r.created_at),
    expiresAt: Number(r.expires_at),
  };
}

function generateSixDigitCode(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

export function buildConnectionId(uidA: string, uidB: string): string {
  return [uidA, uidB].sort().join('_');
}

export function buildHandshakeQRPayload(sessionId: string, code: string): string {
  return `nodework://handshake?sessionId=${encodeURIComponent(sessionId)}&code=${encodeURIComponent(code)}`;
}

export function parseHandshakeQRPayload(
  rawData: string
): { sessionId: string; code: string } | null {
  try {
    if (!rawData.startsWith('nodework://handshake')) return null;
    const queryPart = rawData.split('?')[1];
    if (!queryPart) return null;
    const params = new URLSearchParams(queryPart);
    const sessionId = params.get('sessionId');
    const code = params.get('code');
    if (!sessionId || !code) return null;
    return { sessionId, code };
  } catch {
    return null;
  }
}

export async function createHandshakeSession(
  initiator: UserProfile,
  method: HandshakeMethod = 'qr',
  meetingContext?: string
): Promise<HandshakeSession> {
  if (!isSupabaseConfigured() || !supabase) {
    throw new Error('Supabase is not configured in .env yet.');
  }

  const now = Date.now();
  const code = generateSixDigitCode();
  const meetingLocation = await captureCurrentLocationTag();

  const { data, error } = await supabase
    .from('handshake_sessions')
    .insert({
      code,
      method,
      initiator_uid: initiator.uid,
      initiator_name: initiator.displayName,
      initiator_photo_url: initiator.photoUrl || '',
      initiator_approved: false,
      responder_approved: false,
      status: 'waiting',
      meeting_location: meetingLocation ?? null,
      meeting_context: meetingContext?.trim() || '',
      created_at: now,
      expires_at: now + HANDSHAKE_TTL_MS,
    })
    .select()
    .single();

  if (error || !data) {
    throw new Error(error?.message ?? 'Could not create handshake session.');
  }

  return mapHandshakeRow(data as HandshakeRow);
}

export async function joinHandshakeBySessionId(
  sessionId: string,
  responder: UserProfile
): Promise<HandshakeSession> {
  if (!isSupabaseConfigured() || !supabase) {
    throw new Error('Supabase is not configured.');
  }
  const { data } = await supabase
    .from('handshake_sessions')
    .select('*')
    .eq('session_id', sessionId)
    .maybeSingle();

  if (!data) throw new Error('Connection session not found.');
  return attachResponderToSession(mapHandshakeRow(data as HandshakeRow), responder);
}

export async function joinHandshakeByCode(
  code: string,
  responder: UserProfile
): Promise<HandshakeSession> {
  if (!isSupabaseConfigured() || !supabase) {
    throw new Error('Supabase is not configured.');
  }

  const cleanedCode = code.replace(/\D/g, '').trim();
  if (cleanedCode.length !== 6) {
    throw new Error('Please enter a valid 6-digit code.');
  }

  const { data } = await supabase
    .from('handshake_sessions')
    .select('*')
    .eq('code', cleanedCode)
    .eq('status', 'waiting')
    .gt('expires_at', Date.now())
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!data) {
    throw new Error('No active session found for this 6-digit code.');
  }

  return attachResponderToSession(mapHandshakeRow(data as HandshakeRow), responder);
}

async function attachResponderToSession(
  session: HandshakeSession,
  responder: UserProfile
): Promise<HandshakeSession> {
  if (session.expiresAt < Date.now() || session.status === 'expired') {
    throw new Error('This handshake session has expired.');
  }
  if (session.status === 'cancelled' || session.status === 'completed') {
    throw new Error('This handshake session is no longer active.');
  }
  if (session.initiatorUid === responder.uid) {
    throw new Error('You cannot connect with yourself.');
  }
  if (session.responderUid && session.responderUid !== responder.uid) {
    throw new Error('Another user has already joined this handshake session.');
  }

  let meetingLocation = session.meetingLocation;
  if (!meetingLocation) {
    meetingLocation = await captureCurrentLocationTag();
  }

  const { data, error } = await supabase
    .from('handshake_sessions')
    .update({
      responder_uid: responder.uid,
      responder_name: responder.displayName,
      responder_photo_url: responder.photoUrl || '',
      status: 'matched',
      ...(meetingLocation ? { meeting_location: meetingLocation } : {}),
    })
    .eq('session_id', session.sessionId)
    .select()
    .single();

  if (error || !data) throw new Error(error?.message ?? 'Failed to join session.');
  return mapHandshakeRow(data as HandshakeRow);
}

export async function approveHandshake(
  sessionId: string,
  currentUid: string
): Promise<{ completed: boolean; connectionId?: string }> {
  if (!isSupabaseConfigured() || !supabase) {
    throw new Error('Supabase is not configured.');
  }

  const { data: raw } = await supabase
    .from('handshake_sessions')
    .select('*')
    .eq('session_id', sessionId)
    .maybeSingle();

  if (!raw) throw new Error('Handshake session not found.');
  const session = mapHandshakeRow(raw as HandshakeRow);

  if (session.status === 'completed' && session.connectionId) {
    return { completed: true, connectionId: session.connectionId };
  }

  const isInitiator = session.initiatorUid === currentUid;
  const isResponder = session.responderUid === currentUid;
  if (!isInitiator && !isResponder) {
    throw new Error('You are not a participant in this handshake session.');
  }

  const { data: updatedRaw, error } = await supabase
    .from('handshake_sessions')
    .update(isInitiator ? { initiator_approved: true } : { responder_approved: true })
    .eq('session_id', sessionId)
    .select()
    .single();

  if (error || !updatedRaw) throw new Error(error?.message ?? 'Approval failed.');
  const updated = mapHandshakeRow(updatedRaw as HandshakeRow);

  if (updated.initiatorApproved && updated.responderApproved && updated.responderUid) {
    const connectionId = await finalizeConnection(updated);
    return { completed: true, connectionId };
  }

  return { completed: false };
}

async function finalizeConnection(session: HandshakeSession): Promise<string> {
  const [participantA, participantB] = [session.initiatorUid, session.responderUid!].sort();
  const connectionId = buildConnectionId(participantA, participantB);
  const now = Date.now();

  const { data: existing } = await supabase
    .from('connections')
    .select('id')
    .eq('id', connectionId)
    .maybeSingle();

  if (!existing) {
    const initialEventId = `met_${now}`;
    const locationLabel = session.meetingLocation?.formattedAddress;
    const initialTimelineEvent: TimelineEvent = {
      id: initialEventId,
      type: 'met',
      title: session.meetingContext
        ? `Met — ${session.meetingContext}`
        : locationLabel
          ? `Met at ${locationLabel}`
          : 'Connected on Nodework',
      description: `Authentic mutual connection via ${session.method.toUpperCase()}.`,
      date: now,
      locationName: locationLabel,
      createdBy: session.initiatorUid,
      isShared: true,
      createdAt: now,
    };

    await supabase.from('connections').insert({
      id: connectionId,
      participant_a: participantA,
      participant_b: participantB,
      handshake_method: session.method,
      created_at: now,
      last_interaction_at: now,
      meeting_location: session.meetingLocation ?? null,
      meeting_context: session.meetingContext || '',
      shared_photos: {},
      shared_tags: [],
      timeline: { [initialEventId]: initialTimelineEvent },
    });
  }

  await supabase
    .from('handshake_sessions')
    .update({ status: 'completed', connection_id: connectionId })
    .eq('session_id', session.sessionId);

  return connectionId;
}

export async function cancelHandshakeSession(sessionId: string): Promise<void> {
  if (!isSupabaseConfigured() || !supabase) return;
  await supabase
    .from('handshake_sessions')
    .update({ status: 'cancelled' })
    .eq('session_id', sessionId);
}

export function subscribeToHandshakeSession(
  sessionId: string,
  callback: (session: HandshakeSession | null) => void
): () => void {
  if (!isSupabaseConfigured() || !supabase) return () => {};

  const load = () => {
    supabase
      .from('handshake_sessions')
      .select('*')
      .eq('session_id', sessionId)
      .maybeSingle()
      .then(({ data }) => {
        callback(data ? mapHandshakeRow(data as HandshakeRow) : null);
      });
  };

  load();

  const channel = supabase
    .channel(createRealtimeChannelName(`handshake-${sessionId}`))
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'handshake_sessions',
        filter: `session_id=eq.${sessionId}`,
      },
      load
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}
