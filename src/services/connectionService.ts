import { isSupabaseConfigured, supabase } from './supabase';
import { uploadFileToStorage } from './storageHelper';
import { mapProfileRow } from './authService';
import {
  Connection,
  FocusNode,
  HandshakeMethod,
  LocationTag,
  PrivateNoteData,
  SharedPhoto,
  TimelineEvent,
  UserProfile,
} from '../types/models';

const MS_PER_DAY = 1000 * 60 * 60 * 24;

interface ConnectionRow {
  id: string;
  participant_a: string;
  participant_b: string;
  handshake_method: HandshakeMethod;
  created_at: number;
  last_interaction_at: number;
  meeting_location?: LocationTag | null;
  meeting_context?: string | null;
  shared_photos?: Record<string, SharedPhoto>;
  shared_tags?: string[];
  timeline?: Record<string, TimelineEvent>;
}

function mapConnectionRow(row: ConnectionRow): Connection {
  return {
    id: row.id,
    participants: { [row.participant_a]: true, [row.participant_b]: true },
    participantIds: [row.participant_a, row.participant_b],
    handshakeMethod: row.handshake_method ?? 'qr',
    createdAt: Number(row.created_at),
    lastInteractionAt: Number(row.last_interaction_at),
    meetingLocation: row.meeting_location ?? undefined,
    meetingContext: row.meeting_context ?? undefined,
    sharedPhotos: row.shared_photos ?? {},
    sharedTags: row.shared_tags ?? [],
    timeline: row.timeline ?? {},
  };
}

/**
 * Computes a 0-100 relationship warmth score for the Focus Network constellation.
 */
export function computeWarmthScore(
  connection: Connection,
  privateData?: PrivateNoteData
): { warmthScore: number; daysSinceLastInteraction: number } {
  const now = Date.now();
  const lastInteraction = connection.lastInteractionAt || connection.createdAt;
  const daysSince = Math.max(0, Math.floor((now - lastInteraction) / MS_PER_DAY));

  let score = Math.max(10, Math.round(100 - (daysSince / 90) * 90));
  const timelineCount = Object.keys(connection.timeline ?? {}).length;
  score = Math.min(100, score + Math.min(15, timelineCount * 3));

  if (privateData?.priority === 'high') {
    score = Math.min(100, score + 10);
  } else if (privateData?.priority === 'low') {
    score = Math.max(5, score - 10);
  }

  return { warmthScore: score, daysSinceLastInteraction: daysSince };
}

/**
 * Selects the top 7-8 contacts to orbit the user in the Focus Network home screen.
 */
export function selectFocusNetworkNodes(nodes: FocusNode[], maxNodes = 8): FocusNode[] {
  return [...nodes]
    .sort((a, b) => {
      if (a.isPinnedToFocus !== b.isPinnedToFocus) {
        return a.isPinnedToFocus ? -1 : 1;
      }
      if (b.warmthScore !== a.warmthScore) {
        return b.warmthScore - a.warmthScore;
      }
      return b.connection.lastInteractionAt - a.connection.lastInteractionAt;
    })
    .slice(0, maxNodes);
}

async function fetchUserFocusNodes(uid: string): Promise<FocusNode[]> {
  if (!isSupabaseConfigured() || !supabase) return [];

  const [connRes, pinsRes, privRes] = await Promise.all([
    supabase
      .from('connections')
      .select('*')
      .or(`participant_a.eq.${uid},participant_b.eq.${uid}`),
    supabase.from('focus_pins').select('connection_id').eq('user_id', uid),
    supabase.from('private_notes').select('*').eq('user_id', uid),
  ]);

  const rows = (connRes.data ?? []) as ConnectionRow[];
  if (rows.length === 0) return [];

  const pinnedSet = new Set((pinsRes.data ?? []).map((p: { connection_id: string }) => p.connection_id));
  const privateMap: Record<string, PrivateNoteData> = {};
  for (const r of (privRes.data ?? []) as Array<{
    connection_id: string;
    personal_notes: string;
    inspiration_quotes: PrivateNoteData['inspirationQuotes'];
    audio_memos: PrivateNoteData['audioMemos'];
    private_tags: string[];
    private_timeline: PrivateNoteData['privateTimeline'];
    priority: PrivateNoteData['priority'];
    updated_at: number;
  }>) {
    privateMap[r.connection_id] = {
      connectionId: r.connection_id,
      personalNotes: r.personal_notes ?? '',
      inspirationQuotes: r.inspiration_quotes ?? {},
      audioMemos: r.audio_memos ?? {},
      privateTags: r.private_tags ?? [],
      privateTimeline: r.private_timeline ?? {},
      priority: r.priority ?? 'normal',
      updatedAt: Number(r.updated_at),
    };
  }

  const peerUids = Array.from(
    new Set(
      rows.map((r) => (r.participant_a === uid ? r.participant_b : r.participant_a))
    )
  );

  const { data: profilesData } = await supabase
    .from('profiles')
    .select('*')
    .in('uid', peerUids);

  const profileMap: Record<string, UserProfile> = {};
  for (const p of (profilesData ?? []) as Parameters<typeof mapProfileRow>[0][]) {
    profileMap[p.uid] = mapProfileRow(p);
  }

  const result: FocusNode[] = [];
  for (const row of rows) {
    const connection = mapConnectionRow(row);
    const peerUid = row.participant_a === uid ? row.participant_b : row.participant_a;
    const peer = profileMap[peerUid];
    if (!peer) continue;

    const privateData = privateMap[connection.id];
    const { warmthScore, daysSinceLastInteraction } = computeWarmthScore(connection, privateData);

    result.push({
      connectionId: connection.id,
      connection,
      peer,
      privateData,
      warmthScore,
      daysSinceLastInteraction,
      isPinnedToFocus: pinnedSet.has(connection.id),
    });
  }

  return result;
}

