import { REVEAL_CONTACT_IN_LIST } from "@/lib/config";
import { prisma } from "@/lib/prisma";

export type DashboardListingStat = {
  id: string;
  type: string;
  priceType: string | null;
  school: string;
  grade: string;
  booksDetail: string;
  condition: string | null;
  status: string;
  createdAt: Date;
  views: number;
  contacts: number;
};

export type DashboardPayload = {
  revealContact: boolean;
  listings: DashboardListingStat[];
  people: [];
};

/**
 * Lean dashboard payload for the signed-in owner.
 * Skips expire sweeps (listings feed handles those) to keep first paint fast.
 */
export async function getDashboardData(
  userId: string,
): Promise<DashboardPayload> {
  const listings = await prisma.listing.findMany({
    where: {
      userId,
      status: { not: "removed" },
    },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      type: true,
      priceType: true,
      school: true,
      grade: true,
      booksDetail: true,
      condition: true,
      status: true,
      createdAt: true,
      _count: {
        select: { views: true },
      },
    },
  });

  const listingIds = listings.map((l) => l.id);

  const contactRows =
    listingIds.length === 0
      ? []
      : await prisma.message.findMany({
          where: {
            listingId: { in: listingIds },
            senderId: { not: userId },
          },
          select: { listingId: true, senderId: true },
          distinct: ["listingId", "senderId"],
        });

  const contactsByListing = new Map<string, number>();
  for (const row of contactRows) {
    contactsByListing.set(
      row.listingId,
      (contactsByListing.get(row.listingId) ?? 0) + 1,
    );
  }

  return {
    revealContact: REVEAL_CONTACT_IN_LIST,
    listings: listings.map((listing) => ({
      id: listing.id,
      type: listing.type,
      priceType: listing.priceType,
      school: listing.school,
      grade: listing.grade,
      booksDetail: listing.booksDetail,
      condition: listing.condition,
      status: listing.status,
      createdAt: listing.createdAt,
      views: listing._count.views,
      contacts: contactsByListing.get(listing.id) ?? 0,
    })),
    people: [],
  };
}
