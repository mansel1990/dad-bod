import type { PoolClient } from '@neondatabase/serverless';
import { withTransaction } from './_lib/db.js';
import { HttpError } from './_lib/errors.js';
import { api, readJson, requireUser, sendJson } from './_lib/http.js';
import { patchMeSchema, zodHttpError } from './_lib/schemas.js';

async function loadUser(client: PoolClient, id: string) {
  const result = await client.query(
    'select id, username, name, program_start from dadbod.users where id = $1',
    [id],
  );
  if (!result.rows[0]) throw new HttpError(401, 'invalid or expired token');
  return result.rows[0];
}

export default api(async (req, res) => {
  const caller = await requireUser(req);
  if (req.method === 'GET') {
    sendJson(res, 200, await withTransaction((c) => loadUser(c, caller.id)));
    return;
  }
  if (req.method !== 'PATCH') throw new HttpError(405, 'method not allowed');
  const body = await readJson(req);
  const parsed = patchMeSchema.safeParse(body);
  if (!parsed.success) throw zodHttpError(parsed.error, body);
  const user = await withTransaction(async (c) => {
    await c.query(
      `update dadbod.users
       set name = coalesce($2, name), program_start = coalesce($3::date, program_start)
       where id = $1`,
      [caller.id, parsed.data.name ?? null, parsed.data.program_start ?? null],
    );
    return loadUser(c, caller.id);
  });
  sendJson(res, 200, user);
});
