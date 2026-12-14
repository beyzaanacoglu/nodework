import { NodeworkEvent } from '../types/models';

/**
 * Returns the Unix timestamp (ms) for 23:59:59.999 local time on the event's end day.
 * Posting to an event's Orbit Feed stays unlocked until this boundary.
 */
export function getEndOfEventDay(event: Pick<NodeworkEvent, 'startsAt' | 'endsAt'>): number {
  const referenceMs = Math.max(event.startsAt, event.endsAt);
  const endOfDay = new Date(referenceMs);
  endOfDay.setHours(23, 59, 59, 999);
  return endOfDay.getTime();
}

/**
 * True while the current local time is within the active event day (<= 23:59:59.999).
 */
export function isEventFeedActive(
  event: Pick<NodeworkEvent, 'startsAt' | 'endsAt'>,
  now: number = Date.now()
): boolean {
  return now <= getEndOfEventDay(event);
}

/**
 * True once the event day has passed (> 23:59:59.999 local time).
 */
export function isEventArchived(
  event: Pick<NodeworkEvent, 'startsAt' | 'endsAt'>,
  now: number = Date.now()
): boolean {
  return now > getEndOfEventDay(event);
}

/**
 * Formats an event timestamp into a concise uppercase telemetry date (e.g. "DEC 10, 2026").
 */
export function formatEventDate(timestampMs: number): string {
  return new Date(timestampMs)
    .toLocaleDateString(undefined, {
      month: 'short',
      day: '2-digit',
      year: 'numeric',
    })
    .toUpperCase();
}

/**
 * Formats a post timestamp for live or archived display in local time.
 */
export function formatFeedPostTimestamp(createdAt: number, isArchived: boolean): string {
  const date = new Date(createdAt);
  const timeStr = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  if (isArchived) {
    const dateStr = date
      .toLocaleDateString(undefined, { month: 'short', day: '2-digit' })
      .toUpperCase();
    return `${dateStr} · ${timeStr}`;
  }

  const diffMin = Math.floor((Date.now() - createdAt) / 60_000);
  if (diffMin < 1) return 'JUST NOW';
  if (diffMin < 60) return `${diffMin}M AGO`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 12) return `${diffHr}H AGO`;
  return timeStr;
}
