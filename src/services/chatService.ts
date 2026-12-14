import { createRealtimeChannelName, isSupabaseConfigured, supabase } from './supabase';
import { uploadFileToStorage } from './storageHelper';

export interface VerifiedContactPayload {
  fullName: string;
  title?: string;
  company?: string;
  phone?: string;
  email: string;
  linkedinUrl?: string;
  eventMetContext: string;
}

export interface DirectMessageRecord {
  id: string;
  connectionId: string;
  senderUid: string;
  text?: string;
  photoUrl?: string;
  contactPayload?: VerifiedContactPayload;
  createdAt: number;
}

export async function sendDirectMessage(params: {
  connectionId: string;
  senderUid: string;
  text?: string;
  localPhotoUri?: string;
  contactPayload?: VerifiedContactPayload;
}): Promise<DirectMessageRecord> {
  if (!isSupabaseConfigured() || !supabase) {
    throw new Error('Supabase is not configured.');
  }

  let photoUrl: string | undefined;
  if (params.localPhotoUri) {
    photoUrl = await uploadFileToStorage(
      params.localPhotoUri,
      `chat/${params.connectionId}_${Date.now()}.jpg`,
      'image/jpeg',
      'shared-photos'
    );
  }

  const now = Date.now();
  const { data, error } = await supabase
    .from('direct_messages')
    .insert({
      connection_id: params.connectionId,
      sender_uid: params.senderUid,
      text_body: params.text?.trim() || null,
      photo_url: photoUrl ?? null,
      contact_payload: params.contactPayload ?? null,
      created_at: now,
    })
    .select()
    .single();

  if (error || !data) throw new Error(error?.message ?? 'Failed to send message.');

  return {
    id: data.id as string,
    connectionId: params.connectionId,
    senderUid: params.senderUid,
    text: params.text?.trim() || undefined,
    photoUrl,
    contactPayload: params.contactPayload,
    createdAt: now,
  };
}

export function subscribeToDirectMessages(
  connectionId: string,
  callback: (messages: DirectMessageRecord[]) => void
): () => void {
  if (!isSupabaseConfigured() || !supabase) return () => {};

  const load = () => {
    supabase
      .from('direct_messages')
      .select('*')
      .eq('connection_id', connectionId)
      .order('created_at', { ascending: true })
      .then(({ data }) => {
        const mapped: DirectMessageRecord[] = (data ?? []).map((r) => ({
          id: r.id as string,
          connectionId: r.connection_id as string,
          senderUid: r.sender_uid as string,
          text: (r.text_body as string) || undefined,
          photoUrl: (r.photo_url as string) || undefined,
          contactPayload: (r.contact_payload as VerifiedContactPayload) || undefined,
          createdAt: Number(r.created_at),
        }));
        callback(mapped);
      });
  };

  load();

  const channel = supabase
    .channel(createRealtimeChannelName(`dm-${connectionId}`))
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'direct_messages',
        filter: `connection_id=eq.${connectionId}`,
      },
      load
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}
