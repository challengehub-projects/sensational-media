import { randomUUID } from "node:crypto";
import { createPresignedUpload, makeImageKey } from "../lib/r2.js";
import {
  createCloudinaryUploadSignature,
  cloudinaryConfigured,
  deleteCloudinaryImage,
} from "../lib/cloudinary.js";
import { ApiError } from "../lib/http.js";
import { env } from "../config/env.js";
import { watermarkImage } from "../lib/watermark.js";

const ALLOWED = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
]);

function pickProvider() {
  const e = env();
  if (e.UPLOAD_PROVIDER === "r2") return "r2";
  if (e.UPLOAD_PROVIDER === "cloudinary") return "cloudinary";
  // default: prefer cloudinary when configured, else r2
  if (cloudinaryConfigured()) return "cloudinary";
  return "r2";
}

export async function createImageUpload(input: { filename: string; contentType: string }) {
  const contentType = input.contentType.toLowerCase().trim();
  if (!ALLOWED.has(contentType)) {
    throw new ApiError(400, `Unsupported content type: ${contentType}`);
  }

  const provider = pickProvider();
  if (provider === "cloudinary") {
    if (!cloudinaryConfigured()) {
      throw new ApiError(500, "Cloudinary is not configured");
    }
    const sig = createCloudinaryUploadSignature({ folder: undefined });
    return {
      ...sig,
      // client should POST multipart/form-data to uploadUrl with fields: api_key, timestamp, folder, signature, file
      // and then use returned secure_url as image URL.
    };
  }

  // R2 presigned PUT
  const e = env();
  if (!e.R2_BUCKET_NAME || !e.R2_PUBLIC_URL || !e.R2_ACCOUNT_ID) {
    throw new ApiError(500, "R2 is not configured");
  }
  const key = makeImageKey(input.filename || "image");
  const signed = await createPresignedUpload({ key, contentType });
  return { provider: "r2" as const, ...signed };
}

export async function deleteImage(url: string) {
  return deleteCloudinaryImage(url);
}

type UploadFile = { buffer: Buffer; originalname: string; mimetype: string; size: number };

async function uploadBufferToCloudinary(file: UploadFile): Promise<string> {
  if (!cloudinaryConfigured()) throw new ApiError(500, "Cloudinary is not configured");
  const e = env();
  const cloud = e.CLOUDINARY_CLOUD_NAME;
  const timestamp = Math.floor(Date.now() / 1000).toString();
  // Sign params we send (folder + timestamp). watermarking is baked in pixels, not a Cloudinary transform.
  const { createHash } = await import("node:crypto");
  const folder = e.CLOUDINARY_FOLDER || "sensational-media";
  const signature = createHash("sha1")
    .update(`folder=${folder}&timestamp=${timestamp}${e.CLOUDINARY_API_SECRET}`)
    .digest("hex");

  const form = new FormData();
  form.append("api_key", e.CLOUDINARY_API_KEY);
  form.append("timestamp", timestamp);
  form.append("folder", folder);
  form.append("signature", signature);
  const bytes = Uint8Array.from(file.buffer);
  form.append("file", new Blob([bytes], { type: file.mimetype }), file.originalname);

  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/image/upload`, { method: "POST", body: form });
  const data = (await res.json().catch(() => ({}))) as { secure_url?: string; error?: { message?: string } };
  if (!res.ok || !data.secure_url) {
    throw new ApiError(502, data.error?.message || `Cloudinary upload failed (${res.status})`);
  }
  return data.secure_url;
}

async function uploadBufferToR2(file: UploadFile): Promise<string> {
  const e = env();
  if (!e.R2_BUCKET_NAME || !e.R2_PUBLIC_URL || !e.R2_ACCOUNT_ID) {
    throw new ApiError(500, "R2 is not configured");
  }
  const key = makeImageKey(file.originalname || `image.${file.mimetype.split("/")[1] || "webp"}`);
  const { r2, publicUrlForKey } = await import("../lib/r2.js");
  const { PutObjectCommand } = await import("@aws-sdk/client-s3");
  await r2().send(new PutObjectCommand({
    Bucket: e.R2_BUCKET_NAME,
    Key: key,
    ContentType: file.mimetype,
    Body: file.buffer,
    CacheControl: "public, max-age=31536000, immutable",
  }));
  return publicUrlForKey(key);
}

export async function uploadWatermarkedImage(file: UploadFile) {
  const contentType = (file.mimetype || "").toLowerCase().trim();
  if (!ALLOWED.has(contentType)) {
    throw new ApiError(400, `Unsupported content type: ${contentType}`);
  }
  if (!file.buffer?.length) throw new ApiError(400, "Empty image file");
  if (file.size > 12 * 1024 * 1024) throw new ApiError(400, "Image is too large (max 12MB)");

  const watermarked = await watermarkImage(file.buffer, contentType);
  const nameBase = (file.originalname || "image").replace(/\.[^.]+$/, "") || "image";
  const stamped: UploadFile = {
    buffer: watermarked.buffer,
    originalname: `${nameBase}-${randomUUID().slice(0, 6)}.${watermarked.ext}`,
    mimetype: watermarked.contentType,
    size: watermarked.buffer.length,
  };

  const provider = pickProvider();
  const url = provider === "r2" ? await uploadBufferToR2(stamped) : await uploadBufferToCloudinary(stamped);
  return { url, provider, watermarked: true, contentType: stamped.mimetype, size: stamped.size };
}
