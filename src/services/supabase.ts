import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { Platform } from 'react-native';

export const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
export const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';

/**
 * Returns true if the Supabase URL and anon key have been configured in `.env`.
 */
export function isSupabaseConfigured(): boolean {
  return Boolean(
    supabaseUrl &&
      supabaseAnonKey &&
      supabaseUrl.startsWith('https://') &&
      !supabaseUrl.includes('your-project-ref') &&
      !supabaseAnonKey.startsWith('your_')
  );
}

// Backward-compatible alias so any remaining guards work transparently
export const isBackendConfigured = isSupabaseConfigured;

const configured = isSupabaseConfigured();

let channelCounter = 0;

/**
 * Generates a unique Realtime channel topic per subscription instance so
 * multiple mounted tabs or React StrictMode double-effects never reuse an
 * already-subscribed Supabase RealtimeChannel.
 */
export function createRealtimeChannelName(base: string): string {
  channelCounter += 1;
  return `${base}-${Date.now().toString(36)}-${channelCounter}`;
}

export const supabase: SupabaseClient = (
  configured
    ? createClient(supabaseUrl, supabaseAnonKey, {
        auth: {
          storage: Platform.OS === 'web' ? undefined : AsyncStorage,
          autoRefreshToken: true,
          persistSession: true,
          detectSessionInUrl: false,
        },
      })
    : null
) as unknown as SupabaseClient;
