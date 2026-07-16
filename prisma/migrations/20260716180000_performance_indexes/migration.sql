-- Performance indexes for feed, dashboard, messages, and auth lookups.

CREATE INDEX IF NOT EXISTS "User_emailVerifyToken_idx" ON "User"("emailVerifyToken");
CREATE INDEX IF NOT EXISTS "User_deletedAt_idx" ON "User"("deletedAt");

CREATE INDEX IF NOT EXISTS "Listing_status_createdAt_idx" ON "Listing"("status", "createdAt");
CREATE INDEX IF NOT EXISTS "Listing_status_school_grade_idx" ON "Listing"("status", "school", "grade");
CREATE INDEX IF NOT EXISTS "Listing_userId_status_createdAt_idx" ON "Listing"("userId", "status", "createdAt");
CREATE INDEX IF NOT EXISTS "Listing_status_expiresAt_idx" ON "Listing"("status", "expiresAt");
CREATE INDEX IF NOT EXISTS "Listing_city_status_createdAt_idx" ON "Listing"("city", "status", "createdAt");
CREATE INDEX IF NOT EXISTS "Listing_userId_createdAt_idx" ON "Listing"("userId", "createdAt");

CREATE INDEX IF NOT EXISTS "ListingView_listingId_viewedAt_idx" ON "ListingView"("listingId", "viewedAt");
CREATE INDEX IF NOT EXISTS "ListingView_viewerUserId_viewedAt_idx" ON "ListingView"("viewerUserId", "viewedAt");

CREATE INDEX IF NOT EXISTS "Message_receiverId_read_idx" ON "Message"("receiverId", "read");
CREATE INDEX IF NOT EXISTS "Message_listingId_createdAt_idx" ON "Message"("listingId", "createdAt");
CREATE INDEX IF NOT EXISTS "Message_senderId_createdAt_idx" ON "Message"("senderId", "createdAt");
CREATE INDEX IF NOT EXISTS "Message_receiverId_createdAt_idx" ON "Message"("receiverId", "createdAt");
CREATE INDEX IF NOT EXISTS "Message_listingId_senderId_receiverId_idx" ON "Message"("listingId", "senderId", "receiverId");

CREATE INDEX IF NOT EXISTS "SchoolRequest_status_createdAt_idx" ON "SchoolRequest"("status", "createdAt");
CREATE INDEX IF NOT EXISTS "SchoolRequest_userId_idx" ON "SchoolRequest"("userId");
