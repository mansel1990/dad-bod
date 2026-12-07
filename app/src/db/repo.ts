import * as Crypto from 'expo-crypto';
import type { SQLiteDatabase } from 'expo-sqlite';
import { PROGRAM_VERSION, type DayKey } from '../../../shared/program';
import { isoDate } from '../../../shared/schedule';
import { tableDef, wireColumns, type SyncTableName } from '../../../shared/syncTables';
import { notifyChanged } from '../events';

export const newId = (): string => Crypto.randomUUID();
const now = (): string => new Date().toISOString();

/** Insert or update a synced row locally and mark it for push. */
export async function saveRow(
  db: SQLiteDatabase,
  table: SyncTableName,
  row: Record<string, unknown> & { id: string },
): Promise<void> {
  const cols = wireColumns(tableDef(table));
  const full: Record<string, unknown> = { deleted_at: null, ...row, updated_at: now() };
  const names = [...cols, 'dirty'];
  const values = cols.map((c) => (full[c] === undefined ? null : full[c])) as (string | number | null)[];
  await db.runAsync(
    `insert into ${table} (${names.join(', ')}) values (${names.map(() => '?').join(', ')})
     on conflict (id) do update set ${cols.filter((c) => c !== 'id').map((c) => `${c} = excluded.${c}`).join(', ')}, dirty = 1`,
    ...values,
    1,
  );
  notifyChanged();
}

// ---------- profile and prefs

export type Profile = { user_id: string; username: string; name: string | null; program_start: string };

export async function loadProfile(db: SQLiteDatabase): Promise<Profile | null> {
  return db.getFirstAsync<Profile>('select user_id, username, name, program_start from profile where id = 1');
}

export async function saveProfile(db: SQLiteDatabase, p: Profile): Promise<void> {
  await db.runAsync(
    `insert into profile (id, user_id, username, name, program_start) values (1, ?, ?, ?, ?)
     on conflict (id) do update set user_id = excluded.user_id, username = excluded.username,
       name = excluded.name, program_start = excluded.program_start`,
    p.user_id, p.username, p.name, p.program_start,
  );
}

export async function getPref(db: SQLiteDatabase, key: string): Promise<string | null> {
  const row = await db.getFirstAsync<{ value: string }>('select value from prefs where key = ?', key);
  return row?.value ?? null;
}

export async function setPref(db: SQLiteDatabase, key: string, value: string): Promise<void> {
  await db.runAsync(
    'insert into prefs (key, value) values (?, ?) on conflict (key) do update set value = excluded.value',
    key, value,
  );
}

// ---------- sessions and sets

export type SessionRow = {
  id: string;
  day_key: DayKey;
  session_date: string;
  started_at: string;
  finished_at: string | null;
  effort: number | null;
};

export async function sessionOn(db: SQLiteDatabase, date: string): Promise<SessionRow | null> {
  return db.getFirstAsync<SessionRow>(
    `select id, day_key, session_date, started_at, finished_at, effort from sessions
     where session_date = ? and deleted_at is null
     order by finished_at is null, started_at desc limit 1`,
    date,
  );
}

/** Resume today's unfinished session for this day, or start one. */
export async function openSession(db: SQLiteDatabase, dayKey: DayKey): Promise<SessionRow> {
  const today = isoDate(new Date());
  const open = await db.getFirstAsync<SessionRow>(
    `select id, day_key, session_date, started_at, finished_at, effort from sessions
     where session_date = ? and day_key = ? and finished_at is null and deleted_at is null
     order by started_at desc limit 1`,
    today, dayKey,
  );
  if (open) return open;
  const row: SessionRow = {
    id: newId(),
    day_key: dayKey,
    session_date: today,
    started_at: now(),
    finished_at: null,
    effort: null,
  };
  await saveRow(db, 'sessions', { ...row, program_version: PROGRAM_VERSION, note: null });
  return row;
}

export async function finishSession(db: SQLiteDatabase, session: SessionRow, effort: number): Promise<void> {
  await saveRow(db, 'sessions', {
    ...session,
    program_version: PROGRAM_VERSION,
    finished_at: now(),
    effort,
    note: null,
  });
}

