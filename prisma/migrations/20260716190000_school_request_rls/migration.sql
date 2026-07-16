-- SchoolRequest was added after the initial RLS migration.
-- Enable RLS + revoke PostgREST roles so Data API cannot read/write it.
-- Prisma (database owner / service connection) continues to bypass RLS.

ALTER TABLE "SchoolRequest" ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "SchoolRequest" FROM anon, authenticated;
