# Product Requirements Document — Sensational Media

**Tagline:** *FUTO Gist, As E Hot.*

| Field | Value |
| --- | --- |
| Product name | Sensational Media |
| Owners | Great Ajoku + MSROC Team |
| Document version | 1.0 |
| Last updated | 16 December 2026 |
| Status | Approved for V1 build |
| Target launch | 4 weeks from kickoff |
| Platforms | Desktop/laptop web browsers, mobile web browsers (Android + iOS) |

---

## 1. Product Overview, Problem Statement, Goals & KPIs

### 1.1 Product Overview

Sensational Media is a lightweight, fast, mobile-first social blog and entertainment website for the Federal University of Technology Owerri (FUTO) and the wider Nigerian audience. It combines:

- A modern news/entertainment blog (categories: Entertainment, FUTO Gist, News, Sports, Videos).
- Instagram-style 1–4 photo swipe galleries on posts.
- Instant WhatsApp sharing on mobile and desktop via pre-filled text and rich OpenGraph link previews.
- A browser push notification system with a WhatsApp Channel fallback.
- A fast, single-page web admin dashboard for publishing in under 30 seconds.

The product is designed for Nigerian network conditions (MTN/Airtel 3G/4G): pages must feel instant, images must be small, and no login is required to read.

### 1.2 Problem Statement

1. **Fragmented, slow information.** FUTO students and Nigerians get campus gist and entertainment news from scattered WhatsApp forwards, Instagram pages, and slow WordPress blogs that are heavy on data and hard to read on 3G.
2. **No reliable, shareable archive.** Gist disappears in chats; there is no canonical link with a rich preview that can be shared instantly on WhatsApp.
3. **Publishing friction.** Campus editors need to publish a post with images in under 30 seconds, not fight a slow CMS.
4. **Monetization without ruining UX.** Owners need AdSense eligibility and sponsorship revenue without blocking content or slowing the site.
5. **Re-engagement.** Without logins, the site needs privacy-friendly, non-intrusive ways to bring readers back (browser push + WhatsApp Channel).

### 1.3 Goals

1. Become the fastest, most-shared FUTO gist and entertainment destination on both phone and desktop.
2. Make sharing to WhatsApp a one-tap action with a rich, hot-looking link preview.
3. Let admins publish a complete 1–4 image post in **under 30 seconds**.
4. Build a permission-based newsletter and push audience without intrusive popups.
5. Reach monetization thresholds without compromising sub-2-second page loads.

### 1.4 Three-Month KPIs

| KPI | Target | Measurement |
| --- | --- | --- |
| Monthly website visitors | **5,000** | Unique devices (GA4 + `post_views` device dedupe) by end of month 3 |
| Email subscribers | **500** | Active rows in `subscribers` by end of month 3 |
| Google AdSense approval | **Within 2 months** | Approved AdSense account; ad slots live on post pages |
| Admin publish time | **< 30 seconds** | Median time from "New Post" to "Published" in admin analytics |
| Page load (3G/4G) | **< 2 s LCP** | Core Web Vitals field data / Lighthouse mobile throttling |
| WhatsApp shares | Baseline + tracked | Share link UTM (`utm_source=whatsapp`) in analytics |

### 1.5 Non-Goals for V1

- No user accounts for readers (no passwords, no profiles, no comments login).
- No video hosting: **YouTube URL embeds only** in V1.
- No native mobile apps.
- No ads network other than Google AdSense in V1.
- No moderator role active in V1 (schema and permissions reserved).

---

## 2. Tech Stack

| Layer | Technology | Hosting / Notes |
| --- | --- | --- |
| Frontend website | **Next.js 14+ (App Router), TypeScript, Tailwind CSS** | **Vercel**; ISR/static rendering for public pages |
| Backend API | **Node.js + Express REST API** | **Render**; `/api/health` keep-alive endpoint |
| Database | **Neon PostgreSQL** | **US East** region; connection pooling via Neon pooler |
| Image storage & CDN | **Cloudflare R2** (S3-compatible via `@aws-sdk/client-s3`) | Custom public domain, **zero egress fees** |
| Image processing | **Sharp** | Resize to **800px max width**, convert to **WebP <150KB** before upload |
| Video | **YouTube URL embeds only** | No direct uploads in V1 |
| Newsletter email | **Resend API** | Welcome email on signup; weekly Sunday top-3 digest; one-click unsubscribe; stay within **100 emails/day** free tier |
| Push notifications | **Browser Web Push API (VAPID)** | Soft-ask prompt; WhatsApp Channel fallback |
| Auth | bcrypt password hashing, **7-day JWT** | Admin-only |
| Caching/CDN | Vercel Edge + R2 custom domain | Immutable image URLs with cache headers |