export type SetRow = {
  id: string;
  done_at: string;
  exercise_id: string;
  set_no: number;
  weight_kg: number | null;
  reps: number | null;
  seconds: number | null;
};

export async function setsInSession(db: SQLiteDatabase, sessionId: string): Promise<SetRow[]> {
  return db.getAllAsync<SetRow>(
    `select id, done_at, exercise_id, set_no, weight_kg, reps, seconds from set_logs
     where session_id = ? and deleted_at is null order by done_at`,
    sessionId,
  );
}

export async function logSet(
  db: SQLiteDatabase,
  sessionId: string,
  input: Omit<SetRow, 'id' | 'done_at'>,
): Promise<void> {
  await saveRow(db, 'set_logs', { id: newId(), session_id: sessionId, done_at: now(), ...input });
}

/** Fix a set already logged (wrong weight or reps). */
export async function updateSet(db: SQLiteDatabase, sessionId: string, set: SetRow): Promise<void> {
  await saveRow(db, 'set_logs', { ...set, session_id: sessionId });
}

/** Remove a set logged by mistake (soft delete, so it syncs). */
export async function deleteSet(db: SQLiteDatabase, sessionId: string, set: SetRow): Promise<void> {
  await saveRow(db, 'set_logs', { ...set, session_id: sessionId, deleted_at: now() });
}

/** The sets from the most recent other session that included this exercise. */
export async function lastTimeSets(
  db: SQLiteDatabase,
  exerciseId: string,
  excludeSession: string | null,
): Promise<SetRow[]> {
  const last = await db.getFirstAsync<{ session_id: string }>(
    `select session_id from set_logs
     where exercise_id = ? and deleted_at is null and session_id <> ?
     order by done_at desc limit 1`,
    exerciseId, excludeSession ?? '',
  );
  if (!last) return [];
  return db.getAllAsync<SetRow>(
    `select id, done_at, exercise_id, set_no, weight_kg, reps, seconds from set_logs
     where session_id = ? and exercise_id = ? and deleted_at is null order by set_no`,
    last.session_id, exerciseId,
  );
}

// ---------- journal

export type JournalRow = {
  id: string;
  entry_date: string;
  energy: number | null;
  sleep_hours: number | null;
  soreness: number | null;
  knee_pain: number | null;
  effort: number | null;
  note: string | null;
};

export async function journalOn(db: SQLiteDatabase, date: string): Promise<JournalRow | null> {
  return db.getFirstAsync<JournalRow>(
    `select id, entry_date, energy, sleep_hours, soreness, knee_pain, effort, note
     from journal_entries where entry_date = ? and deleted_at is null`,
    date,
  );
}

export async function lastJournal(db: SQLiteDatabase): Promise<JournalRow | null> {
  return db.getFirstAsync<JournalRow>(
    `select id, entry_date, energy, sleep_hours, soreness, knee_pain, effort, note
     from journal_entries where deleted_at is null order by entry_date desc limit 1`,
  );
}

export async function saveJournal(db: SQLiteDatabase, row: JournalRow): Promise<void> {
  await saveRow(db, 'journal_entries', row);
}

// ---------- weekend cricket

export type CricketRow = {
  id: string;
  weekend_of: string;
  matches: number;
  overs_bowled: number;
  knee_pain: number | null;
  note: string | null;
};

export async function cricketFor(db: SQLiteDatabase, weekendOf: string): Promise<CricketRow | null> {
  return db.getFirstAsync<CricketRow>(
    `select id, weekend_of, matches, overs_bowled, knee_pain, note
     from cricket_logs where weekend_of = ? and deleted_at is null`,
    weekendOf,
  );
}

export async function lastCricket(db: SQLiteDatabase): Promise<CricketRow | null> {
  return db.getFirstAsync<CricketRow>(
    `select id, weekend_of, matches, overs_bowled, knee_pain, note
     from cricket_logs where deleted_at is null order by weekend_of desc limit 1`,
  );
}

export async function saveCricket(db: SQLiteDatabase, row: CricketRow): Promise<void> {
  await saveRow(db, 'cricket_logs', row);
}

// ---------- body weight

