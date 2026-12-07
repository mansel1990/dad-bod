import type { SQLiteDatabase } from 'expo-sqlite';
import { week, type Day } from '../../shared/program';
import { dayFor, dayKeyFor, isoDate } from '../../shared/schedule';
import { cricketFor, journalOn, lastCricket, lastJournal, sessionOn, type SessionRow } from './db/repo';

export type Step =
  | { kind: 'workout'; day: Day; resume: boolean }
  | { kind: 'journal' }
  | { kind: 'weekend'; weekendOf: string }
  | { kind: 'rest' }
  | { kind: 'done'; tomorrow: Day };

export type TodayState = {
  date: Date;
  day: Day;
  next: Step;
  /** A second thing still open today, shown small. */
  also: Step | null;
  session: SessionRow | null;
  kneeWarning: string | null;
};

/** Saturday of the weekend that "today" belongs to, if any (Sat, Sun, Mon). */
export function weekendOf(date: Date): string | null {
  const key = dayKeyFor(date);
  const back = key === 'sat' ? 0 : key === 'sun' ? 1 : key === 'mon' ? 2 : -1;
  if (back < 0) return null;
  const sat = new Date(date);
  sat.setDate(date.getDate() - back);
  return isoDate(sat);
}

export async function loadToday(db: SQLiteDatabase, date = new Date()): Promise<TodayState> {
  const today = isoDate(date);
  const day = dayFor(date);
  const session = await sessionOn(db, today);
  const journal = await journalOn(db, today);
  const weekend = weekendOf(date);
  const cricket = weekend ? await cricketFor(db, weekend) : null;

  const pending: Step[] = [];
  const weekendPending = weekend !== null && !cricket && dayKeyFor(date) !== 'sat';
  if (dayKeyFor(date) === 'mon' && weekendPending) pending.push({ kind: 'weekend', weekendOf: weekend });
  if (day.type === 'gym' && !session?.finished_at) {
    pending.push({ kind: 'workout', day, resume: Boolean(session && !session.finished_at) });
  }
  if (day.type === 'gym' && session?.finished_at && !journal) pending.push({ kind: 'journal' });
  if (day.type === 'cricket' && weekend && !cricket) pending.push({ kind: 'weekend', weekendOf: weekend });
  if (day.type === 'rest' && !journal) pending.push({ kind: 'rest' });

  const tomorrowDate = new Date(date);
  tomorrowDate.setDate(date.getDate() + 1);
  const next: Step = pending[0] ?? { kind: 'done', tomorrow: dayFor(tomorrowDate) };

  return {
    date,
    day,
    next,
    also: pending[1] ?? null,
    session,
    kneeWarning: await kneeWarning(db, date),
  };
}

/** One line, only when the knee has been complaining recently and today is a leg day. */
async function kneeWarning(db: SQLiteDatabase, date: Date): Promise<string | null> {
  const key = dayKeyFor(date);
  if (key !== 'tue' && key !== 'mon') return null;
  const cutoff = new Date(date);
  cutoff.setDate(date.getDate() - 4);
  const since = isoDate(cutoff);
  const j = await lastJournal(db);
  const c = await lastCricket(db);
  const scores = [
    j && j.entry_date >= since ? j.knee_pain ?? 0 : 0,
    c && c.weekend_of >= since ? c.knee_pain ?? 0 : 0,
  ];
  const worst = Math.max(...scores);
  if (worst < 5) return null;
  return key === 'tue'
    ? `Knee was ${worst}/10 recently. Go lighter on leg press and skip split squats today.`
    : `Knee was ${worst}/10 after the weekend. Easy bike today, and see how it feels tomorrow.`;
}

export const dayLabel = (d: Day): string => week[d.key].title;
