import { createPool } from './client.ts';
import { signUserJwt } from '../api/_lib/jwt.ts';

const pool = createPool();
const client = await pool.connect();
try {
  const inserted = await client.query(
    `insert into dadbod.users (username, name) values ('dev', 'Dev')
     on conflict ((lower(username))) do update set name = excluded.name
     returning id, username`,
  );
  const user = inserted.rows[0] as { id: string; username: string };
  process.stdout.write(`${await signUserJwt(user)}\n`);
} finally {
  client.release();
  await pool.end();
}