---

## 3. User Roles & Permissions

### 3.1 Guest Reader (default)

- **No login required.** All public content is readable without an account.
- On first visit, the frontend generates a `device_id` (UUID) and stores it in `localStorage` as `sm_device_id`.
- The `device_id` is sent as the `X-Device-Id` header on soft-tracking calls (views, likes, comments, push subscribe).
- Used for: unique 24-hour post views, one like per device, comment identity, strike counting, and blocked-device enforcement.
- Soft tracking only: no personal data, no cookies for advertising beyond AdSense.

### 3.2 Admin

- Credentials: **email + bcrypt-hashed password**.
- Successful login returns a **JWT valid for 7 days** (`HS256`, payload: `sub`, `email`, `role`, `iat`, `exp`).
- JWT sent as `Authorization: Bearer <token>` on all `/api/admin/*` routes.
- Permissions: create/edit/delete posts, pin hero, manage comments and blocked devices, broadcast newsletter/push, edit site settings, view analytics.

### 3.3 Future Moderator (reserved, not active in V1)

- Same JWT flow, `role = moderator`.
- **Can only access comment moderation endpoints** (approve, bulk approve, delete, strike).
- Cannot publish, delete posts, broadcast, or change settings.
- Schema (`admins.role`) and API middleware already support this role so V1 needs no migration.

### 3.4 Permission Matrix

| Action | Guest | Admin | Moderator (future) |
| --- | --- | --- | --- |
| Read posts, browse categories, search | ✅ | ✅ | ✅ |
| Like, comment, receive push | ✅ | ✅ | ✅ |
| Create/edit/delete posts | ❌ | ✅ | ❌ |
| Pin hero post | ❌ | ✅ | ❌ |
| Moderate / block devices | ❌ | ✅ | ✅ |
| Newsletter / push broadcast | ❌ | ✅ | ❌ |
| Site settings | ❌ | ✅ | ❌ |

---

## 4. Frontend Website Pages & UX

### 4.1 Global Design Language

- Colors: **SENSATIONAL** in red (`#E11D2A`), **MEDIA** in black (`#0B0B0B`), white background, red accents.
- Typography: system/Geist-style sans, high contrast, readable at 14–16px on mobile.
- Layout: max-width container (~1200px), responsive grid; single-column on phones.
- Performance: minimal client JS, Tailwind CSS purged, next/image with R2 WebP sources, prefetch only above-the-fold links.

### 4.2 Home (`/`)

- **Sticky header** with:
  - Logo: **SENSATIONAL** (red) + **MEDIA** (black).
  - Search bar (routes to `/search?q=`).
  - Category navigation: Entertainment, FUTO Gist, News, Sports, Videos.
  - WhatsApp Channel link icon on mobile.
- **Pinned Hero post**: black/red gradient overlay on image, large headline, excerpt, category chip, "Read gist →" CTA, reading time. Data from `site_settings.hero_post_id` or latest `pinned_hero = true` post.
- **Latest Posts** responsive grid (2-col tablet, 3-col desktop, 1-col mobile): thumbnail, category, title, excerpt, date, reading time, comment count.
- **"Most Read This Week" Top 5** trending section/sidebar: ranked by `post_views` in the last 7 days, deduped by device.
- **Sunday newsletter signup box**: email input, inline validation, success/error state, privacy note.
- **WhatsApp Channel footer**: persistent join CTA with QR-style icon on desktop and deep link on mobile.
- AdSense placeholder (if approved) below hero and above footer.

### 4.3 Post Detail (`/post/[slug]`)

- **Dynamic OpenGraph metadata** (generated server-side from post data):
  - `og:title`, `og:description`, `og:image` (R2 WebP, 1200×630 crop variant), `og:url`, `og:type=article`, `twitter:card=summary_large_image`.
  - Guarantees rich WhatsApp link previews for instant sharing.
