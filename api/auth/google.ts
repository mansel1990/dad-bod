import { OAuth2Client } from 'google-auth-library';
import { withTransaction } from '../_lib/db.js';
import { HttpError } from '../_lib/errors.js';
import { api, readJson, sendJson } from '../_lib/http.js';
import { signUserJwt } from '../_lib/jwt.js';
import { googleAuthSchema, zodHttpError } from '../_lib/schemas.js';

type UserRow = { id: string; email: string; name: string | null; program_start: string };

export default api(async (req, res) => {
  if (req.method !== 'POST') throw new HttpError(405, 'method not allowed');
  const audience = process.env.GOOGLE_CLIENT_ID;
  if (!audience) throw new HttpError(500, 'GOOGLE_CLIENT_ID is required');

  const body = await readJson(req);
  const parsed = googleAuthSchema.safeParse(body);
  if (!parsed.success) throw zodHttpError(parsed.error, body);

  let payload: { sub?: string; email?: string; name?: string } | undefined;
  try {
    const ticket = await new OAuth2Client(audience).verifyIdToken({ idToken: parsed.data.idToken, audience });
    payload = ticket.getPayload();
  } catch {
    throw new HttpError(401, 'Google ID token was rejected');
  }
  if (!payload?.sub || !payload.email) throw new HttpError(422, 'Google token is missing a subject or email');

  const { sub, email } = payload;
  const name = payload.name ?? null;
  const user = await withTransaction(async (db) => {
    const result = await db.query(
      `insert into dadbod.users (google_sub, email, name)
       values ($1, $2, $3)
       on conflict (google_sub) do update set email = excluded.email
       returning id, email, name, program_start`,
      [sub, email, name],
    );
    return result.rows[0] as UserRow;
  });
  const jwt = await signUserJwt({ id: user.id, email: user.email });
  sendJson(res, 200, { jwt, user });
});
