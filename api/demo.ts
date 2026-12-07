import { put } from '@vercel/blob';
import { exercises } from '../shared/exercises.js';
import { withTransaction } from './_lib/db.js';
import { HttpError } from './_lib/errors.js';
import { api, requireUser, sendJson } from './_lib/http.js';

const MW = 'https://api.musclewiki.com';

type MwVideo = { url: string | null; angle: string; gender: string };
type MwExercise = { id: number; name: string; steps?: string[]; videos?: MwVideo[] };

function absolute(url: string): string {
  return url.startsWith('http') ? url : `${MW}${url.startsWith('/') ? '' : '/'}${url}`;
}

function pickVideo(videos: MwVideo[] = []): string | null {
  const order = [['male', 'front'], ['female', 'front'], ['male', 'side'], ['female', 'side']];
  for (const [gender, angle] of order) {
    const hit = videos.find((v) => v.gender === gender && v.angle === angle && v.url);
    if (hit?.url) return absolute(hit.url);
  }
  return null;
}

/**
 * GET /api/demo?exercise=<id> → { video_url, steps }
 * Fetches a MuscleWiki video once, stores it in Vercel Blob, and caches the URL.
 */
export default api(async (req, res) => {
  if (req.method !== 'GET') throw new HttpError(405, 'method not allowed');
  await requireUser(req);
  const id = new URL(req.url ?? '', 'http://x').searchParams.get('exercise') ?? '';
  const ex = exercises[id];
  if (!ex) throw new HttpError(404, 'unknown exercise');

  const cached = await withTransaction((c) =>
    c.query('select video_url, steps from dadbod.exercise_media where exercise_id = $1', [id]),
  );
  if (cached.rows[0]?.video_url) {
    sendJson(res, 200, cached.rows[0]);
    return;
  }

  const key = process.env.MUSCLEWIKI_API_KEY;
  if (!key || !ex.mwQuery || !process.env.BLOB_READ_WRITE_TOKEN) throw new HttpError(404, 'no demo available');

  const search = await fetch(`${MW}/search?q=${encodeURIComponent(ex.mwQuery)}&limit=5`, {
    headers: { 'X-API-Key': key },
  });
  if (!search.ok) throw new HttpError(502, `MuscleWiki search failed (${search.status})`);
  const results = (await search.json()) as MwExercise[];
  const wanted = ex.mwQuery.toLowerCase();
  const match = results.find((r) => r.name.toLowerCase() === wanted) ?? results[0];
  const source = match ? pickVideo(match.videos) : null;
  if (!match || !source) throw new HttpError(404, 'no demo available');

  const video = await fetch(source, { headers: { 'X-API-Key': key } });
  if (!video.ok) throw new HttpError(502, `MuscleWiki video failed (${video.status})`);
  const blob = await put(`demos/${id}.mp4`, Buffer.from(await video.arrayBuffer()), {
    access: 'public',
    contentType: 'video/mp4',
    allowOverwrite: true,
  });

  const row = { video_url: blob.url, steps: match.steps ?? [] };
  await withTransaction((c) =>
    c.query(
      `insert into dadbod.exercise_media (exercise_id, mw_id, video_url, steps)
       values ($1, $2, $3, $4)
       on conflict (exercise_id) do update set mw_id = excluded.mw_id,
         video_url = excluded.video_url, steps = excluded.steps, fetched_at = now()`,
      [id, match.id, row.video_url, JSON.stringify(row.steps)],
    ),
  );
  sendJson(res, 200, row);
});
