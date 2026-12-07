# Dad Bod Declared

A gym app built around weekend cricket: a weekly programme, a workout player with demos and breathing cues, a 30-second journal with reminders, and a weekend overs log. Android only, offline first. Same stack and layout as AllSquare.

- `docs/PRD.md`: what it does and why
- `docs/DESIGN.md`: colours, type, and the one-action-per-screen rule
- `shared/`: programme, exercises, schedule maths, progression, sync table list, theme. This is the only copy, and both the API and the app use it.
- `api/`: Vercel functions (`auth/password`, `me`, `sync`, `demo`). Helpers are in `api/_lib/`.
- `db/migrations/`: schema `dadbod` only
- `app/`: the Expo app (`com.sanjay.dadbod`)

## Setup

Node 22.

```powershell
copy .env.example .env      # fill in the values below
npm install
npm test
npm run migrate
```

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Neon connection string from this Vercel project's own database |
| `JWT_SECRET` | `node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"` |
| `ALLOWED_EMAILS` | Optional. Comma list of emails allowed to create an account |
| `MUSCLEWIKI_API_KEY` | Optional. Free key from api.musclewiki.com, used for demo videos |
| `BLOB_READ_WRITE_TOKEN` | Optional. Added automatically when Vercel Blob is connected to the project |

Add the same variables in the Vercel project settings, then deploy (`npx vercel --prod`, or push to `main` once the repo is connected).

## API

| Method | Path | Auth |
| --- | --- | --- |
| POST | `/api/auth/password` | `{ mode: signin\|signup, email, password, name? }` → `{ jwt, user }` |
| GET, PATCH | `/api/me` | Bearer. PATCH `{ name?, program_start? }` |
| POST | `/api/sync` | Bearer. `{ since, push }` → `{ cursor, pull }` |
| GET | `/api/demo?exercise=<id>` | Bearer. `{ video_url, steps }`, or 404 if there is no demo |

To test with curl, run `npm run dev-token` for a local JWT (no sign-in needed), then call `/api/sync` with `{"since":0,"push":{}}`. Afterwards, `npm run delete-dev-user` removes the dev user.

## Android app

From `app/`:

```powershell
npm install
npx eas-cli init            # paste the project id into app.config.ts → extra.eas
npx eas-cli build --profile development --platform android
npx expo start              # phone on the same wifi, open the dev client
```


## Changing the programme

Edit `shared/program.ts` (and `shared/exercises.ts` for a new movement), then run `npm test`. The test checks that every exercise and swap exists. If the change is big, bump `PROGRAM_VERSION`, because sessions record which version they used.
