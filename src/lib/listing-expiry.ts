import { prisma } from "@/lib/prisma";
import { LISTING_ACTIVE_DAYS } from "@/lib/config";

/** At most one global expire sweep every N ms (avoids write storms on every feed hit). */
const EXPIRE_THROTTLE_MS = 5 * 60 * 1000;
let lastGlobalExpireAt = 0;

/** Per-user expire throttle for dashboard. */
const userExpireAt = new Map<string, number>();
const USER_EXPIRE_THROTTLE_MS = 2 * 60 * 1000;

function staleActiveWhere(extra?: { userId?: string }) {
  const now = new Date();
  return {
    ...(extra?.userId ? { userId: extra.userId } : {}),
    status: "active" as const,
    OR: [
      { expiresAt: { lte: now } },
      {
        AND: [
          { expiresAt: null },
          {
            createdAt: {
              lte: new Date(
                now.getTime() - LISTING_ACTIVE_DAYS * 24 * 60 * 60 * 1000,
              ),
            },
          },
        ],
      },
    ],
  };
}

export async function expireStaleListingsThrottled() {
  const now = Date.now();
  if (now - lastGlobalExpireAt < EXPIRE_THROTTLE_MS) return;
  lastGlobalExpireAt = now;
  await prisma.listing.updateMany({
    where: staleActiveWhere(),
    data: { status: "expired" },
  });
}

export async function expireStaleListingsForUserThrottled(userId: string) {
  const now = Date.now();
  const prev = userExpireAt.get(userId) ?? 0;
  if (now - prev < USER_EXPIRE_THROTTLE_MS) return;
  userExpireAt.set(userId, now);
  await prisma.listing.updateMany({
    where: staleActiveWhere({ userId }),
    data: { status: "expired" },
  });
}
