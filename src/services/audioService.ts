import {
  AudioModule,
  createAudioPlayer,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
} from 'expo-audio';
import { deleteStorageFile, uploadFileToStorage } from './storageHelper';
import { deleteAudioMemoMetadata, saveAudioMemoMetadata } from './privateDataService';
import { AudioMemo } from '../types/models';

export const MAX_AUDIO_MEMO_DURATION_MS = 15_000; // 15 seconds quick voice memo

/**
 * Requests microphone permission just-in-time and configures audio session for recording.
 */
export async function prepareAudioRecordingSession(): Promise<boolean> {
  const { granted } = await requestRecordingPermissionsAsync();
  if (!granted) return false;

  await setAudioModeAsync({
    allowsRecording: true,
    playsInSilentMode: true,
  });

  return true;
}

/**
 * Switches audio session back to playback mode after recording finishes.
 */
export async function restoreAudioPlaybackSession(): Promise<void> {
  await setAudioModeAsync({
    allowsRecording: false,
    playsInSilentMode: true,
  });
}

/**
 * Uploads a recorded private voice memo to the user's strictly private Firebase Storage path
 * and saves its metadata under `users/{uid}/private_notes/{connectionId}/audioMemos`.
 */
export async function uploadPrivateAudioMemo(params: {
  uid: string;
  connectionId: string;
  localUri: string;
  durationMs: number;
  label?: string;
}): Promise<AudioMemo> {
  const memoId = `memo_${Date.now()}`;
  const storagePath = `users/${params.uid}/audio_memos/${params.connectionId}/${memoId}.m4a`;

  const storageUrl = await uploadFileToStorage(params.localUri, storagePath, 'audio/m4a');

  const memo: AudioMemo = {
    id: memoId,
    connectionId: params.connectionId,
    storageUrl,
    localUri: params.localUri,
    durationMs: Math.min(params.durationMs, MAX_AUDIO_MEMO_DURATION_MS),
    label: params.label?.trim() || 'Quick voice memo',
    createdAt: Date.now(),
  };

  await saveAudioMemoMetadata(params.uid, params.connectionId, memo);
  return memo;
}

/**
 * Deletes a private voice memo from both Firebase Storage and Realtime Database.
 */
export async function deletePrivateAudioMemo(
  uid: string,
  connectionId: string,
  memo: AudioMemo
): Promise<void> {
  await deleteAudioMemoMetadata(uid, connectionId, memo.id);
  if (memo.storageUrl) {
    await deleteStorageFile(`users/${uid}/audio_memos/${connectionId}/${memo.id}.m4a`);
  }
}

/**
 * Creates a standalone AudioPlayer instance for playing a voice memo URL or local URI.
 * Caller is responsible for calling `player.remove()` when finished.
 */
export function createVoiceMemoPlayer(uri: string) {
  return createAudioPlayer({ uri });
}

export { AudioModule };
