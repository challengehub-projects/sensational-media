import { z } from "zod";
import { ApiError, asyncHandler, ok } from "../lib/http.js";
import * as notificationService from "../services/notification.service.js";
import * as webPushService from "../services/web-push.service.js";
import { getVapidPublicKey, isWebPushConfigured } from "../lib/web-push.js";

export const registerToken = asyncHandler(async (req, res) => {
  const body = z
    .object({
      token: z.string().min(1),
      platform: z.enum(["web", "android", "ios"]).optional(),
      deviceId: z.string().max(120).optional(),
      userAgent: z.string().max(500).optional(),
    })
    .parse(req.body);

  const saved = await notificationService.registerPushToken(body);
  ok(res, { id: saved.id, active: saved.isActive }, 201);
});

export const unregisterToken = asyncHandler(async (req, res) => {
  const { token } = z.object({ token: z.string().min(1) }).parse(req.body);
  const result = await notificationService.unregisterPushToken(token);
  ok(res, { removed: Boolean(result) });
});

const linkField = z
  .string()
  .max(1000)
  .optional()
  .refine(
    (v) => {
      if (!v || !v.trim()) return true;
      const s = v.trim();
      if (s.startsWith("/") && !s.startsWith("//")) return true;
      try {
        const u = new URL(s);
        return u.protocol === "http:" || u.protocol === "https:";
      } catch {
        return false;
      }
    },
    { message: "URL must be a full https:// link or a path starting with /" },
  );

export const send = asyncHandler(async (req, res) => {
  const body = z
    .object({
      title: z.string().min(1).max(200),
      body: z.string().min(1).max(1000),
      url: linkField,
      image: linkField,
      postId: z.string().uuid().optional(),
    })
    .parse(req.body);

  const log = await webPushService.startWebPushBroadcast({
    title: body.title,
    body: body.body,
    url: body.url || "/",
    image: body.image || null,
    postId: body.postId ?? null,
    sentBy: req.user?.email || "admin",
  });

  ok(res, {
    ...log,
    broadcastId: log.id,
    sentCount: log.sentCount,
    failedCount: log.failedCount,
    successCount: log.sentCount,
    failureCount: log.failedCount,
  });
});

export const logs = asyncHandler(async (req, res) => {
  const { limit } = z.object({ limit: z.coerce.number().optional() }).parse(req.query);
  const items = await webPushService.listWebPushBroadcasts(limit ?? 50);
  ok(res, { items });
});

/** Public: returns only the public VAPID key (never the private key). */
export const pushConfig = asyncHandler(async (_req, res) => {
  const configured = isWebPushConfigured();
  res.setHeader("Cache-Control", "public, max-age=300");
  ok(res, {
    enabled: configured,
    publicKey: configured ? getVapidPublicKey() : null,
  });
});

const subscribeSchema = z
  .object({
    endpoint: z.string().min(1).max(2000),
    keys: z
      .object({
        p256dh: z.string().min(10).max(500),
        auth: z.string().min(5).max(200),
      })
      .optional(),
    p256dh: z.string().min(10).max(500).optional(),
    auth: z.string().min(5).max(200).optional(),
    userAgent: z.string().max(600).optional(),
    user_agent: z.string().max(600).optional(),
  })
  .transform((v) => ({
    endpoint: v.endpoint,
    p256dh: v.keys?.p256dh ?? v.p256dh ?? "",
    auth: v.keys?.auth ?? v.auth ?? "",
    userAgent: v.userAgent ?? v.user_agent ?? null,
  }));

export const subscribePush = asyncHandler(async (req, res) => {
  const body = subscribeSchema.parse(req.body);
  if (!body.p256dh || !body.auth) {
    throw new ApiError(400, "Subscription keys (p256dh and auth) are required");
  }
  const saved = await webPushService.subscribeWebPush(body);
  ok(res, saved, 201);
});

export const unsubscribePush = asyncHandler(async (req, res) => {
  const { endpoint } = z.object({ endpoint: z.string().min(1).max(2000) }).parse(req.body);
  const result = await webPushService.unsubscribeWebPush(endpoint);
  ok(res, result);
});

export const pushStats = asyncHandler(async (_req, res) => {
  const stats = await webPushService.getWebPushStats();
  ok(res, stats);
});
