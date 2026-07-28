import { REVEAL_CONTACT_IN_LIST } from "@/lib/config";
import { prisma } from "@/lib/prisma";

export type DashboardListingStat = {
  id: string;
  type: string;
  priceType: string | null;
  priceAmount: number | null;
  school: string;
  grade: string;
  booksDetail: string;
  condition: string | null;
  notes: string;
  meetupMethod: string;
  city: string;
  status: string;
  createdAt: string;
  expiresAt: string | null;
  views: number;
  contacts: number;
  messages: number;
  lastActivityAt: string | null;
};

export type DashboardPerson = {
  userId: string;
  name: string;
  listingId: string;
  listingSchool: string;
  listingGrade: string;
  at: string;
  kind: "contact" | "message";
  phone?: string;
  email?: string;
  lastMessagePreview?: string;
};

export type DashboardPayload = {
  revealContact: boolean;
  listings: DashboardListingStat[];
  people: DashboardPerson[];
  stats: {
    active: number;
    sold: number;
    donated: number;
    views: number;
    contacts: number;
    messages: number;
  };
  assist: {
    /** Requests I opened (help I asked for) */
    received: number;
    /** Donations I made (help I gave) */
    given: number;
    total: number;
  };
};

/**
 * Owner dashboard: own listings + who contacted / messaged them.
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
      priceAmount: true,
      school: true,
      grade: true,
      booksDetail: true,
      condition: true,
      notes: true,
      meetupMethod: true,
      city: true,
      status: true,
      createdAt: true,
      expiresAt: true,
      _count: {
        select: { views: true, messages: true },
      },
    },
  });

  const listingIds = listings.map((l) => l.id);

  const [messageContacts, views, recentMessages] = await Promise.all([
    listingIds.length === 0
      ? Promise.resolve([])
      : prisma.message.findMany({
          where: {
            listingId: { in: listingIds },
            senderId: { not: userId },
          },
          select: { listingId: true, senderId: true },
          distinct: ["listingId", "senderId"],
        }),
    listingIds.length === 0
      ? Promise.resolve([])
      : prisma.listingView.findMany({
          where: { listingId: { in: listingIds } },
          orderBy: { viewedAt: "desc" },
          take: 80,
          select: {
            listingId: true,
            viewedAt: true,
            viewerUserId: true,
          },
        }),
    listingIds.length === 0
      ? Promise.resolve([])
      : prisma.message.findMany({
          where: {
            listingId: { in: listingIds },
            senderId: { not: userId },
          },
          orderBy: { createdAt: "desc" },
          take: 60,
          select: {
            listingId: true,
            senderId: true,
            content: true,
            createdAt: true,
            sender: {
              select: { id: true, name: true, phone: true, email: true },
            },
          },
        }),
  ]);

  const viewerIds = Array.from(new Set(views.map((v) => v.viewerUserId)));
  const viewers =
    viewerIds.length === 0
      ? []
      : await prisma.user.findMany({
          where: { id: { in: viewerIds } },
          select: { id: true, name: true, phone: true, email: true },
        });
  const viewerById = new Map(viewers.map((u) => [u.id, u]));
  const listingById = new Map(listings.map((l) => [l.id, l]));

  const contactsByListing = new Map<string, number>();
  for (const row of messageContacts) {
    contactsByListing.set(
      row.listingId,
      (contactsByListing.get(row.listingId) ?? 0) + 1,
    );
  }

  const lastActivityByListing = new Map<string, Date>();
  for (const v of views) {
    const prev = lastActivityByListing.get(v.listingId);
    if (!prev || v.viewedAt > prev) {
      lastActivityByListing.set(v.listingId, v.viewedAt);
    }
  }
  for (const m of recentMessages) {
    const prev = lastActivityByListing.get(m.listingId);
    if (!prev || m.createdAt > prev) {
      lastActivityByListing.set(m.listingId, m.createdAt);
    }
  }

  const people: DashboardPerson[] = [];
  const seen = new Set<string>();

  // One row per person+listing. Message wins over bare contact tap.
  for (const m of recentMessages) {
    const key = `${m.listingId}:${m.senderId}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const listing = listingById.get(m.listingId);
    if (!listing) continue;
    people.push({
      userId: m.sender.id,
      name: m.sender.name,
      listingId: listing.id,
      listingSchool: listing.school,
      listingGrade: listing.grade,
      at: m.createdAt.toISOString(),
      kind: "message",
      phone: REVEAL_CONTACT_IN_LIST ? m.sender.phone || undefined : undefined,
      email: REVEAL_CONTACT_IN_LIST ? m.sender.email || undefined : undefined,
      lastMessagePreview: m.content.slice(0, 120),
    });
  }

  for (const v of views) {
    const key = `${v.listingId}:${v.viewerUserId}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const listing = listingById.get(v.listingId);
    const viewer = viewerById.get(v.viewerUserId);
    if (!listing || !viewer) continue;
    people.push({
      userId: viewer.id,
      name: viewer.name,
      listingId: listing.id,
      listingSchool: listing.school,
      listingGrade: listing.grade,
      at: v.viewedAt.toISOString(),
      kind: "contact",
      phone: REVEAL_CONTACT_IN_LIST ? viewer.phone || undefined : undefined,
      email: REVEAL_CONTACT_IN_LIST ? viewer.email || undefined : undefined,
    });
  }

  people.sort(
    (a, b) => new Date(b.at).getTime() - new Date(a.at).getTime(),
  );

  const mappedListings: DashboardListingStat[] = listings.map((listing) => ({
    id: listing.id,
    type: listing.type,
    priceType: listing.priceType,
    priceAmount: listing.priceAmount,
    school: listing.school,
    grade: listing.grade,
    booksDetail: listing.booksDetail,
    condition: listing.condition,
    notes: listing.notes,
    meetupMethod: listing.meetupMethod,
    city: listing.city,
    status: listing.status,
    createdAt: listing.createdAt.toISOString(),
    expiresAt: listing.expiresAt?.toISOString() ?? null,
    views: listing._count.views,
    contacts: Math.max(
      contactsByListing.get(listing.id) ?? 0,
      // Contact taps are stored as ListingView rows
      0,
    ),
    messages: listing._count.messages,
    lastActivityAt:
      lastActivityByListing.get(listing.id)?.toISOString() ?? null,
  }));

  // Prefer unique contact people from views when message contacts are empty
  for (const listing of mappedListings) {
    const viewContacts = views.filter((v) => v.listingId === listing.id).length;
    listing.contacts = Math.max(listing.contacts, viewContacts);
  }

  const stats = {
    active: mappedListings.filter((l) => l.status === "active").length,
    sold: mappedListings.filter((l) => l.status === "sold").length,
    donated: mappedListings.filter((l) => l.status === "donated").length,
    views: mappedListings.reduce((s, l) => s + l.views, 0),
    contacts: mappedListings.reduce((s, l) => s + l.contacts, 0),
    messages: mappedListings.reduce((s, l) => s + l.messages, 0),
  };

  const [assistReceived, assistGiven] = await Promise.all([
    prisma.campaign.count({
      where: {
        creatorId: userId,
        status: { notIn: ["CANCELLED", "REJECTED"] },
      },
    }),
    prisma.donation.count({
      where: {
        donorId: userId,
        status: { in: ["CONFIRMED", "PARTIAL", "PENDING"] },
      },
    }),
  ]);

  return {
    revealContact: REVEAL_CONTACT_IN_LIST,
    listings: mappedListings,
    people: people.slice(0, 50),
    stats,
    assist: {
      received: assistReceived,
      given: assistGiven,
      total: assistReceived + assistGiven,
    },
  };
}
