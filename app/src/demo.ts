import { Directory, File, Paths } from 'expo-file-system';
import { useEffect, useState } from 'react';
import { getDemo } from './api';
import { useSession } from './session';

export type DemoState =
  | { status: 'loading' }
  | { status: 'ready'; uri: string; steps: string[] }
  | { status: 'none' };

const RETRY_MISSING_MS = 3 * 86_400_000;

/**
 * Demo video for an exercise: downloaded once (through /api/demo), then
 * played from the phone's cache. Every lookup after the first is free.
 */
export function useDemo(exerciseId: string): DemoState {
  const { db, jwt } = useSession();
  const [state, setState] = useState<DemoState>({ status: 'loading' });

  useEffect(() => {
    let active = true;
    setState({ status: 'loading' });
    (async (): Promise<DemoState> => {
      const dir = new Directory(Paths.cache, 'demos');
      const file = new File(dir, `${exerciseId}.mp4`);
      const cached = await db.getFirstAsync<{ local_uri: string | null; steps: string | null; missing: number; checked_at: string }>(
        'select local_uri, steps, missing, checked_at from demo_cache where exercise_id = ?',
        exerciseId,
      );
      if (cached?.local_uri && file.exists) {
        return { status: 'ready', uri: file.uri, steps: JSON.parse(cached.steps ?? '[]') as string[] };
      }
      if (cached?.missing && Date.now() - Date.parse(cached.checked_at) < RETRY_MISSING_MS) return { status: 'none' };
      if (!jwt) return { status: 'none' };

      const info = await getDemo(jwt, exerciseId);
      const nowIso = new Date().toISOString();
      if (!info) {
        await db.runAsync(
          `insert into demo_cache (exercise_id, local_uri, steps, missing, checked_at) values (?, null, null, 1, ?)
           on conflict (exercise_id) do update set missing = 1, checked_at = excluded.checked_at`,
          exerciseId, nowIso,
        );
        return { status: 'none' };
      }
      dir.create({ idempotent: true, intermediates: true });
      const saved = await File.downloadFileAsync(info.video_url, file, { idempotent: true });
      await db.runAsync(
        `insert into demo_cache (exercise_id, local_uri, steps, missing, checked_at) values (?, ?, ?, 0, ?)
         on conflict (exercise_id) do update set local_uri = excluded.local_uri, steps = excluded.steps,
           missing = 0, checked_at = excluded.checked_at`,
        exerciseId, saved.uri, JSON.stringify(info.steps), nowIso,
      );
      return { status: 'ready', uri: saved.uri, steps: info.steps };
    })()
      .then((next) => {
        if (active) setState(next);
      })
      .catch(() => {
        // Offline or the server hiccupped: show the fallback, try again next time.
        if (active) setState({ status: 'none' });
      });
    return () => {
      active = false;
    };
  }, [db, jwt, exerciseId]);

  return state;
}
