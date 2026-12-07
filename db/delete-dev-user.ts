import { createPool } from './client.ts';

const pool = createPool();
const client = await pool.connect();
try {
  await client.query('BEGIN');
  const found = await client.query(`select id from dadbod.users where google_sub = 'dev-local'`);
  const id = found.rows[0]?.id as string | undefined;
  if (id) {
    for (const table of ['set_logs', 'sessions', 'journal_entries', 'cricket_logs', 'body_metrics']) {
      await client.query(`delete from dadbod.${table} where user_id = $1`, [id]);
    }
    await client.query('delete from dadbod.users where id = $1', [id]);
  }
  await client.query('COMMIT');
  console.log(id ? 'dev user deleted' : 'no dev user');
} catch (error) {
  await client.query('ROLLBACK');
  throw error;
} finally {
  client.release();
  await pool.end();
}