- **Interactive 1–4 image gallery carousel**:
  - Swipe on touch, arrow buttons + dot indicators on desktop, keyboard arrows, lazy-loaded images, caption/alt text.
  - Images served from R2 custom domain, WebP, ≤800px width, <150KB each.
- **Rich text body**: headings, paragraphs, lists, quotes, bold/italic, inline links; YouTube embed block from URL only.
- **Action bar** (sticky on mobile after hero):
  - Like toggle (optimistic UI, `X-Device-Id`).
  - Comment jump (scrolls to `#comments`).
  - **WhatsApp share** with pre-filled text: `Check this FUTO gist 🔥 [Title] [Link]` (uses `wa.me/?text=` / `api.whatsapp.com/send?text=`).
  - Facebook share, X share, Copy Link (with toast).
- **AdSense slots**: Top (below title), Mid (after ~50% of body), Bottom (after body, before comments). Slots hidden gracefully if AdSense unapproved.
- **Comments section**: loads approved comments, shows `Comments Locked 🔒` / hidden states per `comment_mode`, anti-spam hints, sort newest first, pagination.
- **Related Posts**: same category, exclude current, 3–4 items.

### 4.4 Category (`/category/[name]`)

- Allowed names: `entertainment`, `futo-gist`, `news`, `sports`, `videos`.
- Hero strip with category name and description; filtered post grid; pagination/infinite scroll fallback comfortably on 3G.

### 4.5 Search (`/search?q=`)

- Header search submits here; server-side filtering over title, excerpt, body, and tags.
- Results list with highlighted query, empty state with suggestions ("Browse FUTO Gist"), category quick filters.

### 4.6 Soft Push Prompt (site-wide)

- Trigger after **2 posts read** OR **60 seconds on site** (whichever first), only once per device.
- Non-intrusive bottom card: "Get FUTO gist hot off the press 🔥" with Allow / Not now.
- If declined or unsupported, show WhatsApp Channel fallback link; never re-prompt for 30 days.

---

## 5. Comment & Anti-Spam Moderation System

### 5.1 Per-Post Comment Modes

| Mode | Behavior |
| --- | --- |
| `open` | Comments accepted; new comments enter moderation queue (`pending`) then appear once approved. |
| `locked` | Input replaced with **Comments Locked 🔒** message; existing approved comments remain visible. |
| `off` | Comments section hidden entirely. |

### 5.2 Automated Robot Filter (on `POST /comments`)

Reject or flag before inserting:

1. **Links/URLs**: any `http(s)://`, `www.`, bare domains, or invite links in comment body.
2. **Profanity**: configurable banned-word list (case/punctuation-normalized).
3. **Banned devices**: `device_id` present in `blocked_devices` with active block.
4. **Spam bursts**: **more than 3 comments per minute from one device → auto-ban** (permanent flag in `blocked_devices`, reason `spam_burst`).
5. Rate limit: 10 requests/min per IP for comment endpoints at the edge/Express layer.

### 5.3 Admin Moderation Queue

- `/admin/comments?status=pending` with post title, device_id, body, timestamp, auto-flag reason.
- Actions:
  - **Single Approve** → sets `status = approved`.
  - **Bulk Approve** (checkbox selection) → bulk `status = approved`.
  - **Delete** → removes comment and applies first strike logic.
  - **Escalate** → manual ban/warn controls.

### 5.4 Three-Strike Device Escalation

| Strike | Action |
| --- | --- |
| 1st | Comment deleted, device `strike_count = 1`, no block. |
| 2nd | Comment deleted, device warned (stored flag + visible notice), `strike_count = 2`. |
| 3rd | Comment deleted, **7-day block** (`blocked_until = now + 7 days`), `strike_count = 3`. |
| Threat/violence | **Immediate permanent ban**, bypasses strike counter (`permanent = true`). |

Strike state lives in `blocked_devices` keyed by `device_id`; repeat offenders are blocked at the API layer before spam checks run.

---

## 6. Web Admin Dashboard (`/admin`)

Login page (`/admin/login`) → email + password → 7-day JWT stored in `httpOnly`, `secure`, `sameSite=strict` cookie (and returned in body for API clients).

### 6.1 Analytics Overview

