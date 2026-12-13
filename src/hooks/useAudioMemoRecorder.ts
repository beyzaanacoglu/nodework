import { useCallback, useEffect, useRef, useState } from 'react';
import { RecordingPresets, useAudioRecorder } from 'expo-audio';
import {
  createVoiceMemoPlayer,
  MAX_AUDIO_MEMO_DURATION_MS,
  prepareAudioRecordingSession,
  restoreAudioPlaybackSession,
  uploadPrivateAudioMemo,
} from '../services/audioService';
import { AudioMemo } from '../types/models';

/**
 * Hook for recording quick 10-15 second private audio memos using Expo SDK 58 `expo-audio`,
 * automatically enforcing the 15-second max duration and uploading to the user's private Storage path.
 */
export function useAudioMemoRecorder() {
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const [isRecording, setIsRecording] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [playingMemoId, setPlayingMemoId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const startedAtRef = useRef<number>(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const activePlayerRef = useRef<ReturnType<typeof createVoiceMemoPlayer> | null>(null);

  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearTimer();
      activePlayerRef.current?.remove();
    };
  }, [clearTimer]);

  const startRecording = useCallback(async () => {
    setError(null);
    const granted = await prepareAudioRecordingSession();
    if (!granted) {
      const msg = 'Microphone permission is required to record voice memos.';
      setError(msg);
      return false;
    }

    await recorder.prepareToRecordAsync();
    recorder.record();
    startedAtRef.current = Date.now();
    setElapsedMs(0);
    setIsRecording(true);

    clearTimer();
    timerRef.current = setInterval(() => {
      const elapsed = Date.now() - startedAtRef.current;
      if (elapsed >= MAX_AUDIO_MEMO_DURATION_MS) {
        setElapsedMs(MAX_AUDIO_MEMO_DURATION_MS);
        clearTimer();
        recorder.stop().catch(() => {});
        setIsRecording(false);
      } else {
        setElapsedMs(elapsed);
      }
    }, 100);

    return true;
  }, [recorder, clearTimer]);

  const stopAndSaveMemo = useCallback(
    async (uid: string, connectionId: string, label?: string): Promise<AudioMemo | null> => {
      clearTimer();
      setIsRecording(false);
      setIsUploading(true);
      setError(null);

      try {
        if (recorder.isRecording) {
          await recorder.stop();
        }
        await restoreAudioPlaybackSession();

        const uri = recorder.uri;
        if (!uri) {
          throw new Error('No audio recording was captured.');
        }

        const durationMs = Math.min(
          Math.max(1000, Date.now() - startedAtRef.current),
          MAX_AUDIO_MEMO_DURATION_MS
        );

        const memo = await uploadPrivateAudioMemo({
          uid,
          connectionId,
          localUri: uri,
          durationMs,
          label,
        });

        setElapsedMs(0);
        return memo;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to save voice memo.';
        setError(msg);
        return null;
      } finally {
        setIsUploading(false);
      }
    },
    [recorder, clearTimer]
  );

  const cancelRecording = useCallback(async () => {
    clearTimer();
    setIsRecording(false);
    setElapsedMs(0);
    if (recorder.isRecording) {
      await recorder.stop().catch(() => {});
    }
    await restoreAudioPlaybackSession().catch(() => {});
  }, [recorder, clearTimer]);

  const stopPlayback = useCallback(() => {
    if (activePlayerRef.current) {
      activePlayerRef.current.pause();
      activePlayerRef.current.remove();
      activePlayerRef.current = null;
    }
    setPlayingMemoId(null);
  }, []);

  const togglePlayMemo = useCallback(
    async (memo: AudioMemo) => {
      const uri = memo.storageUrl || memo.localUri;
      if (!uri) return;

      if (playingMemoId === memo.id) {
        stopPlayback();
        return;
      }

      stopPlayback();
      await restoreAudioPlaybackSession();

      const player = createVoiceMemoPlayer(uri);
      activePlayerRef.current = player;
      setPlayingMemoId(memo.id);
      player.play();

      // Auto-reset playing state when audio finishes
      setTimeout(() => {
        if (activePlayerRef.current === player) {
          stopPlayback();
        }
      }, memo.durationMs + 500);
    },
    [playingMemoId, stopPlayback]
  );

  return {
    isRecording,
    isUploading,
    elapsedMs,
    maxDurationMs: MAX_AUDIO_MEMO_DURATION_MS,
    playingMemoId,
    error,
    startRecording,
    stopAndSaveMemo,
    cancelRecording,
    togglePlayMemo,
    stopPlayback,
  };
}
