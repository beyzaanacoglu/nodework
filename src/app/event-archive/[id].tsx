import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { CosmosBackdrop } from '../../components/ui';
import { EventFeedView } from '../../components/feed/EventFeedView';
import { useAuthStore } from '../../store/useAuthStore';
import { useEventArenaStore } from '../../store/useEventArenaStore';
import { isSupabaseConfigured } from '../../services/supabase';
import { checkIsEventAttendee, fetchEventById } from '../../services/eventArenaService';
import { NodeworkEvent } from '../../types/models';
import { colors } from '../../theme/theme';

export default function EventArchiveFeedScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const profile = useAuthStore((s) => s.profile);
  const isDemoMode = useAuthStore((s) => s.isDemoMode);
  const pastEvents = useEventArenaStore((s) => s.pastEvents);

  const cachedPastEvent = useMemo(
    () => pastEvents.find((item) => item.event.id === id)?.event ?? null,
    [pastEvents, id]
  );

  const [event, setEvent] = useState<NodeworkEvent | null>(cachedPastEvent);
  const [isAttendee, setIsAttendee] = useState<boolean>(Boolean(cachedPastEvent));
  const [loading, setLoading] = useState<boolean>(!cachedPastEvent && !isDemoMode);

  useEffect(() => {
    if (cachedPastEvent) {
      setEvent(cachedPastEvent);
      setIsAttendee(true);
      setLoading(false);
      return;
    }

    if (isDemoMode || !isSupabaseConfigured() || !id || !profile?.uid) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);

    Promise.all([fetchEventById(id), checkIsEventAttendee(id, profile.uid)])
      .then(([ev, attended]) => {
        if (cancelled) return;
        setEvent(ev);
        setIsAttendee(attended);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [cachedPastEvent, isDemoMode, id, profile?.uid]);

  if (loading) {
    return (
      <CosmosBackdrop>
        <View style={styles.loader}>
          <ActivityIndicator size="large" color={colors.accentCyan} />
        </View>
      </CosmosBackdrop>
    );
  }

  return (
    <EventFeedView
      event={event}
      isAttendee={isAttendee}
      isArchived={true}
      showBackButton
      onBack={() => router.back()}
    />
  );
}

const styles = StyleSheet.create({
  loader: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
