import { createRealtimeChannelName, isSupabaseConfigured, supabase } from './supabase';
import { uploadFileToStorage } from './storageHelper';
import { StellarTierId } from '../constants/stellarTiers';
import { EventFeedPost, NodeworkEvent, UserProfile } from '../types/models';
import { isEventFeedActive } from '../utils/eventLifecycle';

export interface EventFeedFetchResult {
  isAttendee: boolean;
  posts: EventFeedPost[];
}

export async function fetchEventFeedPosts(
  eventId: string,
  currentUid?: string
): Promise<EventFeedFetchResult> {
  if (!isSupabaseConfigured() || !supabase || !eventId || !currentUid) {
    return { isAttendee: false, posts: [] };
  }

  // Defense-in-depth participant verification alongside Supabase RLS
  const { data: checkInRow } = await supabase
    .from('event_checkins')
    .select('uid')
    .eq('event_id', eventId)
    .eq('uid', currentUid)
    .maybeSingle();

  if (!checkInRow) {
    return { isAttendee: false, posts: [] };
  }

  const [{ data: posts }, resonatesRes] = await Promise.all([
    supabase
      .from('feed_posts')
      .select('*')
      .eq('event_id', eventId)
      .order('created_at', { ascending: false })
      .limit(100),
    supabase.from('feed_resonates').select('post_id').eq('user_id', currentUid),
  ]);

  const resonatedSet = new Set((resonatesRes.data ?? []).map((r) => r.post_id as string));

  return {
    isAttendee: true,
    posts: (posts ?? []).map((r) => ({
      id: r.id as string,
      eventId: r.event_id as string,
      authorUid: r.author_uid as string,
      authorName: r.author_name as string,
      authorTitle: (r.author_title as string) || '',
      authorCompany: (r.author_company as string) || '',
      authorTier: (r.author_tier as StellarTierId) || 'red_dwarf',
      eventTag: (r.event_tag as string) || undefined,
      body: r.body as string,
      photoUrl: (r.photo_url as string) || undefined,
      resonatesCount: Number(r.resonates_count ?? 0),
      resonatedByMe: resonatedSet.has(r.id as string),
      commentsCount: Number(r.comments_count ?? 0),
      createdAt: Number(r.created_at),
    })),
  };
}

export async function publishFeedPost(params: {
  event: NodeworkEvent;
  author: UserProfile;
  authorTier: StellarTierId;
  body: string;
  localPhotoUri?: string;
}): Promise<EventFeedPost> {
  if (!isSupabaseConfigured() || !supabase) {
    throw new Error('Supabase is not configured.');
  }

  if (!isEventFeedActive(params.event)) {
    throw new Error('Event Orbit Concluded. Posting is locked in read-only archive mode.');
  }

  const { data: checkInRow } = await supabase
    .from('event_checkins')
    .select('uid')
    .eq('event_id', params.event.id)
    .eq('uid', params.author.uid)
    .maybeSingle();

  if (!checkInRow) {
    throw new Error('Only verified attendees checked into this event can post.');
  }

  let photoUrl: string | undefined;
  if (params.localPhotoUri) {
    photoUrl = await uploadFileToStorage(
      params.localPhotoUri,
      `feed/${params.event.id}/${params.author.uid}_${Date.now()}.jpg`,
      'image/jpeg',
      'shared-photos'
    );
  }

  const now = Date.now();
  const { data, error } = await supabase
    .from('feed_posts')
    .insert({
      event_id: params.event.id,
      author_uid: params.author.uid,
      author_name: params.author.displayName,
      author_title: params.author.title || '',
      author_company: params.author.company || '',
      author_tier: params.authorTier,
      event_tag: params.event.name,
      body: params.body.trim(),
      photo_url: photoUrl ?? null,
      resonates_count: 1,
      comments_count: 0,
      created_at: now,
    })
    .select()
    .single();

  if (error || !data) throw new Error(error?.message ?? 'Could not publish update.');

  await supabase.from('feed_resonates').upsert({
    post_id: data.id,
    user_id: params.author.uid,
  });

  return {
    id: data.id as string,
    eventId: params.event.id,
    authorUid: params.author.uid,
    authorName: params.author.displayName,
    authorTitle: params.author.title || '',
    authorCompany: params.author.company || '',
    authorTier: params.authorTier,
    eventTag: params.event.name,
    body: params.body.trim(),
    photoUrl,
    resonatesCount: 1,
    resonatedByMe: true,
    commentsCount: 0,
    createdAt: now,
  };
}

export async function toggleFeedResonate(
  postId: string,
  userId: string,
  currentlyResonated: boolean,
  currentCount: number
): Promise<void> {
  if (!isSupabaseConfigured() || !supabase) return;

  if (currentlyResonated) {
    await supabase
      .from('feed_resonates')
      .delete()
      .eq('post_id', postId)
      .eq('user_id', userId);
    await supabase
      .from('feed_posts')
      .update({ resonates_count: Math.max(0, currentCount - 1) })
      .eq('id', postId);
  } else {
    await supabase.from('feed_resonates').upsert({ post_id: postId, user_id: userId });
    await supabase
      .from('feed_posts')
      .update({ resonates_count: currentCount + 1 })
      .eq('id', postId);
  }
}

export function subscribeToEventFeedPosts(
  eventId: string,
  currentUid: string | undefined,
  callback: (result: EventFeedFetchResult) => void
): () => void {
  if (!isSupabaseConfigured() || !supabase || !eventId) return () => {};

  const load = () => {
    fetchEventFeedPosts(eventId, currentUid).then(callback).catch(() => {});
  };
  load();

  const channel = supabase
    .channel(createRealtimeChannelName(`orbit-feed-${eventId}`))
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'feed_posts', filter: `event_id=eq.${eventId}` },
      load
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}
