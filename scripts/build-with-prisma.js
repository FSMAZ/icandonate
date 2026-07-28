const { spawnSync } = require("child_process");
const path = require("path");

// Load local .env for `npm run build` (Vercel injects env vars; no .env file there)
try {
  require("dotenv").config({ path: path.join(__dirname, "..", ".env") });
} catch {
  // ignore
}

const PLACEHOLDER =
  "postgresql://build:build@127.0.0.1:5432/build?schema=public";

/**
 * Only migrate against a real remote DB. Misconfigured Vercel projects often
 * still have DATABASE_URL=localhost or file:./dev.db - those must not fail CI.
 */
function isReachableBuildDatabase(url) {
  const raw = (url || "").trim();
  if (!raw) return false;
  const lower = raw.toLowerCase();
  if (lower.startsWith("file:")) return false;
  if (lower.includes("localhost") || lower.includes("127.0.0.1")) return false;
  if (lower.includes("@build:build@") || lower.includes("://build:build@")) {
    return false;
  }
  return true;
}

const configuredUrl = process.env.DATABASE_URL?.trim() || "";
const canMigrate = isReachableBuildDatabase(configuredUrl);

if (!canMigrate) {
  console.warn(
    "DATABASE_URL missing or points to localhost/file: skipping prisma migrate deploy so the build can finish. Set a real Supabase DATABASE_URL + DIRECT_URL on this Vercel project for live migrations.",
  );
  if (!configuredUrl) {
    process.env.DATABASE_URL = PLACEHOLDER;
  }
  if (!process.env.DIRECT_URL?.trim()) {
    process.env.DIRECT_URL = process.env.DATABASE_URL || PLACEHOLDER;
  }
} else if (!process.env.DIRECT_URL?.trim()) {
  process.env.DIRECT_URL = process.env.DATABASE_URL;
  console.log("DIRECT_URL not set; using DATABASE_URL as fallback for Prisma.");
}

function run(command, args) {
  const result = spawnSync(command, args, {
    stdio: "inherit",
    env: process.env,
    shell: process.platform === "win32",
  });
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

run("npx", ["prisma", "generate"]);

if (canMigrate) {
  run("npx", ["prisma", "migrate", "deploy"]);
} else {
  console.warn("Skipped: prisma migrate deploy (no usable remote DATABASE_URL).");
}

run("npx", ["next", "build"]);