/**
 * Subscribes in real time (via Supabase Realtime) to all connections belonging to `uid`.
 */
export function subscribeToUserConnections(
  uid: string,
  callback: (nodes: FocusNode[]) => void
): () => void {
  if (!isSupabaseConfigured() || !supabase) {
    return () => {};
  }

  const reload = () => {
    fetchUserFocusNodes(uid)
      .then(callback)
      .catch(() => {});
  };

  reload();

  const channel = supabase
    .channel(`user-connections-${uid}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'connections' }, reload)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'private_notes', filter: `user_id=eq.${uid}` },
      reload
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'focus_pins', filter: `user_id=eq.${uid}` },
      reload
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}

export async function getConnectionById(connectionId: string): Promise<Connection | null> {
  if (!isSupabaseConfigured() || !supabase) return null;
  const { data } = await supabase
    .from('connections')
    .select('*')
    .eq('id', connectionId)
    .maybeSingle();
  return data ? mapConnectionRow(data as ConnectionRow) : null;
}

export async function toggleFocusPin(
  uid: string,
  connectionId: string,
  isPinned: boolean
): Promise<void> {
  if (!isSupabaseConfigured() || !supabase) return;
  if (isPinned) {
    await supabase
      .from('focus_pins')
      .upsert({ user_id: uid, connection_id: connectionId, pinned_at: Date.now() });
  } else {
    await supabase
      .from('focus_pins')
      .delete()
      .eq('user_id', uid)
      .eq('connection_id', connectionId);
  }
}

export async function uploadSharedPhoto(
  connectionId: string,
  localUri: string,
  uploadedBy: string,
  caption?: string
): Promise<SharedPhoto> {
  const photoId = `photo_${Date.now()}`;
  const downloadUrl = await uploadFileToStorage(
    localUri,
    `${connectionId}/${photoId}.jpg`,
    'image/jpeg',
    'shared-photos'
  );

  const photo: SharedPhoto = {
    id: photoId,
    url: downloadUrl,
    caption: caption?.trim() || '',
    uploadedBy,
    createdAt: Date.now(),
  };

  if (isSupabaseConfigured() && supabase) {
    const existing = await getConnectionById(connectionId);
    const nextPhotos = { ...(existing?.sharedPhotos ?? {}), [photoId]: photo };
    await supabase
      .from('connections')
      .update({ shared_photos: nextPhotos, last_interaction_at: Date.now() })
      .eq('id', connectionId);
  }

  return photo;
}

export async function addSharedTimelineEvent(
  connectionId: string,
  event: Omit<TimelineEvent, 'id' | 'isShared' | 'createdAt'>
): Promise<TimelineEvent> {
  const now = Date.now();
  const eventId = `ev_${now}`;
  const payload: TimelineEvent = {
    ...event,
    id: eventId,
    isShared: true,
    createdAt: now,
  };

  if (isSupabaseConfigured() && supabase) {
    const existing = await getConnectionById(connectionId);
    const nextTimeline = { ...(existing?.timeline ?? {}), [eventId]: payload };
    await supabase
      .from('connections')
      .update({
        timeline: nextTimeline,
        last_interaction_at: Math.max(now, event.date),
      })
      .eq('id', connectionId);
  }

  return payload;
}

export async function updateSharedTags(connectionId: string, tags: string[]): Promise<void> {
  if (!isSupabaseConfigured() || !supabase) return;
  const cleaned = Array.from(new Set(tags.map((t) => t.trim()).filter(Boolean)));
  await supabase.from('connections').update({ shared_tags: cleaned }).eq('id', connectionId);
}

export async function updateMeetingInfo(
  connectionId: string,
  updates: { meetingContext?: string; meetingLocation?: LocationTag }
): Promise<void> {
  if (!isSupabaseConfigured() || !supabase) return;
  const patch: Record<string, unknown> = {};
  if (updates.meetingContext !== undefined) patch.meeting_context = updates.meetingContext;
  if (updates.meetingLocation !== undefined) patch.meeting_location = updates.meetingLocation;
  await supabase.from('connections').update(patch).eq('id', connectionId);
}

export async function removeConnection(
  connectionId: string,
  _uidA: string,
  _uidB: string
): Promise<void> {
  if (!isSupabaseConfigured() || !supabase) return;
  await supabase.from('connections').delete().eq('id', connectionId);
}