- Cards: 7-day views, unique devices, likes, comments pending, subscribers, push subscribers.
- Simple charts (views per day, top posts), all from `/api/admin/analytics`.
- Publish-time metric: median seconds from post create to publish.

### 6.2 30-Second Post Creator / Editor

- Fields: title (slug auto-generated, editable), category, excerpt, rich text body, YouTube URL (optional), tags.
- **1–4 image drag-and-drop** with instant preview and order controls; sharp pipeline on upload.
- Toggles: **Pin as Hero**, comment mode (open/locked/off), publish now / save draft.
- "Publish" → single API call; target median **<30 seconds** from open to live.
- Edit replaces images: old R2 objects deleted after successful commit; delete post deletes all its objects.

### 6.3 Comment Moderation

Pending queue with single approve, bulk approve, delete, escalate/ban, and strike counter display.

### 6.4 Newsletter & Browser Push Broadcaster

- Composer: subject, body, optional link.
- **Newsletter**: weekly Sunday top-3 digest auto-generated; manual sends limited to **100/day** free tier with batching and queue logging; one-click unsubscribe link inserted automatically.
- **Push**: VAPID broadcast to all `push_subscriptions`; **maximum 1 admin push broadcast per day** (enforced by server check against `push_logs`).
- Delivery/failure summary from `push_logs`.

### 6.5 Site Settings

- Editable JSON-backed settings: site title/tagline, hero post id, WhatsApp Channel URL, AdSense IDs, push prompt thresholds, broadcast daily cap, maintenance mode, banned words list.
- Saved via `PUT /api/admin/settings`.

---

## 7. Neon PostgreSQL Database Schema

> Region: **US East**. Use UUID primary keys (`gen_random_uuid()`), `TIMESTAMPTZ` timestamps, and the `citext` extension for case-insensitive emails. All FKs use `ON DELETE CASCADE` unless noted.

