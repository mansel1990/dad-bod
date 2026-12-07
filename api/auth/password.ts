import { withTransaction } from '../_lib/db.js';
import { HttpError } from '../_lib/errors.js';
import { api, readJson, sendJson } from '../_lib/http.js';
import { signUserJwt } from '../_lib/jwt.js';
import { hashPassword, verifyPassword } from '../_lib/password.js';
import { passwordAuthSchema, zodHttpError } from '../_lib/schemas.js';

type UserRow = { id: string; email: string; name: string | null; program_start: string; password_hash: string | null };

/** Optional allow-list: ALLOWED_EMAILS="a@x.com,b@y.com". Unset = anyone can create an account. */
function allowed(email: string): boolean {
  const list = process.env.ALLOWED_EMAILS?.split(',').map((e) => e.trim().toLowerCase()).filter(Boolean) ?? [];
  return list.length === 0 || list.includes(email);
}

/**
 * POST /api/auth/password { mode: 'signin' | 'signup', email, password, name? } → { jwt, user }
 */
export default api(async (req, res) => {
  if (req.method !== 'POST') throw new HttpError(405, 'method not allowed');
  const body = await readJson(req);
  const parsed = passwordAuthSchema.safeParse(body);
  if (!parsed.success) throw zodHttpError(parsed.error, body);
  const { mode, password, name } = parsed.data;
  const email = parsed.data.email.trim().toLowerCase();

  const user = await withTransaction(async (db) => {
    const found = await db.query(
      'select id, email, name, program_start, password_hash from dadbod.users where lower(email) = $1',
      [email],
    );
    const existing = found.rows[0] as UserRow | undefined;

    if (mode === 'signin') {
      // Same message for unknown email and wrong password.
      if (!existing || !(await verifyPassword(password, existing.password_hash))) {
        throw new HttpError(401, 'Email or password is wrong');
      }
      return existing;
    }

    if (!allowed(email)) throw new HttpError(403, 'This email is not allowed to sign up');
    if (existing?.password_hash) throw new HttpError(409, 'An account with this email already exists. Sign in instead.');
    const hash = await hashPassword(password);
    const saved = existing
      ? await db.query(
          `update dadbod.users set password_hash = $2, name = coalesce($3, name) where id = $1
           returning id, email, name, program_start, password_hash`,
          [existing.id, hash, name ?? null],
        )
      : await db.query(
          `insert into dadbod.users (email, name, password_hash) values ($1, $2, $3)
           returning id, email, name, program_start, password_hash`,
          [email, name ?? null, hash],
        );
    return saved.rows[0] as UserRow;
  });

  const jwt = await signUserJwt({ id: user.id, email: user.email });
  sendJson(res, 200, { jwt, user: { id: user.id, email: user.email, name: user.name, program_start: user.program_start } });
});
