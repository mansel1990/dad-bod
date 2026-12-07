import type { PoolClient } from '@neondatabase/serverless';
import { syncTables, wireColumns, type SyncTable } from '../shared/syncTables.js';
import { withTransaction } from './_lib/db.js';
import { HttpError } from './_lib/errors.js';
import { api, readJson, requireUser, sendJson } from './_lib/http.js';
import { syncSchema, zodHttpError, type SyncBody, type SyncRow } from './_lib/schemas.js';

function pgFailure(error: unknown, id: string): never {
  if (error instanceof HttpError) throw error;
  const code = (error as { code?: string }).code;
  if (code === '23503') throw new HttpError(422, 'referenced row not found', id);
  if (code === '23505') throw new HttpError(422, 'conflicts with an existing row', id);
  if (code === '23514') throw new HttpError(422, 'row failed a check constraint', id);
  throw error;
}

/** Last write wins on updated_at. Rows of another user are refused. */
async function upsert(client: PoolClient, userId: string, table: SyncTable, row: SyncRow): Promise<void> {
  const cols = wireColumns(table);
  const insertCols = ['user_id', ...cols];
  const values = [userId, ...cols.map((c) => row[c] ?? null)];
  const placeholders = values.map((_, i) => `$${i + 1}`).join(', ');
  const updates = cols.filter((c) => c !== 'id').map((c) => `${c} = excluded.${c}`).join(', ');
  try {
    await client.query('savepoint row_upsert');
    const result = await client.query(
      `insert into dadbod.${table.name} (${insertCols.join(', ')})
       values (${placeholders})
       on conflict (id) do update set ${updates}
       where ${table.name}.user_id = excluded.user_id
         and ${table.name}.updated_at <= excluded.updated_at
       returning id`,
      values,
    );
    await client.query('release savepoint row_upsert');
    if ((result.rowCount ?? 0) > 0) return;
    const owner = await client.query(`select user_id from dadbod.${table.name} where id = $1`, [row.id]);
    if (owner.rows[0] && owner.rows[0].user_id !== userId) {
      throw new HttpError(422, 'row belongs to another user', row.id);
    }
    // Otherwise the server copy is newer; the client gets it on pull.
  } catch (error) {
    pgFailure(error, row.id);
  }
}

async function pullSince(client: PoolClient, userId: string, since: number) {
  let cursor = since;
  const pull: Record<string, unknown[]> = {};
  for (const table of syncTables) {
    const cols = [...wireColumns(table), 'seq'];
    const result = await client.query(
      `select ${cols.join(', ')} from dadbod.${table.name}
       where user_id = $1 and seq > $2 order by seq limit 5000`,
      [userId, since],
    );
    pull[table.name] = result.rows;
    for (const row of result.rows) if (row.seq > cursor) cursor = row.seq;
  }
  return { cursor, pull };
}

export default api(async (req, res) => {
  if (req.method !== 'POST') throw new HttpError(405, 'method not allowed');
  const user = await requireUser(req);
  const body = await readJson(req);
  const parsed = syncSchema.safeParse(body);
  if (!parsed.success) throw zodHttpError(parsed.error, body);
  const data = parsed.data as SyncBody;

  const result = await withTransaction(async (client) => {
    const exists = await client.query('select 1 from dadbod.users where id = $1', [user.id]);
    if (!exists.rowCount) throw new HttpError(401, 'invalid or expired token');
    // syncTables is ordered so parents (sessions) come before children (set_logs).
    for (const table of syncTables) {
      for (const row of data.push[table.name] ?? []) await upsert(client, user.id, table, row);
    }
    return pullSince(client, user.id, data.since);
  });
  sendJson(res, 200, result);
});