```sql
CREATE EXTENSION IF NOT EXISTS citext;

-- Enums
CREATE TYPE admin_role AS ENUM ('admin', 'moderator');
CREATE TYPE post_category AS ENUM ('entertainment', 'futo_gist', 'news', 'sports', 'videos');
CREATE TYPE post_status AS ENUM ('draft', 'published');
CREATE TYPE comment_mode AS ENUM ('open', 'locked', 'off');
CREATE TYPE comment_status AS ENUM ('pending', 'approved', 'rejected');
CREATE TYPE block_reason AS ENUM ('spam', 'profanity', 'link', 'spam_burst', 'strike_3', 'threat', 'manual');

-- 1. admins
CREATE TABLE admins (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email         CITEXT NOT NULL UNIQUE,
  name          TEXT NOT NULL,
  password_hash TEXT NOT NULL,               -- bcrypt cost >= 12
  role          admin_role NOT NULL DEFAULT 'admin',
  last_login_at TIMESTAMPTZ,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. posts
CREATE TABLE posts (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug            TEXT NOT NULL UNIQUE,
  title           TEXT NOT NULL,
  excerpt         TEXT NOT NULL DEFAULT '',
  body            JSONB NOT NULL DEFAULT '[]'::jsonb,  -- rich text blocks
  category        post_category NOT NULL,
  status          post_status NOT NULL DEFAULT 'draft',
  comment_mode    comment_mode NOT NULL DEFAULT 'open',
  pinned_hero     BOOLEAN NOT NULL DEFAULT false,
  cover_image_url TEXT,
  gallery         JSONB NOT NULL DEFAULT '[]'::jsonb,  -- [{url, alt, key, width, height}]
  r2_keys         TEXT[] NOT NULL DEFAULT '{}',        -- for cleanup on delete/replace
  youtube_url     TEXT,
  tags            TEXT[] NOT NULL DEFAULT '{}',
  read_time_min   INT NOT NULL DEFAULT 1,
  author_id       UUID REFERENCES admins(id) ON DELETE SET NULL,
  published_at    TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX one_hero_post ON posts (pinned_hero) WHERE pinned_hero = true;
CREATE INDEX posts_category_published ON posts (category, published_at DESC) WHERE status = 'published';
CREATE INDEX posts_search_trgm ON posts USING gin (title gin_trgm_ops);
-- (enable pg_trgm extension for the search index)

-- 3. comments
CREATE TABLE comments (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id        UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  device_id      UUID NOT NULL,
  author_name    TEXT,
  body           TEXT NOT NULL,
  status         comment_status NOT NULL DEFAULT 'pending',
  strike_count   INT NOT NULL DEFAULT 0,
  auto_flag      TEXT,                       -- 'link' | 'profanity' | 'burst' | NULL
  moderated_by   UUID REFERENCES admins(id) ON DELETE SET NULL,
  moderated_at   TIMESTAMPTZ,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX comments_post_status ON comments (post_id, status, created_at DESC);
CREATE INDEX comments_device_minute ON comments (device_id, created_at);

-- 4. likes (one per device per post)
CREATE TABLE likes (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id    UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  device_id  UUID NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (post_id, device_id)
);

-- 5. post_views (unique 24h views per device)
CREATE TABLE post_views (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id    UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  device_id  UUID NOT NULL,
  view_day   DATE NOT NULL DEFAULT (now() AT TIME ZONE 'UTC')::date,
  viewed_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  referrer   TEXT,
  UNIQUE (post_id, device_id, view_day)
);
CREATE INDEX post_views_post_time ON post_views (post_id, viewed_at DESC);
-- API enforces rolling 24h: skip insert if a view for (post_id, device_id) exists within 24h.

-- 6. subscribers
CREATE TABLE subscribers (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email           CITEXT NOT NULL UNIQUE,
  status          TEXT NOT NULL DEFAULT 'active',   -- active | unsubscribed
  unsubscribe_token UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,
  subscribed_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  unsubscribed_at TIMESTAMPTZ
);
CREATE INDEX subscribers_active ON subscribers (status) WHERE status = 'active';

-- 7. blocked_devices
CREATE TABLE blocked_devices (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  device_id     UUID NOT NULL UNIQUE,
  strike_count  INT NOT NULL DEFAULT 0,
  reason        block_reason,
  permanent     BOOLEAN NOT NULL DEFAULT false,
  warned        BOOLEAN NOT NULL DEFAULT false,
  blocked_until TIMESTAMPTZ,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX blocked_active ON blocked_devices (device_id)
  WHERE permanent = true OR blocked_until > now();

-- 8. push_subscriptions (Web Push / VAPID)
CREATE TABLE push_subscriptions (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  device_id  UUID NOT NULL,
  endpoint   TEXT NOT NULL UNIQUE,
  p256dh     TEXT NOT NULL,
  auth       TEXT NOT NULL,
  user_agent TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX push_device ON push_subscriptions (device_id);

-- 9. push_logs
CREATE TABLE push_logs (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  broadcast_id UUID NOT NULL,                 -- groups one admin broadcast
  channel      TEXT NOT NULL,                 -- 'web_push' | 'newsletter'
  endpoint     TEXT,                          -- subscription or subscriber email
  title        TEXT,
  body         TEXT,
  url          TEXT,
  status       TEXT NOT NULL,                 -- 'sent' | 'failed' | 'queued'
  error        TEXT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX push_logs_broadcast ON push_logs (broadcast_id, created_at DESC);
CREATE INDEX push_logs_daily ON push_logs (channel, created_at);

-- 10. site_settings
CREATE TABLE site_settings (
  key        TEXT PRIMARY KEY,
  value      JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO site_settings (key, value) VALUES
  ('site_title',        '"Sensational Media"'),
  ('tagline',           '"FUTO Gist, As E Hot."'),
  ('hero_post_id',      'null'),
  ('whatsapp_channel',  '"https://chat.whatsapp.com/REPLACE"'),
  ('adsense_top',       '""'),
  ('adsense_mid',       '""'),
  ('adsense_bottom',    '""'),
  ('push_after_posts',  '2'),
  ('push_after_seconds','60'),
  ('push_daily_cap',    '1'),
  ('newsletter_daily_cap','100'),
  ('banned_words',      '[]'),
  ('maintenance_mode',  'false');
```

### 7.1 Data Lifecycle Rules

