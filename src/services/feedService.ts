import { isSupabaseConfigured, supabase } from './supabase';
import { uploadFileToStorage } from './storageHelper';
import { StellarTierId } from '../constants/stellarTiers';
import { UserProfile } from '../types/models';

export interface SupabaseFeedPost {
  id: string;
  authorUid: string;
  authorName: string;
  authorTitle: string;
  authorCompany: string;
  authorTier: StellarTierId;
  eventTag?: string;
  body: string;
  photoUrl?: string;
  resonatesCount: number;
  resonatedByMe: boolean;
  commentsCount: number;
  createdAt: number;
}

export async function fetchFeedPosts(currentUid?: string): Promise<SupabaseFeedPost[]> {
  if (!isSupabaseConfigured() || !supabase) return [];

  const [{ data: posts }, resonatesRes] = await Promise.all([
    supabase.from('feed_posts').select('*').order('created_at', { ascending: false }).limit(50),
    currentUid
      ? supabase.from('feed_resonates').select('post_id').eq('user_id', currentUid)
      : Promise.resolve({ data: [] as Array<{ post_id: string }> }),
  ]);

  const resonatedSet = new Set((resonatesRes.data ?? []).map((r) => r.post_id));

  return (posts ?? []).map((r) => ({
    id: r.id as string,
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
  }));
}

export async function publishFeedPost(params: {
  author: UserProfile;
  authorTier: StellarTierId;
  body: string;
  eventTag?: string;
  localPhotoUri?: string;
}): Promise<SupabaseFeedPost> {
  if (!isSupabaseConfigured() || !supabase) {
    throw new Error('Supabase is not configured.');
  }

  let photoUrl: string | undefined;
  if (params.localPhotoUri) {
    photoUrl = await uploadFileToStorage(
      params.localPhotoUri,
      `feed/${params.author.uid}_${Date.now()}.jpg`,
      'image/jpeg',
      'shared-photos'
    );
  }

  const now = Date.now();
  const { data, error } = await supabase
    .from('feed_posts')
    .insert({
      author_uid: params.author.uid,
      author_name: params.author.displayName,
      author_title: params.author.title || '',
      author_company: params.author.company || '',
      author_tier: params.authorTier,
      event_tag: params.eventTag?.trim() || null,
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
    authorUid: params.author.uid,
    authorName: params.author.displayName,
    authorTitle: params.author.title || '',
    authorCompany: params.author.company || '',
    authorTier: params.authorTier,
    eventTag: params.eventTag?.trim() || undefined,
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

export function subscribeToFeedPosts(
  currentUid: string | undefined,
  callback: (posts: SupabaseFeedPost[]) => void
): () => void {
  if (!isSupabaseConfigured() || !supabase) return () => {};

  const load = () => {
    fetchFeedPosts(currentUid).then(callback).catch(() => {});
  };
  load();

  const channel = supabase
    .channel('orbit-feed-live')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'feed_posts' }, load)
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}
