import * as Linking from 'expo-linking';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { createRealtimeChannelName, isSupabaseConfigured, supabase } from './supabase';
import { FocusNode, FollowUpReminder, ReminderType } from '../types/models';

const MS_PER_DAY = 1000 * 60 * 60 * 24;

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

interface ReminderRow {
  id: string;
  user_id: string;
  connection_id: string;
  peer_uid: string;
  peer_name: string;
  peer_linkedin_url?: string;
  type: ReminderType;
  title: string;
  body: string;
  scheduled_for: number;
  notification_id?: string | null;
  completed: boolean;
  created_at: number;
}

function mapReminderRow(r: ReminderRow): FollowUpReminder {
  return {
    id: r.id,
    connectionId: r.connection_id,
    peerUid: r.peer_uid,
    peerName: r.peer_name,
    peerLinkedinUrl: r.peer_linkedin_url || '',
    type: r.type,
    title: r.title,
    body: r.body,
    scheduledFor: Number(r.scheduled_for),
    notificationId: r.notification_id || undefined,
    completed: r.completed,
    createdAt: Number(r.created_at),
  };
}

export async function requestNotificationPermissions(): Promise<boolean> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('nodework-followups', {
      name: 'Nodework Follow-Up Reminders',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#A5D8E6',
    });
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  if (existingStatus === 'granted') return true;

  const { status } = await Notifications.requestPermissionsAsync();
  return status === 'granted';
}

export async function scheduleFollowUpReminder(params: {
  uid: string;
  connectionId: string;
  peerUid: string;
  peerName: string;
  peerLinkedinUrl?: string;
  type: ReminderType;
  title: string;
  body: string;
  scheduledFor: number;
}): Promise<FollowUpReminder> {
  let notificationId: string | undefined;

  const granted = await requestNotificationPermissions();
  if (granted && params.scheduledFor > Date.now()) {
    notificationId = await Notifications.scheduleNotificationAsync({
      content: {
        title: params.title,
        body: params.body,
        data: {
          connectionId: params.connectionId,
          peerUid: params.peerUid,
          peerLinkedinUrl: params.peerLinkedinUrl ?? '',
          type: params.type,
        },
        sound: true,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: new Date(params.scheduledFor),
        channelId: Platform.OS === 'android' ? 'nodework-followups' : undefined,
      },
    });
  }

  const now = Date.now();
  if (isSupabaseConfigured() && supabase) {
    const { data, error } = await supabase
      .from('reminders')
      .insert({
        user_id: params.uid,
        connection_id: params.connectionId,
        peer_uid: params.peerUid,
        peer_name: params.peerName,
        peer_linkedin_url: params.peerLinkedinUrl || '',
        type: params.type,
        title: params.title,
        body: params.body,
        scheduled_for: params.scheduledFor,
        notification_id: notificationId ?? null,
        completed: false,
        created_at: now,
      })
      .select()
      .single();

    if (!error && data) {
      return mapReminderRow(data as ReminderRow);
    }
  }

  return {
    id: `rem_${now}`,
    connectionId: params.connectionId,
    peerUid: params.peerUid,
    peerName: params.peerName,
    peerLinkedinUrl: params.peerLinkedinUrl || '',
    type: params.type,
    title: params.title,
    body: params.body,
    scheduledFor: params.scheduledFor,
    notificationId,
    completed: false,
    createdAt: now,
  };
}

export async function scheduleDefaultMilestonesForNewConnection(params: {
  uid: string;
  connectionId: string;
  peerUid: string;
  peerName: string;
  peerLinkedinUrl?: string;
}): Promise<void> {
  const now = Date.now();
  await Promise.all([
    scheduleFollowUpReminder({
      ...params,
      type: 'new_followup',
      title: `Follow up with ${params.peerName}`,
      body: `You met ${params.peerName} 3 days ago. Now is a great time to keep the momentum going!`,
      scheduledFor: now + 3 * MS_PER_DAY,
    }),
    scheduleFollowUpReminder({
      ...params,
      type: 'anniversary',
      title: `6 months with ${params.peerName}`,
      body: `It's been 6 months since you connected with ${params.peerName}. Why not send a quick message?`,
      scheduledFor: now + 180 * MS_PER_DAY,
    }),
  ]);
}

export function generateSmartNudges(nodes: FocusNode[]): Array<{
  connectionId: string;
  peerName: string;
  peerLinkedinUrl?: string;
  type: ReminderType;
  title: string;
  body: string;
}> {
  const nudges: Array<{
    connectionId: string;
    peerName: string;
    peerLinkedinUrl?: string;
    type: ReminderType;
    title: string;
    body: string;
  }> = [];

  for (const node of nodes) {
    if (node.daysSinceLastInteraction >= 90) {
      nudges.push({
        connectionId: node.connectionId,
        peerName: node.peer.displayName,
        peerLinkedinUrl: node.peer.linkedinUrl,
        type: 'cold_alert',
        title: `Reconnect with ${node.peer.displayName}`,
        body: `You haven't interacted with ${node.peer.displayName} in ${node.daysSinceLastInteraction} days. Want to say hello?`,
      });
    } else if (node.peer.linkedinUrl && node.daysSinceLastInteraction >= 30) {
      nudges.push({
        connectionId: node.connectionId,
        peerName: node.peer.displayName,
        peerLinkedinUrl: node.peer.linkedinUrl,
        type: 'linkedin_nudge',
        title: `Check ${node.peer.displayName}'s LinkedIn`,
        body: `See if ${node.peer.displayName} has any new career updates and congratulate them!`,
      });
    }
  }

  return nudges;
}

export async function completeReminder(uid: string, reminder: FollowUpReminder): Promise<void> {
  if (reminder.notificationId) {
    await Notifications.cancelScheduledNotificationAsync(reminder.notificationId).catch(() => {});
  }
  if (!isSupabaseConfigured() || !supabase) return;
  await supabase
    .from('reminders')
    .update({ completed: true })
    .eq('id', reminder.id)
    .eq('user_id', uid);
}

export async function deleteReminder(uid: string, reminder: FollowUpReminder): Promise<void> {
  if (reminder.notificationId) {
    await Notifications.cancelScheduledNotificationAsync(reminder.notificationId).catch(() => {});
  }
  if (!isSupabaseConfigured() || !supabase) return;
  await supabase.from('reminders').delete().eq('id', reminder.id).eq('user_id', uid);
}

export function subscribeToReminders(
  uid: string,
  callback: (reminders: FollowUpReminder[]) => void
): () => void {
  if (!isSupabaseConfigured() || !supabase) return () => {};

  const load = () => {
    supabase
      .from('reminders')
      .select('*')
      .eq('user_id', uid)
      .order('scheduled_for', { ascending: true })
      .then(({ data }) => {
        callback(((data ?? []) as ReminderRow[]).map(mapReminderRow));
      });
  };

  load();

  const channel = supabase
    .channel(createRealtimeChannelName(`reminders-${uid}`))
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'reminders', filter: `user_id=eq.${uid}` },
      load
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}

export async function openLinkedInProfile(
  linkedinUrl?: string,
  fallbackName?: string
): Promise<boolean> {
  const url =
    linkedinUrl && linkedinUrl.trim().length > 0
      ? linkedinUrl.startsWith('http')
        ? linkedinUrl
        : `https://${linkedinUrl}`
      : fallbackName
        ? `https://www.linkedin.com/search/results/all/?keywords=${encodeURIComponent(fallbackName)}`
        : null;

  if (!url) return false;

  const canOpen = await Linking.canOpenURL(url);
  if (canOpen) {
    await Linking.openURL(url);
    return true;
  }
  return false;
}
