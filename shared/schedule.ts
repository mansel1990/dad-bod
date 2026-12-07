import { DAY_KEYS, week, type Day, type DayKey, type Item } from './program';

/** Local calendar date as YYYY-MM-DD. */
export function isoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseIsoDate(value: string): Date {
  const [y, m, d] = value.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function dayKeyFor(date: Date): DayKey {
  // getDay(): 0 = Sunday
  return DAY_KEYS[(date.getDay() + 6) % 7];
}

export function dayFor(date: Date): Day {
  return week[dayKeyFor(date)];
}

/** 1-based training week since the programme started. */
export function trainingWeek(startIso: string, today: Date): number {
  const start = parseIsoDate(startIso);
  const startMonday = new Date(start);
  startMonday.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  const days = Math.floor((parseIsoDate(isoDate(today)).getTime() - startMonday.getTime()) / 86_400_000);
  return Math.max(1, Math.floor(days / 7) + 1);
}

/** Weeks 1–2: no more than 2 sets of anything, to relearn form. */
export function effectiveSets(item: Item, week: number): number {
  const sets = item.sets ?? 1;
  return week <= 2 ? Math.min(sets, 2) : sets;
}

/** The weekend just played, as [saturday, sunday] dates, for a Sunday or Monday. */
export function weekendFor(date: Date): [string, string] | null {
  const key = dayKeyFor(date);
  const sat = new Date(date);
  if (key === 'sun') sat.setDate(date.getDate() - 1);
  else if (key === 'mon') sat.setDate(date.getDate() - 2);
  else return null;
  const sun = new Date(sat);
  sun.setDate(sat.getDate() + 1);
  return [isoDate(sat), isoDate(sun)];
}

export function repsLabel(item: Item): string {
  const side = item.perSide ? ' / side' : '';
  if (item.seconds) {
    const s = item.seconds;
    const time = s >= 120 ? `${Math.round(s / 60)} min` : `${s}s`;
    return `${item.sets && item.sets > 1 ? `${item.sets} × ` : ''}${time}${side}`;
  }
  if (Array.isArray(item.reps)) {
    const [lo, hi] = item.reps;
    const reps = lo === hi ? `${lo}` : `${lo}–${hi}`;
    return `${item.sets ?? 1} × ${reps}${side}`;
  }
  if (typeof item.reps === 'number') {
    return `${item.sets && item.sets > 1 ? `${item.sets} × ` : ''}${item.reps}${side}`;
  }
  return `${item.sets ?? 1} sets`;
}
