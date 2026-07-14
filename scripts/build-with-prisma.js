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

const hasDatabaseUrl = Boolean(process.env.DATABASE_URL?.trim());

if (!hasDatabaseUrl) {
  console.warn(
    "DATABASE_URL not set — skipping prisma migrate. Using a placeholder so `next build` can finish. Add DATABASE_URL + DIRECT_URL on Vercel before going live."
  );
  process.env.DATABASE_URL = PLACEHOLDER;
  process.env.DIRECT_URL = PLACEHOLDER;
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

if (hasDatabaseUrl) {
  run("npx", ["prisma", "migrate", "deploy"]);
} else {
  console.warn("Skipped: prisma migrate deploy (no DATABASE_URL).");
}

run("npx", ["next", "build"]);
