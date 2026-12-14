import AsyncStorage from '@react-native-async-storage/async-storage';
import { createRealtimeChannelName, isSupabaseConfigured, supabase } from './supabase';
import {
  AudioMemo,
  Connection,
  ConnectionPriority,
  InspirationQuote,
  PrivateNoteData,
  TimelineEvent,
} from '../types/models';

const CACHE_PREFIX = '@nodework_private_';

function getCacheKey(uid: string, connectionId: string): string {
  return `${CACHE_PREFIX}${uid}_${connectionId}`;
}

function createEmptyPrivateData(connectionId: string): PrivateNoteData {
  return {
    connectionId,
    personalNotes: '',
    inspirationQuotes: {},
    audioMemos: {},
    privateTags: [],
    privateTimeline: {},
    priority: 'normal',
    updatedAt: Date.now(),
  };
}

interface PrivateNoteRow {
  user_id: string;
  connection_id: string;
  personal_notes: string;
  inspiration_quotes: Record<string, InspirationQuote>;
  audio_memos: Record<string, AudioMemo>;
  private_tags: string[];
  private_timeline: Record<string, TimelineEvent>;
  priority: ConnectionPriority;
  updated_at: number;
}

function mapRow(row: PrivateNoteRow): PrivateNoteData {
  return {
    connectionId: row.connection_id,
    personalNotes: row.personal_notes ?? '',
    inspirationQuotes: row.inspiration_quotes ?? {},
    audioMemos: row.audio_memos ?? {},
    privateTags: row.private_tags ?? [],
    privateTimeline: row.private_timeline ?? {},
    priority: row.priority ?? 'normal',
    updatedAt: Number(row.updated_at),
  };
}

async function upsertPrivateData(uid: string, data: PrivateNoteData): Promise<void> {
  await AsyncStorage.setItem(getCacheKey(uid, data.connectionId), JSON.stringify(data)).catch(
    () => {}
  );
  if (!isSupabaseConfigured() || !supabase) return;

  await supabase.from('private_notes').upsert({
    user_id: uid,
    connection_id: data.connectionId,
    personal_notes: data.personalNotes,
    inspiration_quotes: data.inspirationQuotes ?? {},
    audio_memos: data.audioMemos ?? {},
    private_tags: data.privateTags ?? [],
    private_timeline: data.privateTimeline ?? {},
    priority: data.priority ?? 'normal',
    updated_at: Date.now(),
  });
}

export async function getPrivateData(
  uid: string,
  connectionId: string
): Promise<PrivateNoteData> {
  try {
    if (!isSupabaseConfigured() || !supabase) {
      const cached = await AsyncStorage.getItem(getCacheKey(uid, connectionId));
      return cached ? (JSON.parse(cached) as PrivateNoteData) : createEmptyPrivateData(connectionId);
    }

    const { data, error } = await supabase
      .from('private_notes')
      .select('*')
      .eq('user_id', uid)
      .eq('connection_id', connectionId)
      .maybeSingle();

    if (!error && data) {
      const mapped = mapRow(data as PrivateNoteRow);
      await AsyncStorage.setItem(getCacheKey(uid, connectionId), JSON.stringify(mapped));
      return mapped;
    }
    return createEmptyPrivateData(connectionId);
  } catch {
    const cached = await AsyncStorage.getItem(getCacheKey(uid, connectionId));
    return cached ? (JSON.parse(cached) as PrivateNoteData) : createEmptyPrivateData(connectionId);
  }
}

export function subscribeToPrivateData(
  uid: string,
  connectionId: string,
  callback: (data: PrivateNoteData) => void
): () => void {
  if (!isSupabaseConfigured() || !supabase) return () => {};

  const load = () => {
    getPrivateData(uid, connectionId).then(callback).catch(() => {});
  };

  load();

  const channel = supabase
    .channel(createRealtimeChannelName(`private-note-${uid}-${connectionId}`))
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'private_notes',
        filter: `user_id=eq.${uid}`,
      },
      load
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}

