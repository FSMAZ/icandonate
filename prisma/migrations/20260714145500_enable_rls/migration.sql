-- Lock down Supabase Data API (PostgREST).
-- App uses Prisma via the Postgres connection string, which bypasses RLS.
-- With RLS on and no public policies, anon/authenticated cannot read or write via the API.

ALTER TABLE "User" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Listing" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ListingView" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Message" ENABLE ROW LEVEL SECURITY;

-- Explicit deny for anon/authenticated roles (defense in depth)
REVOKE ALL ON TABLE "User" FROM anon, authenticated;
REVOKE ALL ON TABLE "Listing" FROM anon, authenticated;
REVOKE ALL ON TABLE "ListingView" FROM anon, authenticated;
REVOKE ALL ON TABLE "Message" FROM anon, authenticated;
