/**
 * One-time script: download existing post images, apply Sensational Media watermark,
 * re-upload, and update DB URLs.
 *
 * Usage:
 *   npm run images:watermark:dry
 *   npm run images:watermark
 *
 * Safe defaults:
 * - Processes cover + gallery images from posts.
 * - By default only rewrites images hosted on your configured storage (Cloudinary/R2).
 * - Skips URLs that already look watermarked by this script (contain "/wm-" or "wm-").
 * - Dedupes repeated URLs so each image is processed once.
 *
 * Options:
 *   --dry-run          Show what would change, do not upload or update DB
 *   --include-external Also process non-Cloudinary/R2 http(s) images
 */
import "dotenv/config";
import { createHash, randomUUID } from "node:crypto";
import { db } from "../src/db/index.js";
import { posts } from "../src/db/schema.js";
import { eq } from "drizzle-orm";
import { env } from "../src/config/env.js";
import { watermarkImage } from "../src/lib/watermark.js";
import { cloudinaryConfigured } from "../src/lib/cloudinary.js";
import { makeImageKey, r2, publicUrlForKey } from "../src/lib/r2.js";
import { PutObjectCommand } from "@aws-sdk/client-s3";

type PostRow = {
  id: string;
  title: string;
  coverImage: string;
  gallery: { url: string; alt: string }[] | null;
};

const args = new Set(process.argv.slice(2));
const DRY_RUN = args.has("--dry-run");
const INCLUDE_EXTERNAL = args.has("--include-external");

function isHttpUrl(url: string) {
  return /^https?:\/\//i.test(url);
}

function isOurStorageUrl(url: string) {
  const e = env();
  try {
    const u = new URL(url);
    if (u.hostname.includes("res.cloudinary.com")) return true;
    const r2Base = (e.R2_PUBLIC_URL || "").trim();
    if (r2Base) {
      const base = new URL(r2Base);
      if (u.hostname === base.hostname) return true;
    }
    if (u.hostname.endsWith(".r2.dev") || u.hostname.endsWith(".r2.cloudflarestorage.com")) return true;
    return false;
  } catch {
    return false;
  }
}

function looksAlreadyWatermarked(url: string) {
  // our script names uploads as wm-<id>.<ext>
  return /(^|[\/_\-])wm-[a-z0-9]+[.\-]/i.test(url);
}

function shouldProcess(url: string) {
  if (!url || !isHttpUrl(url)) return false;
  if (looksAlreadyWatermarked(url)) return false;
  if (isOurStorageUrl(url)) return true;
  return INCLUDE_EXTERNAL;
}

async function download(url: string): Promise<{ buffer: Buffer; contentType: string }> {
  const res = await fetch(url, { signal: AbortSignal.timeout(30_000) });
  if (!res.ok) throw new Error(`Download failed ${res.status} for ${url}`);
  const contentType = (res.headers.get("content-type") || "image/jpeg").split(";")[0].trim().toLowerCase();
  if (!contentType.startsWith("image/")) throw new Error(`Not an image (${contentType}): ${url}`);
  const buffer = Buffer.from(await res.arrayBuffer());
  if (!buffer.length) throw new Error(`Empty image: ${url}`);
  return { buffer, contentType };
}

