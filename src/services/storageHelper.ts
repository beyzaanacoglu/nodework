import { File } from 'expo-file-system';
import { isSupabaseConfigured, supabase } from './supabase';

export type StorageBucket = 'avatars' | 'shared-photos' | 'private-audio-memos';

/**
 * Uploads a local React Native file URI (file://...) to a Supabase Storage bucket.
 * For public buckets (`avatars`, `shared-photos`), returns the public URL.
 * For private buckets (`private-audio-memos`), returns a 7-day signed URL.
 */
export async function uploadFileToStorage(
  localUri: string,
  storagePath: string,
  contentType = 'application/octet-stream',
  bucket?: StorageBucket
): Promise<string> {
  if (!isSupabaseConfigured() || !supabase) {
    return localUri;
  }

  const resolvedBucket: StorageBucket =
    bucket ??
    (storagePath.includes('audio_memos')
      ? 'private-audio-memos'
      : storagePath.includes('avatar')
        ? 'avatars'
        : 'shared-photos');

  // Normalize path so first segment is uid for RLS folder policies
  const cleanPath = storagePath.replace(/^users\//, '').replace(/^connections\//, '');

  let uploadBody: ArrayBuffer | Blob;
  try {
    const file = new File(localUri);
    uploadBody = await file.arrayBuffer();
  } catch {
    const response = await fetch(localUri);
    uploadBody = await response.blob();
  }

  const { error } = await supabase.storage.from(resolvedBucket).upload(cleanPath, uploadBody, {
    contentType,
    upsert: true,
  });

  if (error) {
    throw new Error(error.message);
  }

  if (resolvedBucket === 'private-audio-memos') {
    const { data, error: signError } = await supabase.storage
      .from(resolvedBucket)
      .createSignedUrl(cleanPath, 60 * 60 * 24 * 7);
    if (signError || !data?.signedUrl) {
      throw new Error(signError?.message ?? 'Could not sign private audio URL.');
    }
    return data.signedUrl;
  }

  const { data } = supabase.storage.from(resolvedBucket).getPublicUrl(cleanPath);
  return data.publicUrl;
}

/**
 * Safely deletes a file from Supabase Storage.
 */
export async function deleteStorageFile(
  storagePath: string,
  bucket: StorageBucket = 'private-audio-memos'
): Promise<void> {
  if (!isSupabaseConfigured() || !supabase) return;
  try {
    const cleanPath = storagePath.replace(/^users\//, '').replace(/^connections\//, '');
    await supabase.storage.from(bucket).remove([cleanPath]);
  } catch {
    // Ignore if already deleted
  }
}
