-- Internal admin comments on campaigns

CREATE TABLE IF NOT EXISTS "AdminComment" (
    "id" TEXT NOT NULL,
    "campaignId" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AdminComment_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "AdminComment_campaignId_createdAt_idx" ON "AdminComment"("campaignId", "createdAt");
CREATE INDEX IF NOT EXISTS "AdminComment_authorId_idx" ON "AdminComment"("authorId");

ALTER TABLE "AdminComment" DROP CONSTRAINT IF EXISTS "AdminComment_campaignId_fkey";
ALTER TABLE "AdminComment" ADD CONSTRAINT "AdminComment_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "Campaign"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "AdminComment" DROP CONSTRAINT IF EXISTS "AdminComment_authorId_fkey";
ALTER TABLE "AdminComment" ADD CONSTRAINT "AdminComment_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
