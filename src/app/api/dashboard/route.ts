import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { LISTING_ACTIVE_DAYS, REVEAL_CONTACT_IN_LIST } from "@/lib/config";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

async function expireStaleListingsForUser(userId: string) {
  const now = new Date();
  await prisma.listing.updateMany({
    where: {
      userId,
      status: "active",
      OR: [
        { expiresAt: { lte: now } },
        {
          AND: [
            { expiresAt: null },
            {
              createdAt: {
                lte: new Date(
                  now.getTime() - LISTING_ACTIVE_DAYS * 24 * 60 * 60 * 1000
                ),
              },
            },
          ],
        },
      ],
    },
    data: { status: "expired" },
  });
}

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = session.user.id;
    await expireStaleListingsForUser(userId);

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
        views: {
          orderBy: { viewedAt: "desc" },
          select: {
            viewerUserId: true,
            viewedAt: true,
          },
        },
        messages: {
          select: {
            senderId: true,
            createdAt: true,
          },
        },
      },
    });

    const listingStats = listings.map((listing) => {
      const contactIds = new Set(
        listing.messages
          .filter((m) => m.senderId !== userId)
          .map((m) => m.senderId)
      );
      return {
        id: listing.id,
        type: listing.type,
        priceType: listing.priceType,
        school: listing.school,
        grade: listing.grade,
        booksDetail: listing.booksDetail,
        condition: listing.condition,
        status: listing.status,
        createdAt: listing.createdAt,
        views: listing.views.length,
        contacts: contactIds.size,
      };
    });

    // People who viewed/contacted - merge views + message senders
    const peopleMap = new Map<
      string,
      {
        userId: string;
        listingId: string;
        school: string;
        at: Date;
        kind: "view" | "contact";
      }
    >();

    for (const listing of listings) {
      for (const view of listing.views) {
        if (view.viewerUserId === userId) continue;
        const key = `${listing.id}:${view.viewerUserId}`;
        const existing = peopleMap.get(key);
        if (!existing || view.viewedAt > existing.at) {
          peopleMap.set(key, {
            userId: view.viewerUserId,
            listingId: listing.id,
            school: listing.school,
            at: view.viewedAt,
            kind: existing?.kind === "contact" ? "contact" : "view",
          });
        }
      }
      for (const msg of listing.messages) {
        if (msg.senderId === userId) continue;
        const key = `${listing.id}:${msg.senderId}`;
        const existing = peopleMap.get(key);
        if (!existing || msg.createdAt > existing.at) {
          peopleMap.set(key, {
            userId: msg.senderId,
            listingId: listing.id,
            school: listing.school,
            at: existing && existing.at > msg.createdAt ? existing.at : msg.createdAt,
            kind: "contact",
          });
        } else {
          peopleMap.set(key, { ...existing, kind: "contact" });
        }
      }
    }

    const peopleIds = Array.from(
      new Set(Array.from(peopleMap.values()).map((p) => p.userId))
    );

    const users = await prisma.user.findMany({
      where: { id: { in: peopleIds }, deletedAt: null },
      select: {
        id: true,
        name: true,
        phone: true,
        email: true,
        listings: {
          where: { status: "active" },
          take: 1,
          orderBy: { createdAt: "desc" },
          select: { school: true },
        },
      },
    });

    const userById = new Map(users.map((u) => [u.id, u]));

    const people = Array.from(peopleMap.values())
      .map((p) => {
        const u = userById.get(p.userId);
        if (!u) return null;
        return {
          userId: u.id,
          name: u.name,
          school: u.listings[0]?.school ?? p.school,
          listingId: p.listingId,
          listingSchool: p.school,
          at: p.at.toISOString(),
          kind: p.kind,
          ...(REVEAL_CONTACT_IN_LIST
            ? {
                phone: u.phone,
                email: u.email,
              }
            : {}),
        };
      })
      .filter(Boolean)
      .sort(
        (a, b) =>
          new Date(b!.at).getTime() - new Date(a!.at).getTime()
      );

    return NextResponse.json({
      revealContact: REVEAL_CONTACT_IN_LIST,
      listings: listingStats,
      people,
    });
  } catch (error) {
    console.error("Dashboard error:", error);
    return NextResponse.json(
      { error: "Something went wrong" },
      { status: 500 }
    );
  }
}
