import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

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
      select: { id: true, userId: true, status: true },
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
      ownerId: listing.userId,
      listingId: listing.id,
    });
  } catch (error) {
    console.error("Log listing view error:", error);
    return NextResponse.json(
      { error: "Something went wrong" },
      { status: 500 }
    );
  }
}
