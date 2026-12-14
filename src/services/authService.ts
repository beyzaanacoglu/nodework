import { User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from './supabase';
import { uploadFileToStorage } from './storageHelper';
import { UserProfile } from '../types/models';

export interface SignUpPayload {
  email: string;
  password: string;
  displayName: string;
  title?: string;
  company?: string;
  linkedinUrl?: string;
}

interface ProfileRow {
  uid: string;
  email: string;
  display_name: string;
  photo_url?: string;
  title?: string;
  company?: string;
  bio?: string;
  phone?: string;
  linkedin_url?: string;
  created_at: number;
  updated_at: number;
}

export function mapProfileRow(row: ProfileRow): UserProfile {
  return {
    uid: row.uid,
    email: row.email,
    displayName: row.display_name,
    photoUrl: row.photo_url || undefined,
    title: row.title || '',
    company: row.company || '',
    bio: row.bio || '',
    phone: row.phone || '',
    linkedinUrl: row.linkedin_url || '',
    createdAt: Number(row.created_at),
    updatedAt: Number(row.updated_at),
  };
}

export async function signUp(payload: SignUpPayload): Promise<UserProfile> {
  if (!isSupabaseConfigured() || !supabase) {
    throw new Error('Supabase is not configured in .env yet.');
  }

  const { data, error } = await supabase.auth.signUp({
    email: payload.email.trim().toLowerCase(),
    password: payload.password,
    options: {
      data: {
        display_name: payload.displayName.normalize('NFC').trim(),
      },
    },
  });

  if (error || !data.user) {
    throw new Error(error?.message ?? 'Sign up failed.');
  }

  const now = Date.now();
  const row: ProfileRow = {
    uid: data.user.id,
    email: payload.email.trim().toLowerCase(),
    display_name: payload.displayName.normalize('NFC').trim(),
    photo_url: '',
    title: payload.title?.normalize('NFC').trim() || '',
    company: payload.company?.normalize('NFC').trim() || '',
    bio: '',
    phone: '',
    linkedin_url: payload.linkedinUrl?.normalize('NFC').trim() || '',
    created_at: now,
    updated_at: now,
  };

  const { error: profileError } = await supabase.from('profiles').upsert(row);
  if (profileError) {
    throw new Error(profileError.message);
  }

  return mapProfileRow(row);
}

export async function signIn(email: string, password: string): Promise<UserProfile | null> {
  if (!isSupabaseConfigured() || !supabase) {
    throw new Error('Supabase is not configured in .env yet.');
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password,
  });

  if (error || !data.user) {
    throw new Error(error?.message ?? 'Sign in failed.');
  }

  return getUserProfile(data.user.id);
}

export async function signOut(): Promise<void> {
  if (!isSupabaseConfigured() || !supabase) return;
  await supabase.auth.signOut();
}

export async function resetPassword(email: string): Promise<void> {
  if (!isSupabaseConfigured() || !supabase) return;
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase());
  if (error) throw new Error(error.message);
}

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  if (!isSupabaseConfigured() || !supabase) return null;
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('uid', uid)
    .maybeSingle();

  if (error || !data) return null;
  return mapProfileRow(data as ProfileRow);
}

export async function updateUserProfile(
  uid: string,
  updates: Partial<Omit<UserProfile, 'uid' | 'email' | 'createdAt'>>
): Promise<void> {
  if (!isSupabaseConfigured() || !supabase) return;

  const patch: Record<string, unknown> = { updated_at: Date.now() };
  if (updates.displayName !== undefined) patch.display_name = updates.displayName.normalize('NFC').trim();
  if (updates.photoUrl !== undefined) patch.photo_url = updates.photoUrl;
  if (updates.title !== undefined) patch.title = updates.title.normalize('NFC').trim();
  if (updates.company !== undefined) patch.company = updates.company.normalize('NFC').trim();
  if (updates.bio !== undefined) patch.bio = updates.bio.normalize('NFC').trim();
  if (updates.phone !== undefined) patch.phone = updates.phone.normalize('NFC').trim();
  if (updates.linkedinUrl !== undefined) patch.linkedin_url = updates.linkedinUrl.normalize('NFC').trim();

  const { error } = await supabase.from('profiles').update(patch).eq('uid', uid);
  if (error) throw new Error(error.message);
}

export async function uploadUserAvatar(uid: string, localImageUri: string): Promise<string> {
  const fileName = `${uid}/avatar_${Date.now()}.jpg`;
  const downloadUrl = await uploadFileToStorage(localImageUri, fileName, 'image/jpeg', 'avatars');
  await updateUserProfile(uid, { photoUrl: downloadUrl });
  return downloadUrl;
}

export function subscribeToAuthState(callback: (user: User | null) => void): () => void {
  if (!isSupabaseConfigured() || !supabase) {
    callback(null);
    return () => {};
  }

  supabase.auth
    .getSession()
    .then(({ data }) => {
      callback(data.session?.user ?? null);
    })
    .catch(() => callback(null));

  const { data } = supabase.auth.onAuthStateChange((_event, session) => {
    callback(session?.user ?? null);
  });

  return () => {
    data.subscription.unsubscribe();
  };
}
