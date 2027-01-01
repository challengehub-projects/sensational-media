// Applies migrations/001_web_push.sql against DATABASE_URL (Neon).
// Usage: npm run db:migrate:push
import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const sqlPath = path.join(__dirname, "..", "migrations", "001_web_push.sql");

if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is not set. Add it to server/.env first.");
  process.exit(1);
}

const url = new URL(process.env.DATABASE_URL);
const mode = url.searchParams.get("sslmode");
if (!mode || mode === "require" || mode === "prefer" || mode === "verify-ca") {
  url.searchParams.set("sslmode", "verify-full");
}

const client = new pg.Client({ connectionString: url.toString(), connectionTimeoutMillis: 20_000 });

try {
  await client.connect();
  await client.query(fs.readFileSync(sqlPath, "utf8"));
  console.log("Web Push migration applied successfully (push_subscriptions, push_broadcasts).");
} catch (err) {
  console.error("Migration failed:", err instanceof Error ? err.message : err);
  process.exitCode = 1;
} finally {
  await client.end().catch(() => {});
}