export async function latestWeight(db: SQLiteDatabase): Promise<{ measured_on: string; weight_kg: number } | null> {
  return db.getFirstAsync(
    `select measured_on, weight_kg from body_metrics
     where weight_kg is not null and deleted_at is null order by measured_on desc limit 1`,
  );
}

export async function saveWeight(db: SQLiteDatabase, kg: number): Promise<void> {
  const today = isoDate(new Date());
  const existing = await db.getFirstAsync<{ id: string; waist_cm: number | null }>(
    'select id, waist_cm from body_metrics where measured_on = ? and deleted_at is null',
    today,
  );
  await saveRow(db, 'body_metrics', {
    id: existing?.id ?? newId(),
    measured_on: today,
    weight_kg: kg,
    waist_cm: existing?.waist_cm ?? null,
  });
}

// ---------- history

export type HistoryDay = {
  date: string;
  session: { day_key: DayKey; effort: number | null; sets: number } | null;
  journal: { energy: number | null; knee_pain: number | null; note: string | null } | null;
  cricket: { matches: number; overs_bowled: number; knee_pain: number | null } | null;
};

/** Every day with a finished workout, a journal or a weekend log, newest first. */
export async function historyDays(db: SQLiteDatabase, limit = 60): Promise<HistoryDay[]> {
  const sessions = await db.getAllAsync<{ session_date: string; day_key: DayKey; effort: number | null; sets: number }>(
    `select s.session_date, s.day_key, s.effort,
       (select count(*) from set_logs l where l.session_id = s.id and l.deleted_at is null) as sets
     from sessions s where s.finished_at is not null and s.deleted_at is null
     order by s.session_date desc limit ?`,
    limit,
  );
  const journals = await db.getAllAsync<{ entry_date: string; energy: number | null; knee_pain: number | null; note: string | null }>(
    `select entry_date, energy, knee_pain, note from journal_entries
     where deleted_at is null order by entry_date desc limit ?`,
    limit,
  );
  const cricket = await db.getAllAsync<{ weekend_of: string; matches: number; overs_bowled: number; knee_pain: number | null }>(
    `select weekend_of, matches, overs_bowled, knee_pain from cricket_logs
     where deleted_at is null order by weekend_of desc limit ?`,
    limit,
  );
  const byDate = new Map<string, HistoryDay>();
  const day = (date: string) => {
    let d = byDate.get(date);
    if (!d) {
      d = { date, session: null, journal: null, cricket: null };
      byDate.set(date, d);
    }
    return d;
  };
  for (const s of sessions) day(s.session_date).session = { day_key: s.day_key, effort: s.effort, sets: s.sets };
  for (const j of journals) day(j.entry_date).journal = { energy: j.energy, knee_pain: j.knee_pain, note: j.note };
  for (const c of cricket) day(c.weekend_of).cricket = { matches: c.matches, overs_bowled: c.overs_bowled, knee_pain: c.knee_pain };
  return [...byDate.values()].sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, limit);
}

/** Finished gym sessions in the Monday-to-Sunday week containing `date`. */
export async function sessionsThisWeek(db: SQLiteDatabase, date = new Date()): Promise<number> {
  const monday = new Date(date);
  monday.setDate(date.getDate() - ((date.getDay() + 6) % 7));
  const row = await db.getFirstAsync<{ n: number }>(
    `select count(distinct session_date) as n from sessions
     where finished_at is not null and deleted_at is null and session_date >= ?`,
    isoDate(monday),
  );
  return row?.n ?? 0;
}

export type DayDetail = {
  sessions: (SessionRow & { sets: SetRow[] })[];
  journal: JournalRow | null;
  cricket: CricketRow | null;
};

export async function dayDetail(db: SQLiteDatabase, date: string): Promise<DayDetail> {
  const sessions = await db.getAllAsync<SessionRow>(
    `select id, day_key, session_date, started_at, finished_at, effort from sessions
     where session_date = ? and deleted_at is null order by started_at`,
    date,
  );
  const withSets = [];
  for (const s of sessions) withSets.push({ ...s, sets: await setsInSession(db, s.id) });
  return { sessions: withSets, journal: await journalOn(db, date), cricket: await cricketFor(db, date) };
}
