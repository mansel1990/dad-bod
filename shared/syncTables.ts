/**
 * The synced tables, described once. The API builds its upserts and pulls
 * from this, the phone builds its push/pull from it, and validation uses it.
 * Every table also has id, updated_at, deleted_at (and seq on the server).
 */
export type ColType = 'uuid' | 'text' | 'int' | 'real' | 'date' | 'timestamptz';

export type Column = { name: string; type: ColType; required?: boolean; min?: number; max?: number };

export type SyncTable = { name: SyncTableName; columns: Column[] };

export type SyncTableName = 'sessions' | 'set_logs' | 'journal_entries' | 'cricket_logs' | 'body_metrics';

export const syncTables: SyncTable[] = [
  {
    name: 'sessions',
    columns: [
      { name: 'day_key', type: 'text', required: true },
      { name: 'program_version', type: 'int', required: true, min: 1 },
      { name: 'session_date', type: 'date', required: true },
      { name: 'started_at', type: 'timestamptz', required: true },
      { name: 'finished_at', type: 'timestamptz' },
      { name: 'effort', type: 'int', min: 1, max: 10 },
      { name: 'note', type: 'text' },
    ],
  },
  {
    name: 'set_logs',
    columns: [
      { name: 'session_id', type: 'uuid', required: true },
      { name: 'exercise_id', type: 'text', required: true },
      { name: 'set_no', type: 'int', required: true, min: 1, max: 20 },
      { name: 'weight_kg', type: 'real', min: 0, max: 1000 },
      { name: 'reps', type: 'int', min: 0, max: 500 },
      { name: 'seconds', type: 'int', min: 0, max: 7200 },
      { name: 'done_at', type: 'timestamptz', required: true },
    ],
  },
  {
    name: 'journal_entries',
    columns: [
      { name: 'entry_date', type: 'date', required: true },
      { name: 'energy', type: 'int', min: 1, max: 5 },
      { name: 'sleep_hours', type: 'real', min: 0, max: 24 },
      { name: 'soreness', type: 'int', min: 1, max: 5 },
      { name: 'knee_pain', type: 'int', min: 0, max: 10 },
      { name: 'effort', type: 'int', min: 1, max: 10 },
      { name: 'note', type: 'text' },
    ],
  },
  {
    name: 'cricket_logs',
    columns: [
      { name: 'weekend_of', type: 'date', required: true },
      { name: 'matches', type: 'int', required: true, min: 0, max: 10 },
      { name: 'overs_bowled', type: 'real', required: true, min: 0, max: 100 },
      { name: 'knee_pain', type: 'int', min: 0, max: 10 },
      { name: 'note', type: 'text' },
    ],
  },
  {
    name: 'body_metrics',
    columns: [
      { name: 'measured_on', type: 'date', required: true },
      { name: 'weight_kg', type: 'real', min: 20, max: 300 },
      { name: 'waist_cm', type: 'real', min: 30, max: 250 },
    ],
  },
];

export const syncTableNames = syncTables.map((t) => t.name);

export function tableDef(name: SyncTableName): SyncTable {
  const found = syncTables.find((t) => t.name === name);
  if (!found) throw new Error(`Unknown sync table ${name}`);
  return found;
}

/** All columns a row carries over the wire, in order. */
export function wireColumns(table: SyncTable): string[] {
  return ['id', ...table.columns.map((c) => c.name), 'updated_at', 'deleted_at'];
}
