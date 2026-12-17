import { and, desc, eq } from "drizzle-orm";
import { db } from "../db/index.js";
import { comments, posts } from "../db/schema.js";
import { ApiError } from "../lib/http.js";

export async function listApprovedComments(postSlug: string) {
  const [post] = await db()
    .select({ id: posts.id, commentMode: posts.commentMode, status: posts.status })
    .from(posts)
    .where(eq(posts.slug, postSlug))
    .limit(1);
  if (!post || post.status !== "published") throw new ApiError(404, "Post not found");

  const items = await db()
    .select({
      id: comments.id,
      authorName: comments.authorName,
      body: comments.body,
      createdAt: comments.createdAt,
      status: comments.status,
    })
    .from(comments)
    .where(and(eq(comments.postId, post.id), eq(comments.status, "approved")))
    .orderBy(desc(comments.createdAt));

  return items;
}

export async function createComment(input: {
  postSlug: string;
  authorName?: string;
  body: string;
  deviceId?: string;
}) {
  const [post] = await db()
    .select({ id: posts.id, commentMode: posts.commentMode, status: posts.status })
    .from(posts)
    .where(eq(posts.slug, input.postSlug))
    .limit(1);

  if (!post || post.status !== "published") throw new ApiError(404, "Post not found");
  if (post.commentMode !== "open") {
    throw new ApiError(403, "Comments are not open for this post");
  }

  const body = input.body.trim();
  if (body.length < 2) throw new ApiError(400, "Comment is too short");
  if (body.length > 2000) throw new ApiError(400, "Comment is too long");

  const authorName = (input.authorName || "").trim().slice(0, 80) || "FUTO Reader";

  const [created] = await db()
    .insert(comments)
    .values({
      postId: post.id,
      authorName,
      body,
      deviceId: input.deviceId?.slice(0, 120) || null,
      // Default pending for moderation (admin can approve). 
      status: "pending",
    })
    .returning();

  return created;
}

export async function moderateComment(id: string, status: "approved" | "rejected") {
  const [updated] = await db()
    .update(comments)
    .set({ status })
    .where(eq(comments.id, id))
    .returning();
  if (!updated) throw new ApiError(404, "Comment not found");
  return updated;
}

export async function listPendingComments(limit = 50) {
  return db()
    .select({
      id: comments.id,
      postId: comments.postId,
      authorName: comments.authorName,
      body: comments.body,
      status: comments.status,
      createdAt: comments.createdAt,
    })
    .from(comments)
    .where(eq(comments.status, "pending"))
    .orderBy(desc(comments.createdAt))
    .limit(Math.min(Math.max(limit, 1), 200));
}

export async function deleteComment(id: string) {
  const [deleted] = await db().delete(comments).where(eq(comments.id, id)).returning({ id: comments.id });
  if (!deleted) throw new ApiError(404, "Comment not found");
  return deleted;
}
