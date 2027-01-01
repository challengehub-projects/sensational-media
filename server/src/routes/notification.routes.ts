import { Router } from "express";
import * as notificationController from "../controllers/notification.controller.js";

export const notificationRouter = Router();

// Native Web Push (VAPID) endpoints — no login required to subscribe.
notificationRouter.get("/push/config", notificationController.pushConfig);
notificationRouter.post("/push/subscribe", notificationController.subscribePush);
notificationRouter.post("/push/unsubscribe", notificationController.unsubscribePush);

// Legacy FCM token endpoints kept for backwards compatibility.
notificationRouter.post("/register", notificationController.registerToken);
notificationRouter.post("/unregister", notificationController.unregisterToken);
