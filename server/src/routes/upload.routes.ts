import { Router } from "express";
import multer from "multer";
import * as uploadController from "../controllers/upload.controller.js";
import { requireAuth } from "../middleware/auth.js";

export const uploadRouter = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 12 * 1024 * 1024, files: 1 },
});

// Admin-only: upload an image (server watermarks it, stores it, returns final URL)
uploadRouter.post("/image", requireAuth(["admin"]), upload.single("file"), uploadController.uploadImage);

// Admin-only: get signed Cloudinary upload details / R2 presigned URL (legacy/direct)
uploadRouter.post("/presign", requireAuth(["admin"]), uploadController.createPresignedUpload);

// Admin-only: remove an old Cloudinary image when a post/gallery changes
uploadRouter.delete("/image", requireAuth(["admin"]), uploadController.deleteUploadedImage);
