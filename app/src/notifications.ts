import * as Notifications from 'expo-notifications';
import type { SQLiteDatabase } from 'expo-sqlite';
import { Platform } from 'react-native';
import { DAY_KEYS, week, type DayKey } from '../../shared/program';
import { dayFor, isoDate } from '../../shared/schedule';
import { getPref, journalOn, setPref } from './db/repo';

/**
 * Reminders live on the phone. No server, works offline.
 * Weekly: gym (8:00 pm) and journal (9:45 pm) on gym days; weekend log on
 * Sunday night and Monday morning. One-off: a 10:15 pm journal follow-up,
 * scheduled only while today's journal is still empty.
 */
export type ReminderPrefs = {
  gym: string;      // HH:MM, or 'off'
  journal: string;
  followUp: string;
  weekend: 'on' | 'off';
};

export const DEFAULT_REMINDERS: ReminderPrefs = {
  gym: '20:00',
  journal: '21:45',
  followUp: '22:15',
  weekend: 'on',
};

const CHANNEL = 'reminders';
const FOLLOW_UP_ID = 'journal-follow-up';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

// expo-notifications weekday: 1 = Sunday … 7 = Saturday
const weekday = (key: DayKey): number => ((DAY_KEYS.indexOf(key) + 1) % 7) + 1;

function hm(value: string): { hour: number; minute: number } | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(value);
  if (!match) return null;
  return { hour: Number(match[1]), minute: Number(match[2]) };
}

export async function loadReminderPrefs(db: SQLiteDatabase): Promise<ReminderPrefs> {
  return {
    gym: (await getPref(db, 'remind.gym')) ?? DEFAULT_REMINDERS.gym,
    journal: (await getPref(db, 'remind.journal')) ?? DEFAULT_REMINDERS.journal,
    followUp: (await getPref(db, 'remind.followUp')) ?? DEFAULT_REMINDERS.followUp,
    weekend: ((await getPref(db, 'remind.weekend')) as 'on' | 'off' | null) ?? DEFAULT_REMINDERS.weekend,
  };
}

export async function saveReminderPrefs(db: SQLiteDatabase, prefs: ReminderPrefs): Promise<boolean> {
  await setPref(db, 'remind.gym', prefs.gym);
  await setPref(db, 'remind.journal', prefs.journal);
  await setPref(db, 'remind.followUp', prefs.followUp);
  await setPref(db, 'remind.weekend', prefs.weekend);
  return scheduleReminders(db);
}

async function ensurePermission(): Promise<boolean> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: 'Reminders',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 200, 120, 200],
      lightColor: '#F5B400',
    });
  }
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  return (await Notifications.requestPermissionsAsync()).granted;
}

const weekly = (key: DayKey, time: { hour: number; minute: number }): Notifications.NotificationTriggerInput => ({
  type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
  channelId: CHANNEL,
  weekday: weekday(key),
  ...time,
});

/** Rebuilds every scheduled reminder. Returns false if notifications are blocked. */
export async function scheduleReminders(db: SQLiteDatabase): Promise<boolean> {
  if (!(await ensurePermission())) return false;
  await Notifications.cancelAllScheduledNotificationsAsync();
  const prefs = await loadReminderPrefs(db);
  const gymTime = hm(prefs.gym);
  const journalTime = hm(prefs.journal);

  for (const key of DAY_KEYS) {
    const day = week[key];
    if (day.type !== 'gym') continue;
    if (gymTime) {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: 'Pads on. Gym in 30.',
          body: `Today: ${day.title}. Shoes, bottle, towel.`,
          data: { url: '/' },
        },
        trigger: weekly(key, gymTime),
      });
    }
    if (journalTime) {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: 'No-ball! Journal\'s empty.',
          body: '30 seconds: energy, sleep, knee. Then bed.',
          data: { url: '/journal' },
        },
        trigger: weekly(key, journalTime),
      });
    }
  }

  if (prefs.weekend === 'on') {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'How many overs, champ?',
        body: 'Log the weekend while the knee still remembers.',
        data: { url: '/weekend' },
      },
      trigger: weekly('sun', { hour: 21, minute: 0 }),
    });
    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Weekend not logged yet?',
        body: 'Matches, overs, knee. Ten seconds before leg day sneaks up.',
        data: { url: '/weekend' },
      },
      trigger: weekly('mon', { hour: 8, minute: 0 }),
    });
  }

  await refreshFollowUp(db);
  return true;
}

/** Schedules tonight's follow-up only if it's a gym day and the journal is still empty. */
export async function refreshFollowUp(db: SQLiteDatabase): Promise<void> {
  await Notifications.cancelScheduledNotificationAsync(FOLLOW_UP_ID).catch(() => {});
  const prefs = await loadReminderPrefs(db);
  const time = hm(prefs.followUp);
  const now = new Date();
  if (!time || dayFor(now).type !== 'gym') return;
  if (await journalOn(db, isoDate(now))) return;
  const at = new Date(now);
  at.setHours(time.hour, time.minute, 0, 0);
  if (at <= now) return;
  await Notifications.scheduleNotificationAsync({
    identifier: FOLLOW_UP_ID,
    content: {
      title: 'Third umpire is waiting…',
      body: 'Journal still not filled. Quick one before bed?',
      data: { url: '/journal' },
    },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at, channelId: CHANNEL },
  });
}

export async function cancelAllReminders(): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync().catch(() => {});
}
