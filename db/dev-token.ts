import { createPool } from './client.ts';
import { signUserJwt } from '../api/_lib/jwt.ts';

const pool = createPool();
const client = await pool.connect();
try {
  const inserted = await client.query(
    `insert into dadbod.users (google_sub, email, name)
     values ('dev-local', 'dev@dadbod.local', 'Dev')
     on conflict (google_sub) do update set email = excluded.email
     returning id, email`,
  );
  const user = inserted.rows[0] as { id: string; email: string };
  process.stdout.write(`${await signUserJwt(user)}\n`);
} finally {
  client.release();
  await pool.end();
}
