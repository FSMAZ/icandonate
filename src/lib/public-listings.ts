import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";

export type PortalListingRow = {
  id: string;
  type: string;
  priceType: string | null;
  priceAmount: number | null;
  school: string;
  grade: string;
  booksDetail: string;
  ownerFirstName: string;
};

async function fetchPortalListings(): Promise<PortalListingRow[]> {
  const rows = await prisma.listing.findMany({
    where: {
      status: "active",
      city: "Malir Cantt",
      OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: 24,
    select: {
      id: true,
      type: true,
      priceType: true,
      priceAmount: true,
      school: true,
      grade: true,
      booksDetail: true,
      user: { select: { name: true } },
    },
  });

  return rows.map((listing) => ({
    id: listing.id,
    type: listing.type,
    priceType: listing.priceType,
    priceAmount: listing.priceAmount,
    school: listing.school,
    grade: listing.grade,
    booksDetail: listing.booksDetail,
    ownerFirstName: listing.user.name.split(" ")[0] || "Neighbour",
  }));
}

/** Public landing marquee - cached 60s to cut repeated DB hits. */
export const getCachedPortalListings = unstable_cache(
  fetchPortalListings,
  ["public-portal-listings-v1"],
  { revalidate: 60 },
);
