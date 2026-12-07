# Dad Bod Declared: product spec

## Why

Sanjay is starting the gym in December 2026 to stay fit for weekend cricket (pace bowler and batter, with volleyball and badminton now and then). He trains four weekday evenings, 8:30–9:30 pm (up to 75 min), and has a slight knee niggle after a weekend of two or three T20 games. Gym apps track sets but know nothing about overs bowled or a knee that complains after cricket. This app does.

## Users

One person signs in with Google. The APK may be shared with family later, so all data is separate per user, as in AllSquare.

## Scope for v1

1. **Today.** The app knows the weekly plan and shows the next thing to do today.
2. **Workout player.** Step through warm-up, main work, finisher and cooldown, one exercise at a time. Each exercise shows a looping demo, two or three form cues and a breathing cue. Main lifts log weight × reps per set, prefilled from last time, with a rest timer. Knee-friendly swaps are one tap away.
3. **Journal.** A 30-second check-in on gym days: energy, sleep, soreness, knee pain, effort (taken from the workout), and an optional note.
4. **Weekend log.** Matches played, overs bowled, and knee pain afterwards.
5. **Reminders.** Local notifications with no server:
   - 8:00 pm on gym days: gym reminder
   - 9:45 pm on gym days: journal reminder, with a follow-up at 10:15 pm if the journal isn't done
   - Sunday 9:00 pm and Monday 8:00 am: weekend log
   - Every time can be changed in Me.
6. **Progression nudges.** When every set hits the top of the rep range, the next session suggests more weight (or less assistance on assisted pull-ups).
7. **Offline first.** Everything works in the gym without signal, then syncs.

Later: a progress screen (lift trends, weekly gym + cricket load, knee trend), a knee trend warning, editable plans, progress photos (Vercel Blob), and harder ab work after about 3 months.

## The programme (v1)

The programme is in `shared/program.ts`, and that file is the only copy.

- **Mon:** upper body + core
- **Tue:** lower body, knee-friendly
- **Wed:** rest
- **Thu:** full body + power
- **Fri:** steady cardio + mobility
- **Sat/Sun:** cricket

Weeks 1–2 cap every main exercise at 2 sets. From week 3, sets follow the plan.

## Stack

This is the same as AllSquare.

- `app/`: Expo SDK 57, expo-router, Android-only APK through EAS, expo-sqlite (offline), expo-secure-store (JWT), expo-notifications (reminders), expo-video plus expo-file-system (cached demos), Poppins.
- `api/`: Vercel Node functions. Google ID token verified with google-auth-library, app JWT signed with jose for 90 days, request bodies checked with zod.
- `db/`: Neon Postgres in its own Vercel project. Everything lives in schema `dadbod`.
- `shared/`: exercise catalogue, programme, schedule maths, progression, sync table definitions, theme. These are used by both the API and the app.

## Sync

The same model as AllSquare. Every synced row has `id` (uuid), `updated_at`, `deleted_at` (soft delete) and a server `seq` from one sequence. `POST /api/sync { since, push }` upserts the pushed rows (last write wins on `updated_at`, and a row belonging to another user is rejected), then returns every row for that user with `seq > since`. One list in `shared/syncTables.ts` describes the tables and columns for the server, the phone database and validation.

Synced tables: `sessions`, `set_logs`, `journal_entries`, `cricket_logs`, `body_metrics`.

## Exercise demos

Demos come from MuscleWiki (front-angle videos). Its free tier allows 500 API calls a month, and each video stream counts as a call, so each video is fetched only once:

1. The app asks `GET /api/demo?exercise=<id>`.
2. The API checks `dadbod.exercise_media`. On a miss, it searches MuscleWiki using the exercise's `mwQuery`, downloads the front video with the server key, stores it in Vercel Blob and records the URL.
3. The app downloads the Blob URL once into its cache folder and plays it from there.

About 45 exercises means about 90 calls once, then no more. Without `MUSCLEWIKI_API_KEY`, the API returns 404 and the app shows "Open on MuscleWiki" instead.

MuscleWiki publishes no terms on caching. That's fine for a personal app; check their licence before sharing the app outside the family.

## Environment

| Variable | Where | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | API | Neon connection string |
| `JWT_SECRET` | API | App JWT |
| `GOOGLE_CLIENT_ID` | API | Web OAuth client id (audience check) |
| `MUSCLEWIKI_API_KEY` | API | Demo lookup (optional) |
| `BLOB_READ_WRITE_TOKEN` | API | Vercel Blob for cached demos (added automatically when Blob is connected) |
| `EXPO_PUBLIC_API_BASE_URL` | App | e.g. `https://dad-bod-brown.vercel.app` |
| `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` | App | Same value as `GOOGLE_CLIENT_ID` |

Package name: `com.sanjay.dadbod`.
