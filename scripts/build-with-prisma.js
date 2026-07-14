const { spawnSync } = require("child_process");
const path = require("path");

// Load local .env for `npm run build` (Vercel already injects env vars)
try {
  require("dotenv").config({ path: path.join(__dirname, "..", ".env") });
} catch {
  // dotenv optional if env already present (e.g. Vercel)
}

/**
 * Vercel often has only DATABASE_URL set.
 * Prisma requires DIRECT_URL when declared in schema — fall back so builds don't fail.
 * Prefer setting DIRECT_URL explicitly to the Supabase session pooler (port 5432).
 */
if (!process.env.DIRECT_URL && process.env.DATABASE_URL) {
  process.env.DIRECT_URL = process.env.DATABASE_URL;
  console.log("DIRECT_URL not set; using DATABASE_URL as fallback for Prisma.");
}

if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is required for build.");
  process.exit(1);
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
run("npx", ["prisma", "migrate", "deploy"]);
run("npx", ["next", "build"]);
