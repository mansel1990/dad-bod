import { withTransaction } from '../_lib/db.js';
import { HttpError } from '../_lib/errors.js';
import { api, readJson, sendJson } from '../_lib/http.js';
import { signUserJwt } from '../_lib/jwt.js';
import { hashPassword, verifyPassword } from '../_lib/password.js';
import { passwordAuthSchema, zodHttpError } from '../_lib/schemas.js';

type UserRow = { id: string; username: string; name: string | null; program_start: string; password_hash: string | null };

/**
 * POST /api/auth/password { mode: 'signin' | 'signup', username, password } → { jwt, user }
 */
export default api(async (req, res) => {
  if (req.method !== 'POST') throw new HttpError(405, 'method not allowed');
  const body = await readJson(req);
  const parsed = passwordAuthSchema.safeParse(body);
  if (!parsed.success) throw zodHttpError(parsed.error, body);
  const { mode, username, password } = parsed.data;

  const user = await withTransaction(async (db) => {
    const found = await db.query(
      'select id, username, name, program_start, password_hash from dadbod.users where lower(username) = $1',
      [username],
    );
    const existing = found.rows[0] as UserRow | undefined;

    if (mode === 'signin') {
      if (!existing || !(await verifyPassword(password, existing.password_hash))) {
        throw new HttpError(401, 'Username or password is wrong');
      }
      return existing;
    }

    if (existing) throw new HttpError(409, 'That username is taken. Sign in instead?');
    const name = username.charAt(0).toUpperCase() + username.slice(1);
    const saved = await db.query(
      `insert into dadbod.users (username, name, password_hash) values ($1, $2, $3)
       returning id, username, name, program_start, password_hash`,
      [username, name, await hashPassword(password)],
    );
    return saved.rows[0] as UserRow;
  });

  const jwt = await signUserJwt({ id: user.id, username: user.username });
  sendJson(res, 200, { jwt, user: { id: user.id, username: user.username, name: user.name, program_start: user.program_start } });
});