- **Post delete** → delete all `r2_keys` via `@aws-sdk/client-s3` `DeleteObjectsCommand`, then delete row (cascades comments/likes/views).
- **Post edit image replacement** → upload new objects, update row, then delete removed keys.
- **Comment delete strike** → upsert `blocked_devices` and escalate per Section 5.4.
- **Subscriber unsubscribe** → token lookup, set `status = 'unsubscribed'`, never hard-delete.
- **R2 serving** → custom public domain (e.g. `cdn.sensationalmedia.ng`) with long `Cache-Control: public, max-age=31536000, immutable`; object keys include UUID so URLs are stable.

---

## 8. API Endpoint Specifications

Base URL: `https://api.sensationalmedia.ng` (Render). All responses JSON. Errors: `{ "error": { "code": string, "message": string } }`.

### 8.1 Public Endpoints (no auth)

| Method | Path | Description | Key params / body | Success |
| --- | --- | --- | --- | --- |
| GET | `/api/health` | Keep-alive + uptime | — | `200 { status, service, timestamp, uptime }` |
| GET | `/api/site-settings` | Public subset of settings | — | `200 { siteTitle, tagline, whatsappChannel, adsenseIds, pushThresholds }` |
| GET | `/api/categories` | Category list with counts | — | `200 [{ name, slug, count }]` |
| GET | `/api/posts` | Published posts feed | `q, category, page, limit, cursor` | `200 { items: PostSummary[], nextCursor }` |
| GET | `/api/posts/:slug` | Full post + gallery + public settings | — | `200 PostDetail` (404 if missing) |
| GET | `/api/posts/:slug/related` | 3–4 related posts | — | `200 PostSummary[]` |
| GET | `/api/trending` | Most read this week (Top 5) | `limit=5` | `200 PostSummary[]` |
| GET | `/api/search?q=` | Search posts | `q, category, page` | `200 { items, total }` |
| POST | `/api/posts/:slug/view` | Record unique 24h view | Header `X-Device-Id`; body `{ referrer? }` | `200 { counted: boolean }` |
| POST | `/api/posts/:slug/like` | Toggle like for device | Header `X-Device-Id` | `200 { liked: boolean, count }` |
| GET | `/api/posts/:slug/likes/count` | Like count | — | `200 { count }` |
| GET | `/api/posts/:slug/comments` | Approved comments | `page, limit` | `200 { items: Comment[], total }` |
| POST | `/api/posts/:slug/comments` | Submit comment (spam checks) | `X-Device-Id`, `{ authorName?, body }` | `201 { id, status: "pending" }` or `429/403` |
| POST | `/api/subscribers` | Newsletter signup | `{ email }` | `201 { id }` (idempotent for existing) |
| POST | `/api/subscribers/unsubscribe` | One-click unsubscribe | `{ token }` | `200 { unsubscribed: true }` |
| POST | `/api/push/subscribe` | Save VAPID subscription | `X-Device-Id`, `{ endpoint, keys: { p256dh, auth }, userAgent? }` | `201 { id }` |
| DELETE | `/api/push/subscribe` | Remove subscription | `{ endpoint }` | `200 { removed: true }` |
| GET | `/api/push/vapid-key` | Public VAPID key for client | — | `200 { publicKey }` |

### 8.2 Admin Endpoints (JWT protected)

All require `Authorization: Bearer <7-day JWT>`. Moderator role is allowed only on the comment endpoints marked †.

