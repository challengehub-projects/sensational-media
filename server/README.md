# Sensational Media Backend (server)

Express + TypeScript API for Sensational Media.

## Stack
- **Express 5** (REST API)
- **Neon Postgres** (pooled connection via `pg` + Drizzle ORM)
- **Cloudflare R2** (S3-compatible) for image uploads (presigned PUT)
- **Web Push (`web-push` / VAPID)** for native browser push notifications (legacy Firebase Admin kept optional)

## Setup

```bash
cd server
npm install
cp .env.example .env
# fill in .env
npm run dev
```

Server runs on `http://localhost:4000` by default.

## Important env notes

- `DATABASE_URL`: use the **Neon pooled** connection string (host contains `-pooler`). SSL is required (handled in code).
- R2: create a bucket, create an S3 API token (Access Key ID/Secret), and set a public base URL (`R2_PUBLIC_URL`) (custom domain or r2.dev).
- **Web Push (native browser notifications)**: set `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, and `VAPID_SUBJECT` (a `mailto:` email such as `mailto:admin@sensationalmedia.ng`). Generate keys once with `npm run push:keys` (or `npx web-push generate-vapid-keys`). Never commit `VAPID_PRIVATE_KEY`.
- Run the Web Push database migration with `npm run db:migrate:push` (or `npx drizzle-kit push`, or run `migrations/001_web_push.sql` in Neon SQL Editor). Tables also self-create safely on first push request.

## Web Push API (native VAPID)

Public (no login):
- `GET /api/notifications/push/config` → `{ enabled, publicKey }` (public key only; frontend uses `NEXT_PUBLIC_VAPID_PUBLIC_KEY` or falls back to this endpoint)
- `POST /api/notifications/push/subscribe` → `{ endpoint, keys: { p256dh, auth }, userAgent? }` (upserts by unique `endpoint`, no duplicates)
- `POST /api/notifications/push/unsubscribe` → `{ endpoint }`

Admin (Bearer token):
- `GET /api/admin/push/stats` → `{ totalSubscribers, activeSubscribers, vapidConfigured, publicKey }`
- `POST /api/admin/notifications/send` (or `/api/admin/push/broadcast`) → `{ title, body, url?, image? }` — starts background broadcast, returns immediately with log row
- `GET /api/admin/push/broadcasts` → `{ items }` history (`title`, `body`, `url`, `image`, `sent_count`/`sentCount`, `failed_count`/`failedCount`, `removed_count` (404/410 auto-deleted), `sent_at`, `sent_by`, `status`)
- Post create/edit (`/api/admin/posts`) accepts optional `sendPush` (default `false`), `pushTitle`, `pushBody`. Push only sends when `sendPush === true` and the post is `published`.

## Frontend env (optional)
- `NEXT_PUBLIC_VAPID_PUBLIC_KEY` on Vercel — optional! If not set, the frontend automatically fetches the public key from `GET https://dsm-server-gu92.onrender.com/api/notifications/push/config`, so you only **must** set the 3 `VAPID_*` vars on Render.
- Service worker is served at `/push-sw.js` (route `frontend/src/app/push-sw.js/route.ts`) with no caching of pages.

## Scripts

- `npm run dev` - watch mode
- `npm run build` / `npm start`
- `npm run db:generate` - generate migrations from schema
- `npm run db:migrate` - run migrations
- `npm run db:push` - push schema directly (dev)

## API overview

Public:
- `GET /api/health`
- `GET /api/posts` `?category=&q=&status=published&limit=&offset=`
- `GET /api/posts/trending`
- `GET /api/posts/:slug`
- `GET /api/posts/:slug/related`
- `POST /api/posts/:slug/view`
- `POST /api/posts/:slug/like` `{ "action": "like" | "unlike" }`
- `GET /api/comments/post/:slug`
- `POST /api/comments/post/:slug` `{ authorName?, body, deviceId? }` (goes to pending moderation)
- `POST /api/subscribers/subscribe` `{ email }`
- `POST /api/subscribers/unsubscribe` `{ email }`
- `POST /api/notifications/register` `{ token, platform?, deviceId?, userAgent? }`
- `POST /api/notifications/unregister` `{ token }`

Admin (Bearer token from `/api/admin/login`):
- `POST /api/admin/login`
- `GET/POST/PATCH/DELETE /api/admin/posts...`
- `GET /api/admin/comments/pending`, `PATCH /api/admin/comments/:id`, `DELETE /api/admin/comments/:id`
- `GET /api/admin/subscribers`
- `POST /api/admin/notifications/send`
- `GET /api/admin/notifications/logs`
- `POST /api/uploads/presign` (returns presigned R2 PUT URL)

## Notification behavior (product note)
- Push is **native Web Push (VAPID)** via the `web-push` library — standard browser `PushSubscription` (`endpoint`, `p256dh`, `auth`), not FCM tokens.
- Legacy `/api/notifications/register` FCM endpoints remain for backwards compatibility, but new broadcasts use `push_subscriptions` and `web-push`.
- Bottom prompt only appears after 18s on site or 40% article scroll, respects 7-day snooze (max 3 dismissals) and 30-day silence when browser permission is denied.