async function uploadToCloudinary(file: { buffer: Buffer; contentType: string; name: string }): Promise<string> {
  const e = env();
  if (!cloudinaryConfigured()) throw new Error("Cloudinary is not configured");
  const cloud = e.CLOUDINARY_CLOUD_NAME;
  const timestamp = Math.floor(Date.now() / 1000).toString();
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
  form.append("file", new Blob([bytes], { type: file.contentType }), file.name);

  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/image/upload`, { method: "POST", body: form });
  const data = (await res.json().catch(() => ({}))) as { secure_url?: string; error?: { message?: string } };
  if (!res.ok || !data.secure_url) {
    throw new Error(data.error?.message || `Cloudinary upload failed (${res.status})`);
  }
  return data.secure_url;
}

async function uploadToR2(file: { buffer: Buffer; contentType: string; name: string }): Promise<string> {
  const e = env();
  if (!e.R2_BUCKET_NAME || !e.R2_PUBLIC_URL || !e.R2_ACCOUNT_ID) throw new Error("R2 is not configured");
  const key = makeImageKey(file.name);
  await r2().send(new PutObjectCommand({
    Bucket: e.R2_BUCKET_NAME,
    Key: key,
    ContentType: file.contentType,
    Body: file.buffer,
    CacheControl: "public, max-age=31536000, immutable",
  }));
  return publicUrlForKey(key);
}

function pickProviderForUrl(url: string): "cloudinary" | "r2" {
  const e = env();
  try {
    const host = new URL(url).hostname;
    if (host.includes("res.cloudinary.com")) return "cloudinary";
  } catch {
    // ignore
  }
  if (e.UPLOAD_PROVIDER === "r2") return "r2";
  if (e.UPLOAD_PROVIDER === "cloudinary") return "cloudinary";
  if (cloudinaryConfigured()) return "cloudinary";
  return "r2";
}

async function processUrl(url: string): Promise<string> {
  const { buffer, contentType } = await download(url);
  const watermarked = await watermarkImage(buffer, contentType);
  const ext = watermarked.ext || "webp";
  const name = `wm-${randomUUID().slice(0, 8)}.${ext}`;
  const provider = pickProviderForUrl(url);
  if (provider === "r2") return uploadToR2({ buffer: watermarked.buffer, contentType: watermarked.contentType, name });
  return uploadToCloudinary({ buffer: watermarked.buffer, contentType: watermarked.contentType, name });
}

async function main() {
  const all = (await db().select({
    id: posts.id,
    title: posts.title,
    coverImage: posts.coverImage,
    gallery: posts.gallery,
  }).from(posts)) as PostRow[];

  const mapping = new Map<string, string>();
  let scanned = 0;
  let changedPosts = 0;
  let processedImages = 0;
  let skipped = 0;
  let failed = 0;

  for (const post of all) {
    const gallery = post.gallery || [];
    const urls = [post.coverImage, ...gallery.map((g) => g.url)].filter(Boolean) as string[];
    let touched = false;
    let nextCover = post.coverImage;
    const nextGallery = gallery.map((g) => ({ ...g }));

    for (const url of urls) {
      scanned++;
      if (!shouldProcess(url)) { skipped++; continue; }

      if (!mapping.has(url)) {
        console.log(`${DRY_RUN ? "[dry-run] " : ""}watermark: ${url}`);
        if (DRY_RUN) {
          mapping.set(url, url); // placeholder
        } else {
          try {
            const newUrl = await processUrl(url);
            mapping.set(url, newUrl);
            processedImages++;
            console.log(`  -> ${newUrl}`);
          } catch (err) {
            failed++;
            console.error(`  !! failed: ${err instanceof Error ? err.message : String(err)}`);
            continue;
          }
        }
      }

      const mapped = mapping.get(url);
      if (!mapped || mapped === url) continue;
      if (nextCover === url) { nextCover = mapped; touched = true; }
      for (const g of nextGallery) {
        if (g.url === url) { g.url = mapped; touched = true; }
      }
    }

    if (touched && !DRY_RUN) {
      await db().update(posts).set({
        coverImage: nextCover,
        gallery: nextGallery,
        updatedAt: new Date(),
      }).where(eq(posts.id, post.id));
      changedPosts++;
      console.log(`updated post: ${post.title}`);
    } else if (touched && DRY_RUN) {
      changedPosts++;
      console.log(`[dry-run] would update post: ${post.title}`);
    }
  }

  console.log("\nDone.");
  console.log(JSON.stringify({ posts: all.length, scannedUrls: scanned, processedImages, changedPosts, skipped, failed, dryRun: DRY_RUN, includeExternal: INCLUDE_EXTERNAL }, null, 2));
  if (failed > 0) process.exitCode = 1;
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
