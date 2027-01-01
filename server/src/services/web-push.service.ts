import { desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "../db/index.js";
import { pushBroadcasts, pushSubscriptions } from "../db/schema.js";
import { ApiError } from "../lib/http.js";
import { getVapidPublicKey, isWebPushConfigured, sendWebPushToEndpoint } from "../lib/web-push.js";

const CONCURRENCY = 25;

let _ensurePromise: Promise<void> | null = null;

/** Self-healing schema guard: creates Web Push tables if a fresh DB has not run the migration yet. */
export async function ensureWebPushTables(): Promise<void> {
  if (!_ensurePromise) {
    _ensurePromise = (async () => {
      await db().execute(sql`
        CREATE TABLE IF NOT EXISTS "push_subscriptions" (
          "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
          "endpoint" text NOT NULL,
          "p256dh" text NOT NULL,
          "auth" text NOT NULL,
          "user_agent" text,
          "is_active" boolean DEFAULT true NOT NULL,
          "last_seen_at" timestamp with time zone DEFAULT now() NOT NULL,
          "created_at" timestamp with time zone DEFAULT now() NOT NULL,
          CONSTRAINT "push_subscriptions_endpoint_uidx" UNIQUE ("endpoint")
        )
      `);
      await db().execute(sql`CREATE INDEX IF NOT EXISTS "push_subscriptions_active_idx" ON "push_subscriptions" ("is_active")`);
      await db().execute(sql`
        CREATE TABLE IF NOT EXISTS "push_broadcasts" (
          "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
          "title" varchar(200) NOT NULL,
          "body" text NOT NULL,
          "url" text,
          "image" text,
          "post_id" uuid REFERENCES "posts" ("id") ON DELETE SET NULL,
          "status" varchar(20) DEFAULT 'sending' NOT NULL,
          "total_count" integer DEFAULT 0 NOT NULL,
          "sent_count" integer DEFAULT 0 NOT NULL,
          "failed_count" integer DEFAULT 0 NOT NULL,
          "removed_count" integer DEFAULT 0 NOT NULL,
          "sent_by" varchar(255) DEFAULT 'admin' NOT NULL,
          "error" text,
          "sent_at" timestamp with time zone DEFAULT now() NOT NULL,
          "completed_at" timestamp with time zone
        )
      `);
      await db().execute(sql`CREATE INDEX IF NOT EXISTS "push_broadcasts_sent_at_idx" ON "push_broadcasts" ("sent_at")`);
    })().catch((err) => {
      _ensurePromise = null; // allow retry on transient DB errors
      throw err;
    });
  }
  return _ensurePromise;
}

export type SubscribeWebPushInput = {
  endpoint: string;
  p256dh: string;
  auth: string;
  userAgent?: string | null;
};

/** Upsert by unique endpoint: never creates duplicate rows for the same browser subscription. */
export async function subscribeWebPush(input: SubscribeWebPushInput) {
  await ensureWebPushTables();
  const endpoint = input.endpoint.trim();
  if (!endpoint.startsWith("https://")) {
    throw new ApiError(400, "Invalid push endpoint");
  }
  const p256dh = input.p256dh.trim();
  const auth = input.auth.trim();
  if (!p256dh || !auth) throw new ApiError(400, "Subscription keys (p256dh and auth) are required");

  const now = new Date();
  const [row] = await db()
    .insert(pushSubscriptions)
    .values({
      endpoint,
      p256dh,
      auth,
      userAgent: input.userAgent?.slice(0, 600) || null,
      isActive: true,
      lastSeenAt: now,
    })
    .onConflictDoUpdate({
      target: pushSubscriptions.endpoint,
      set: {
        p256dh,
        auth,
        userAgent: input.userAgent?.slice(0, 600) || null,
        isActive: true,
        lastSeenAt: now,
      },
    })
    .returning({ id: pushSubscriptions.id, endpoint: pushSubscriptions.endpoint, isActive: pushSubscriptions.isActive });

  return row;
}

export async function unsubscribeWebPush(endpoint: string) {
  await ensureWebPushTables();
  const clean = endpoint.trim();
  if (!clean) throw new ApiError(400, "endpoint is required");
  const deleted = await db()
    .delete(pushSubscriptions)
    .where(eq(pushSubscriptions.endpoint, clean))
    .returning({ id: pushSubscriptions.id });
  return { removed: deleted.length > 0 };
}

export async function getWebPushStats() {
  await ensureWebPushTables();
  const [[row], activeRows] = await Promise.all([
    db()
      .select({
        total: sql<number>`count(*)::int`,
        active: sql<number>`count(*) filter (where ${pushSubscriptions.isActive} = true)::int`,
      })
      .from(pushSubscriptions),
    db()
      .select({ endpoint: pushSubscriptions.endpoint })
      .from(pushSubscriptions)
      .where(eq(pushSubscriptions.isActive, true))
      .limit(1),
  ]);

  return {
    totalSubscribers: Number(row?.total ?? 0),
    activeSubscribers: Number(row?.active ?? 0),
    hasDeliverableSubscribers: activeRows.length > 0,
    vapidConfigured: isWebPushConfigured(),
    publicKey: getVapidPublicKey(),
  };
}

export function normalizePushUrl(raw?: string | null): string {
  const clean = (raw || "").trim();
  if (!clean) return "/";
  if (clean.startsWith("/") && !clean.startsWith("//")) return clean;
  try {
    const u = new URL(clean);
    if (u.protocol === "https:" || u.protocol === "http:") return u.toString();
  } catch {
    // fall through
  }
  return "/";
}

function normalizeOptionalUrl(raw?: string | null): string | null {
  const clean = (raw || "").trim();
  if (!clean) return null;
  try {
    const u = new URL(clean);
    if (u.protocol === "https:" || u.protocol === "http:") return u.toString();
  } catch {
    // fall through
  }
  return null;
}

export type StartBroadcastInput = {
  title: string;
  body: string;
  url?: string | null;
  image?: string | null;
  postId?: string | null;
  sentBy: string;
};

/**
 * Inserts a history row immediately (status = "sending") and delivers in the
 * background so admin requests never hit HTTP timeouts.
 */
export async function startWebPushBroadcast(input: StartBroadcastInput) {
  await ensureWebPushTables();

  const title = input.title.trim().slice(0, 200);
  const body = input.body.trim().slice(0, 1000);
  if (!title || !body) throw new ApiError(400, "Notification title and message are required");
  const url = normalizePushUrl(input.url);
  const image = normalizeOptionalUrl(input.image);

  if (!isWebPushConfigured()) {
    await db().insert(pushBroadcasts).values({
      title,
      body,
      url,
      image,
      postId: input.postId ?? null,
      status: "failed",
      sentCount: 0,
      failedCount: 0,
      sentBy: input.sentBy,
      error: "VAPID keys are not set on the server (VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT).",
      completedAt: new Date(),
    });
    throw new ApiError(
      503,
      "Push is not configured on the server yet. Set VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY and VAPID_SUBJECT in Render, then redeploy.",
    );
  }

  const activeSubs = await db()
    .select({
      id: pushSubscriptions.id,
      endpoint: pushSubscriptions.endpoint,
      p256dh: pushSubscriptions.p256dh,
      auth: pushSubscriptions.auth,
    })
    .from(pushSubscriptions)
    .where(eq(pushSubscriptions.isActive, true));

  const [log] = await db()
    .insert(pushBroadcasts)
    .values({
      title,
      body,
      url,
      image,
      postId: input.postId ?? null,
      status: "sending",
      totalCount: activeSubs.length,
      sentCount: 0,
      failedCount: 0,
      removedCount: 0,
      sentBy: input.sentBy || "admin",
      sentAt: new Date(),
    })
    .returning();

  // Fire and forget with guaranteed error logging — never blocks post publish or admin request.
  void deliverBroadcast(log.id, activeSubs, {
    title,
    body,
    url,
    icon: "/logo.png",
    badge: "/logo.png",
    image,
    ...(input.postId ? { tag: `post-${input.postId}` } : {}),
  }).catch(async (err) => {
    const msg = err instanceof Error ? err.message : "Unexpected broadcast error";
    console.error("[web-push] broadcast crashed", err);
    await db()
      .update(pushBroadcasts)
      .set({
        status: "failed",
        error: msg.slice(0, 1000),
        completedAt: new Date(),
      })
      .where(eq(pushBroadcasts.id, log.id))
      .catch(() => {});
  });

  return log;
}

async function deliverBroadcast(
  broadcastId: string,
  subs: Array<{ id: string; endpoint: string; p256dh: string; auth: string }>,
  payload: Parameters<typeof sendWebPushToEndpoint>[1],
) {
  let sentCount = 0;
  let failedCount = 0;
  let lastError: string | null = null;
  const expiredIds: string[] = [];
  let processed = 0;

  for (let i = 0; i < subs.length; i += CONCURRENCY) {
    const batch = subs.slice(i, i + CONCURRENCY);
    const results = await Promise.allSettled(
      batch.map((sub) =>
        sendWebPushToEndpoint(
          { endpoint: sub.endpoint, p256dh: sub.p256dh, auth: sub.auth },
          payload,
        ),
      ),
    );

    results.forEach((res, idx) => {
      if (res.status === "fulfilled") {
        sentCount++;
      } else {
        failedCount++;
        const err = res.reason as { statusCode?: number; message?: string } | undefined;
        const code = err?.statusCode;
        if (code === 404 || code === 410) {
          // Push service says this endpoint is gone forever -> delete subscription.
          expiredIds.push(batch[idx].id);
        } else {
          lastError = `${code ? `HTTP ${code}: ` : ""}${err?.message || "Delivery failed"}`.slice(0, 500);
        }
      }
    });
    processed += batch.length;

    // Live progress updates (every 100 processed or on last batch) so admin sees counts move.
    if (processed % 100 < CONCURRENCY || i + CONCURRENCY >= subs.length) {
      await db()
        .update(pushBroadcasts)
        .set({ sentCount, failedCount })
        .where(eq(pushBroadcasts.id, broadcastId))
        .catch(() => {});
    }
  }

  // Delete expired subscriptions (404 / 410) in bulk.
  let removedCount = 0;
  for (let i = 0; i < expiredIds.length; i += 500) {
    const part = expiredIds.slice(i, i + 500);
    const deleted = await db()
      .delete(pushSubscriptions)
      .where(inArray(pushSubscriptions.id, part))
      .returning({ id: pushSubscriptions.id });
    removedCount += deleted.length;
  }

  const status =
    subs.length === 0
      ? "sent"
      : sentCount === 0 && failedCount > 0
        ? "failed"
        : failedCount > 0
          ? "partial"
          : "sent";

  const note =
    subs.length === 0
      ? "No active subscribers yet. Ask readers to subscribe first."
      : failedCount > 0
        ? lastError || "Some devices could not be reached."
        : null;

  await db()
    .update(pushBroadcasts)
    .set({
      status,
      sentCount,
      failedCount,
      removedCount,
      error: note,
      completedAt: new Date(),
    })
    .where(eq(pushBroadcasts.id, broadcastId));
}

export async function listWebPushBroadcasts(limit = 50) {
  await ensureWebPushTables();

  // Recover logs stuck on "sending" if an instance restarted mid-broadcast.
  await db().execute(sql`
    UPDATE "push_broadcasts"
    SET "status" = 'failed',
        "error" = COALESCE("error", 'Delivery was interrupted before completion.'),
        "completed_at" = now()
    WHERE "status" = 'sending'
      AND "sent_at" < now() - interval '5 minutes'
  `);

  return db()
    .select()
    .from(pushBroadcasts)
    .orderBy(desc(pushBroadcasts.sentAt))
    .limit(Math.min(Math.max(limit, 1), 200));
}