| Method | Path | Description | Body / params | Success |
| --- | --- | --- | --- | --- |
| POST | `/api/admin/auth/login` | Issue JWT | `{ email, password }` | `200 { token, admin }`, sets httpOnly cookie |
| POST | `/api/admin/auth/logout` | Clear cookie | — | `200 { loggedOut: true }` |
| GET | `/api/admin/me` | Current admin | — | `200 { id, email, name, role }` |
| GET | `/api/admin/analytics` | Dashboard metrics | `days=7` | `200 { views, uniqueDevices, likes, pendingComments, subscribers, pushSubscribers, topPosts, medianPublishSeconds }` |
| GET | `/api/admin/posts` | All posts (incl. drafts) | `status, page, category` | `200 { items, total }` |
| POST | `/api/admin/posts` | Create post | `{ title, category, excerpt, body, gallery[], youtubeUrl?, tags[], commentMode, pinnedHero, publish }` | `201 Post` |
| GET | `/api/admin/posts/:id` | Post by id | — | `200 Post` |
| PUT | `/api/admin/posts/:id` | Update post / images | same as create + `r2KeysToDelete[]` | `200 Post` |
| DELETE | `/api/admin/posts/:id` | Delete post + R2 cleanup | — | `204` |
| PATCH | `/api/admin/posts/:id/pin` | Pin/unpin hero | `{ pinned: boolean }` | `200 Post` |
| POST | `/api/admin/uploads` | Upload 1–4 images | `multipart/form-data`, `files[]` | `201 { images: [{ url, key, width, height, size }] }` |
| GET | `/api/admin/comments†` | Moderation queue | `status=pending, postId, page` | `200 { items, total }` |
| POST | `/api/admin/comments/:id/approve†` | Approve one | — | `200 Comment` |
| POST | `/api/admin/comments/bulk-approve†` | Approve many | `{ ids: UUID[] }` | `200 { updated: n }` |
| DELETE | `/api/admin/comments/:id†` | Delete + apply strike | — | `200 { strikeCount, blocked }` |
| POST | `/api/admin/blocked-devices†` | Manually block device | `{ deviceId, reason, permanent?, days? }` | `201 BlockedDevice` |
| GET | `/api/admin/blocked-devices†` | List blocks | — | `200 BlockedDevice[]` |
| DELETE | `/api/admin/blocked-devices/:id†` | Unblock device | — | `200 { unblocked: true }` |
| GET | `/api/admin/subscribers` | Subscriber list | `status, page` | `200 { items, total }` |
| POST | `/api/admin/newsletter/broadcast` | Send digest/campaign (≤100/day) | `{ subject, body, link?, postIds? }` | `202 { broadcastId, queued }` |
| POST | `/api/admin/push/broadcast` | Web push broadcast (≤1/day) | `{ title, body, url }` | `202 { broadcastId, recipients }` |
| GET | `/api/admin/push/logs` | Delivery logs | `channel, limit` | `200 PushLog[]` |
| GET | `/api/admin/settings` | Full settings | — | `200 { key, value }[]` |
| PUT | `/api/admin/settings` | Update settings | `{ key, value }[]` | `200 { updated: true }` |

### 8.3 API Conventions

- `X-Device-Id` required on soft-tracking public endpoints; server validates UUID format.
- Error codes: `VALIDATION_ERROR` (400), `UNAUTHORIZED` (401), `FORBIDDEN` (403), `NOT_FOUND` (404), `RATE_LIMITED` (429), `BLOCKED_DEVICE` (403), `SERVER_ERROR` (500).
- All list endpoints paginate with `limit` (default 20, max 50) and cursor or page + total.
- CORS restricted to Vercel domains and local dev (`http://localhost:3000`).
- Newsletter batching: queue sends in chunks of ≤100/day via `push_logs` (channel `newsletter`).

---

## 9. Non-Functional Requirements

### 9.1 Performance

- **Sub-2-second page loads** on MTN/Airtel 3G/4G: server-rendered/ISR pages, static category pages, minimal JS bundles.
- Images: Sharp → WebP, ≤800px width, **<150KB**, served from R2 custom domain with immutable caching; `next/image` lazy loading.
- Core Web Vitals targets: LCP <2s, CLS <0.1, INP <200ms on mobile.
- Fonts: system font stack or self-hosted subset; no render-blocking third-party scripts above the fold.
- AdSense scripts loaded async and deferred below content; never block LCP.

### 9.2 Responsive UX

- Mobile-first Tailwind breakpoints; touch-friendly carousel, sticky compact action bar.
- Works on low-end Android browsers and iOS Safari; no hover-only interactions.

### 9.3 Security

- bcrypt (cost ≥12), 7-day JWT with strong `JWT_SECRET`, httpOnly/secure/SameSite cookies.
- Parameterized Neon queries (no SQL injection), input validation/sanitization on all bodies.
- Rate limiting on comments, login, subscribe, and push endpoints.
- CORS allowlist, helmet security headers, HTTPS everywhere.
- Admin endpoints verify role; moderator restricted to comment routes.
- VAPID keys private on Render; public key only exposed via `/api/push/vapid-key`.

### 9.4 Reliability & Operations