export async function savePersonalNotes(
  uid: string,
  connectionId: string,
  personalNotes: string
): Promise<void> {
  const current = await getPrivateData(uid, connectionId);
  await upsertPrivateData(uid, { ...current, personalNotes, updatedAt: Date.now() });
}

export async function addInspirationQuote(
  uid: string,
  connectionId: string,
  text: string,
  context?: string
): Promise<InspirationQuote> {
  const current = await getPrivateData(uid, connectionId);
  const quote: InspirationQuote = {
    id: `quote_${Date.now()}`,
    text: text.trim(),
    context: context?.trim() || '',
    createdAt: Date.now(),
  };
  await upsertPrivateData(uid, {
    ...current,
    inspirationQuotes: { ...(current.inspirationQuotes ?? {}), [quote.id]: quote },
    updatedAt: Date.now(),
  });
  return quote;
}

export async function deleteInspirationQuote(
  uid: string,
  connectionId: string,
  quoteId: string
): Promise<void> {
  const current = await getPrivateData(uid, connectionId);
  const nextQuotes = { ...(current.inspirationQuotes ?? {}) };
  delete nextQuotes[quoteId];
  await upsertPrivateData(uid, { ...current, inspirationQuotes: nextQuotes, updatedAt: Date.now() });
}

export async function saveAudioMemoMetadata(
  uid: string,
  connectionId: string,
  memo: AudioMemo
): Promise<void> {
  const current = await getPrivateData(uid, connectionId);
  await upsertPrivateData(uid, {
    ...current,
    audioMemos: { ...(current.audioMemos ?? {}), [memo.id]: memo },
    updatedAt: Date.now(),
  });
}

export async function deleteAudioMemoMetadata(
  uid: string,
  connectionId: string,
  memoId: string
): Promise<void> {
  const current = await getPrivateData(uid, connectionId);
  const nextMemos = { ...(current.audioMemos ?? {}) };
  delete nextMemos[memoId];
  await upsertPrivateData(uid, { ...current, audioMemos: nextMemos, updatedAt: Date.now() });
}

export async function addPrivateTimelineEvent(
  uid: string,
  connectionId: string,
  event: Omit<TimelineEvent, 'id' | 'isShared' | 'createdAt'>
): Promise<TimelineEvent> {
  const current = await getPrivateData(uid, connectionId);
  const now = Date.now();
  const payload: TimelineEvent = {
    ...event,
    id: `priv_ev_${now}`,
    isShared: false,
    createdAt: now,
  };
  await upsertPrivateData(uid, {
    ...current,
    privateTimeline: { ...(current.privateTimeline ?? {}), [payload.id]: payload },
    updatedAt: now,
  });
  return payload;
}

export async function updatePrivateTags(
  uid: string,
  connectionId: string,
  tags: string[]
): Promise<void> {
  const current = await getPrivateData(uid, connectionId);
  const cleaned = Array.from(new Set(tags.map((t) => t.trim()).filter(Boolean)));
  await upsertPrivateData(uid, { ...current, privateTags: cleaned, updatedAt: Date.now() });
}

export async function updateConnectionPriority(
  uid: string,
  connectionId: string,
  priority: ConnectionPriority
): Promise<void> {
  const current = await getPrivateData(uid, connectionId);
  await upsertPrivateData(uid, { ...current, priority, updatedAt: Date.now() });
}

export function getMergedTimeline(
  connection: Connection,
  privateData?: PrivateNoteData,
  order: 'desc' | 'asc' = 'desc'
): TimelineEvent[] {
  const shared = Object.values(connection.timeline ?? {});
  const priv = Object.values(privateData?.privateTimeline ?? {});
  const merged = [...shared, ...priv];

  return merged.sort((a, b) => (order === 'desc' ? b.date - a.date : a.date - b.date));
}
