import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { OTHER_HOME_LABEL } from "@/lib/config";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const statusSchema = z.object({
  status: z.enum(["sold", "donated", "active", "removed"]),
});

/** Single listing for View modal / deep links (auth required). */
export async function GET(
  _request: Request,
  { params }: { params: { id: string } },
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const listing = await prisma.listing.findFirst({
      where: {
        id: params.id,
        status: "active",
        OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
      },
      select: {
        id: true,
        type: true,
        priceType: true,
        priceAmount: true,
        school: true,
        schoolId: true,
        grade: true,
        booksDetail: true,
        condition: true,
        notes: true,
        meetupMethod: true,
        city: true,
        status: true,
        createdAt: true,
        expiresAt: true,
        userId: true,
        schoolRef: {
          select: {
            id: true,
            name: true,
            type: true,
            area: { select: { name: true } },
          },
        },
        user: { select: { id: true, name: true } },
        views: {
          where: { viewerUserId: session.user.id },
          take: 1,
          select: { id: true },
        },
      },
    });

    if (!listing) {
      return NextResponse.json({ error: "Listing not found" }, { status: 404 });
    }

    return NextResponse.json({
      listing: {
        id: listing.id,
        type: listing.type,
        priceType: listing.priceType,
        priceAmount: listing.priceAmount,
        school: listing.school,
        schoolId: listing.schoolId,
        institutionType:
          listing.schoolRef?.type ??
          (listing.school === OTHER_HOME_LABEL ? "OTHER" : null),
        areaName: listing.schoolRef?.area.name ?? null,
        grade: listing.grade,
        booksDetail: listing.booksDetail,
        condition: listing.condition,
        notes: listing.notes,
        meetupMethod: listing.meetupMethod,
        city: listing.city,
        status: listing.status,
        createdAt: listing.createdAt,
        expiresAt: listing.expiresAt,
        ownerFirstName: listing.user.name.split(" ")[0],
        ownerId: listing.user.id,
        isMine: session.user.id === listing.userId,
        contacted: listing.views.length > 0,
      },
    });
  } catch (error) {
    console.error("Get listing error:", error);
    return NextResponse.json(
      { error: "Something went wrong" },
      { status: 500 },
    );
  }
}

/**
 * Soft-delete: status → "removed". Keeps messages/views for history.
 * Only the listing owner can delete.
 */
export async function DELETE(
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

    if (!listing || listing.status === "removed") {
      return NextResponse.json({ error: "Listing not found" }, { status: 404 });
    }

    if (listing.userId !== session.user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    await prisma.listing.update({
      where: { id: listingId },
      data: { status: "removed" },
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Delete listing error:", error);
    return NextResponse.json(
      { error: "Something went wrong" },
      { status: 500 }
    );
  }
}

/** Mark listing sold / donated (or restore to active). */
export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const parsed = statusSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid status" },
        { status: 400 }
      );
    }

    const listing = await prisma.listing.findUnique({
      where: { id: params.id },
      select: { id: true, userId: true, status: true },
    });

    if (!listing || listing.status === "removed") {
      return NextResponse.json({ error: "Listing not found" }, { status: 404 });
    }

    if (listing.userId !== session.user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const updated = await prisma.listing.update({
      where: { id: listing.id },
      data: { status: parsed.data.status },
      select: {
        id: true,
        status: true,
        type: true,
        school: true,
      },
    });

    return NextResponse.json({ listing: updated });
  } catch (error) {
    console.error("Update listing status error:", error);
    return NextResponse.json(
      { error: "Something went wrong" },
      { status: 500 }
    );
  }
}