- **Render keep-alive**: external cron pings `GET /api/health` every 10 minutes to prevent free-tier spin-down; uptime logged.
- **Weekly Neon backups**: scheduled `pg_dump` (cron/GitHub Action) uploaded to a private R2 bucket; retain 4 weeks. Enable Neon PITR if paid tier is active.
- Structured logs (Render logs + optional Sentry later); alert on 5xx spikes.
- Graceful degradation: if R2/Neon/Resend is unavailable, public pages serve cached ISR content and comments fail closed.

### 9.5 Analytics & Privacy

- GA4 + Vercel Analytics; device_id is random UUID, not personally identifying.
- Newsletter double opt-in recommended; one-click unsubscribe mandatory.
- Push permission requested only via soft prompt, never on page load.

---

## 10. Monetization Roadmap (3 Phases)

| Phase | Timing | Revenue stream | Details |
| --- | --- | --- | --- |
| **Phase 1** | Month 1–2 | **Google AdSense** | Publish 20+ quality posts, privacy/contact/about pages, submit for approval; target approval within 2 months; enable Top/Mid/Bottom slots only after approval. |
| **Phase 2** | Month 2–3 | **Sponsored campus posts** | ₦30,000–₦50,000 per sponsored FUTO gist/campus post; clearly labelled "Sponsored", same 30s publishing flow, no third-party ad scripts. |
| **Phase 3** | Month 3+ | **Newsletter sponsorships** | Sell Sunday top-3 digest placement to brands; respect 100/day Resend free tier; bundle with push broadcast (max 1/day) as premium add-on. |

Guardrails: no ad placement that harms sub-2s loads; sponsored content clearly disclosed; unsubscribe always one click.

---

## 11. Four-Week Execution Plan

### Week 1 — Foundations & Infrastructure

- Create Next.js (App Router + Tailwind) in `frontend/` and Express/TypeScript in `server/`.
- Provision Neon PostgreSQL (US East), run schema + `pg_trgm`, seed `site_settings`.
- Provision Cloudflare R2 bucket + custom domain; implement Sharp upload pipeline (800px WebP <150KB) and delete-object cleanup.
- Implement admin auth (bcrypt + 7-day JWT), `/api/health`, CORS, env vars, Render deploy config.

### Week 2 — Public Website

- Build sticky header, categories, home (hero, latest, Top 5, newsletter box, WhatsApp footer).
- Build `/post/[slug]` with dynamic OG metadata, 1–4 gallery carousel, rich body, YouTube embed, action bar, AdSense slots, related posts.
- Build `/category/[name]`, `/search?q=`, view/like soft tracking with `device_id`.
- Performance pass: ISR, image optimization, bundle audit against <2s target.

### Week 3 — Admin & Comments

- Build `/admin` login, analytics overview, 30s post creator/editor with drag-and-drop images and pin toggle.
- Implement comment modes, spam filters, moderation queue, bulk approve, 3-strike escalation and banned devices.
- Wire R2 cleanup on edit/delete; test Neon cascades and backup job.

### Week 4 — Growth, Notifications & Launch

- Resend welcome email + Sunday top-3 digest with batching and one-click unsubscribe.
- Web Push VAPID flow, soft-ask prompt (2 posts / 60s), WhatsApp Channel fallback, 1-broadcast/day cap.
- AdSense placeholder pages + app submission, analytics events, UTM tracking for WhatsApp shares.
- QA on low-end Android + iOS + desktop, security review, Render keep-alive cron, final deploy and KPI dashboard setup.

---

## 12. Acceptance Criteria (V1 Sign-off)

- [ ] Guest can read, search, browse categories, like, and comment without login.
- [ ] WhatsApp share sends `Check this FUTO gist 🔥 [Title] [Link]` and link preview renders with OG image.
- [ ] 1–4 image gallery swipes on mobile and navigates on desktop.
- [ ] Admin publishes a 4-image post in <30 seconds median.
- [ ] Spam links/profanity/burst comments are blocked; 3 strikes produce a 7-day block.
- [ ] Deleting a post removes all associated R2 objects.
- [ ] Welcome email fires on signup; Sunday digest stays ≤100/day; unsubscribe is one click.
- [ ] Push prompt appears once after 2 posts or 60s; declined users see WhatsApp fallback; max 1 broadcast/day.
- [ ] Mobile LCP <2s on throttled 3G profile.
- [ ] Render `/api/health` stays up via keep-alive; weekly Neon dump lands in private R2.
