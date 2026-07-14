import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

/**
 * Contact intent: log the view and return the listing owner's phone + email
 * so the viewer can see them before opening chat.
 */
export async function POST(
  _request: Request,
  { params }: { params: { id: string } }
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
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
          },
        },
      },
    });

    if (!listing || listing.status !== "active") {
      return NextResponse.json({ error: "Listing not found" }, { status: 404 });
    }

    if (listing.userId === session.user.id) {
      return NextResponse.json(
        { error: "Cannot contact your own listing" },
        { status: 400 }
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
    });

    return NextResponse.json({
      view,
      ownerId: listing.user.id,
      listingId: listing.id,
      owner: {
        name: listing.user.name,
        email: listing.user.email,
        phone: listing.user.phone || null,
      },
    });
  } catch (error) {
    console.error("Log listing view error:", error);
    return NextResponse.json(
      { error: "Something went wrong" },
      { status: 500 }
    );
  }
}
