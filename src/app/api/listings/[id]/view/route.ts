import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import {
  contactShowsEmail,
  contactShowsPhone,
  parseContactChannels,
} from "@/lib/config";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

/**
 * Contact intent: log the view and return owner details
 * according to the owner's contactPriority settings (checkboxes).
 */
export async function POST(
  _request: Request,
  { params }: { params: { id: string } },
) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const listingId = params.id;

    const listing = await prisma.listing.findUnique({
      where: { id: listingId },
      select: {
        id: true,
        userId: true,
        status: true,
        expiresAt: true,
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            contactPriority: true,
          },
        },
      },
    });

    if (
      !listing ||
      listing.status !== "active" ||
      (listing.expiresAt && listing.expiresAt.getTime() <= Date.now())
    ) {
      return NextResponse.json({ error: "Listing not found" }, { status: 404 });
    }

    if (listing.userId === session.user.id) {
      return NextResponse.json(
        { error: "Cannot contact your own listing" },
        { status: 400 },
      );
    }

    const view = await prisma.listingView.upsert({
      where: {
        listingId_viewerUserId: {
          listingId,
          viewerUserId: session.user.id,
        },
      },
      create: {
        listingId,
        viewerUserId: session.user.id,
      },
      update: {
        viewedAt: new Date(),
      },
      select: { id: true, listingId: true, viewedAt: true },
    });

    const channels = parseContactChannels(listing.user.contactPriority);
    const showEmail = contactShowsEmail(listing.user.contactPriority);
    const showPhone = contactShowsPhone(listing.user.contactPriority);

    return NextResponse.json({
      view,
      ownerId: listing.user.id,
      listingId: listing.id,
      contactPriority: channels,
      owner: {
        name: listing.user.name,
        email: showEmail ? listing.user.email : null,
        phone: showPhone ? listing.user.phone || null : null,
      },
    });
  } catch (error) {
    console.error("Log listing view error:", error);
    return NextResponse.json(
      { error: "Something went wrong" },
      { status: 500 },
    );
  }
}
