import type { SQLiteDatabase } from 'expo-sqlite';
import { syncTables, type ColType } from '../../../shared/syncTables';

const sqliteType: Record<ColType, string> = {
  uuid: 'text',
  text: 'text',
  date: 'text',
  timestamptz: 'text',
  int: 'integer',
  real: 'real',
};

/** Phone copies of the synced tables: same columns plus seq and dirty. */
function syncedTablesSql(): string {
  return syncTables
    .map((t) => {
      const cols = t.columns.map((c) => `  ${c.name} ${sqliteType[c.type]}${c.required ? ' not null' : ''}`);
      return `create table ${t.name} (
  id text primary key,
${cols.join(',\n')},
  updated_at text not null,
  deleted_at text,
  seq integer not null default 0,
  dirty integer not null default 0
);
create index ${t.name}_dirty on ${t.name} (dirty) where dirty = 1;`;
    })
    .join('\n');
}

const initSql = `
${syncedTablesSql()}
create index set_logs_exercise on set_logs (exercise_id, done_at);
create index sessions_date on sessions (session_date);
create unique index journal_date on journal_entries (entry_date) where deleted_at is null;
create unique index cricket_weekend on cricket_logs (weekend_of) where deleted_at is null;

create table profile (
  id integer primary key check (id = 1),
  user_id text not null,
  username text not null,
  name text,
  program_start text not null
);

create table sync_state (
  id integer primary key check (id = 1),
  cursor integer not null
);
insert into sync_state (id, cursor) values (1, 0);

create table prefs (
  key text primary key,
  value text not null
);

create table demo_cache (
  exercise_id text primary key,
  local_uri text,
  steps text,
  missing integer not null default 0,
  checked_at text not null
);
`;

const migrations: { id: string; sql: string }[] = [
  { id: '001_init', sql: initSql },
  {
    // Sign-in moved from Google (email) to username. The profile row is only a
    // cache of the signed-in user, refilled at sign-in, so it is safe to rebuild.
    id: '002_profile_username',
    sql: `
drop table if exists profile;
create table profile (
  id integer primary key check (id = 1),
  user_id text not null,
  username text not null,
  name text,
  program_start text not null
);`,
  },
];

export async function migrate(db: SQLiteDatabase): Promise<void> {
  await db.execAsync(`
    create table if not exists schema_migrations (id text primary key, applied_at text not null);
  `);
  const applied = await db.getAllAsync<{ id: string }>('select id from schema_migrations');
  const done = new Set(applied.map((row) => row.id));
  for (const migration of migrations) {
    if (done.has(migration.id)) continue;
    await db.withExclusiveTransactionAsync(async (tx) => {
      await tx.execAsync(migration.sql);
      await tx.runAsync(
        'insert into schema_migrations (id, applied_at) values (?, ?)',
        migration.id,
        new Date().toISOString(),
      );
    });
  }
}

/** Wipes everything that belongs to the signed-in person. */
export async function clearLocalData(db: SQLiteDatabase): Promise<void> {
  const tables = [...syncTables.map((t) => t.name), 'profile', 'prefs', 'demo_cache'];
  for (const table of tables) await db.runAsync(`delete from ${table}`);
  await db.runAsync('update sync_state set cursor = 0');
}
