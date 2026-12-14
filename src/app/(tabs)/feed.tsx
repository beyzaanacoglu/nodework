import React from 'react';
import { EventFeedView } from '../../components/feed/EventFeedView';
import { useEventArena } from '../../hooks/useEventArena';
import { useAuthStore } from '../../store/useAuthStore';

export default function NetworkFeedScreen() {
  const isDemoMode = useAuthStore((s) => s.isDemoMode);
  const { activeEvent, myCheckIn } = useEventArena();

  // In Demo Mode, being checked into an activeEvent grants attendee access;
  // in Supabase mode, verify myCheckIn (and EventFeedView also verifies via DB + RLS).
  const isAttendee = Boolean(activeEvent && (isDemoMode || myCheckIn));

  return <EventFeedView event={activeEvent} isAttendee={isAttendee} />;
}
