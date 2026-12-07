import type { SQLiteDatabase } from 'expo-sqlite';
import { syncTables, wireColumns } from '../../shared/syncTables';
import { apiBaseUrl } from './config';
import { notifyChanged } from './events';

/**
 * Push dirty rows, pull everything with seq > cursor. Same model as AllSquare:
 * the server's seq is the cursor and updated_at decides conflicts.
 */
type Bound = { db: SQLiteDatabase; jwt: string; onUnauthorized: () => void };

let bound: Bound | null = null;
let inflight: Promise<void> | null = null;
let again = false;

export function bindSync(db: SQLiteDatabase, jwt: string, onUnauthorized: () => void): void {
  bound = { db, jwt, onUnauthorized };
}

export function unbindSync(): void {
  bound = null;
}

/** Fire and forget. Offline is fine: dirty rows wait for the next try. */
export function syncSoon(): void {
  void syncNow().catch(() => {});
}

export async function syncNow(): Promise<void> {
  if (inflight) {
    again = true;
    return inflight;
  }
  inflight = (async () => {
    do {
      again = false;
      await runOnce();
    } while (again);
  })().finally(() => {
    inflight = null;
  });
  return inflight;
}

async function runOnce(): Promise<void> {
  const current = bound;
  if (!current) return;
  const { db, jwt } = current;

  const cursorRow = await db.getFirstAsync<{ cursor: number }>('select cursor from sync_state where id = 1');
  const since = cursorRow?.cursor ?? 0;

  const push: Record<string, Record<string, unknown>[]> = {};
  const pushedStamp = new Map<string, string>();
  for (const table of syncTables) {
    const cols = wireColumns(table);
    const rows = await db.getAllAsync<Record<string, unknown>>(
      `select ${cols.join(', ')} from ${table.name} where dirty = 1 limit 500`,
    );
    if (rows.length) {
      push[table.name] = rows.map((row) => {
        const clean: Record<string, unknown> = {};
        for (const c of cols) if (row[c] !== null && row[c] !== undefined) clean[c] = row[c];
        clean.deleted_at = row.deleted_at ?? null;
        return clean;
      });
      for (const row of rows) pushedStamp.set(`${table.name}:${row.id}`, String(row.updated_at));
    }
  }

  const response = await fetch(`${apiBaseUrl()}/api/sync`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${jwt}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ since, push }),
  });
  if (response.status === 401) {
    current.onUnauthorized();
    return;
  }
  if (!response.ok) {
    const text = await response.text().catch(() => '');
    throw new Error(`Sync failed (${response.status}) ${text}`);
  }
  const body = (await response.json()) as { cursor: number; pull: Record<string, Record<string, unknown>[]> };
  if (bound !== current) return;

  await db.withExclusiveTransactionAsync(async (tx) => {
    // Pushed rows are clean unless they were edited again while we were away.
    for (const [key, stamp] of pushedStamp) {
      const [table, id] = key.split(':');
      await tx.runAsync(`update ${table} set dirty = 0 where id = ? and updated_at = ?`, id, stamp);
    }
    for (const table of syncTables) {
      const cols = [...wireColumns(table), 'seq'];
      for (const row of body.pull[table.name] ?? []) {
        const local = await tx.getFirstAsync<{ dirty: number; updated_at: string }>(
          `select dirty, updated_at from ${table.name} where id = ?`,
          String(row.id),
        );
        if (local?.dirty && local.updated_at > String(row.updated_at)) continue;
        const values = cols.map((c) => normalise(row[c]));
        await tx.runAsync(
          `insert into ${table.name} (${cols.join(', ')}, dirty) values (${cols.map(() => '?').join(', ')}, 0)
           on conflict (id) do update set ${cols.filter((c) => c !== 'id').map((c) => `${c} = excluded.${c}`).join(', ')}, dirty = 0`,
          ...values,
        );
      }
    }
    await tx.runAsync('update sync_state set cursor = ? where id = 1', body.cursor);
  });
  notifyChanged();
}

function normalise(value: unknown): string | number | null {
  if (value === null || value === undefined) return null;
  if (typeof value === 'number' || typeof value === 'string') return value;
  if (typeof value === 'boolean') return value ? 1 : 0;
  return JSON.stringify(value);
}
