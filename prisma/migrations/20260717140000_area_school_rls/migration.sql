-- Lock Area & School against Supabase Data API (PostgREST).
-- Prisma via DATABASE_URL (owner/service role) continues to work.

ALTER TABLE "Area" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "School" ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "Area" FROM anon, authenticated;
REVOKE ALL ON TABLE "School" FROM anon, authenticated;
