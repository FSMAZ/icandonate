import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { decodeThreadId } from "@/lib/messages";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: { threadId: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const decoded = decodeThreadId(params.threadId);
    if (!decoded) {
      return NextResponse.json({ error: "Invalid thread" }, { status: 400 });
    }

    const { listingId, otherUserId } = decoded;
    const userId = session.user.id;

    if (otherUserId === userId) {
      return NextResponse.json({ error: "Invalid thread" }, { status: 400 });
    }

    const [listing, other] = await Promise.all([
      prisma.listing.findUnique({
        where: { id: listingId },
        select: {
          id: true,
          school: true,
          type: true,
          status: true,
          grade: true,
          city: true,
          booksDetail: true,
          priceType: true,
          priceAmount: true,
          condition: true,
          userId: true,
          createdAt: true,
        },
      }),
      prisma.user.findFirst({
        where: { id: otherUserId, deletedAt: null },
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          image: true,
          contactPriority: true,
          createdAt: true,
        },
      }),
    ]);

    if (!listing) {
      return NextResponse.json({ error: "Listing not found" }, { status: 404 });
    }

    // Participants: listing owner + any counterparty user
    const isOwner = listing.userId === userId;
    const otherIsOwner = listing.userId === otherUserId;
    if (!isOwner && !otherIsOwner) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    if (!other) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    await prisma.message.updateMany({
      where: {
        listingId,
        senderId: otherUserId,
        receiverId: userId,
        read: false,
      },
      data: { read: true },
    });

    const messages = await prisma.message.findMany({
      where: {
        listingId,
        OR: [
          { senderId: userId, receiverId: otherUserId },
          { senderId: otherUserId, receiverId: userId },
        ],
      },
      orderBy: { createdAt: "asc" },
      take: 300,
      select: {
        id: true,
        content: true,
        senderId: true,
        receiverId: true,
        read: true,
        createdAt: true,
      },
    });

    const showEmail = other.contactPriority.includes("show_email");
    const showPhone = other.contactPriority.includes("show_phone");

    return NextResponse.json({
      thread: {
        listingId,
        school: listing.school,
        listingType: listing.type,
        listing: {
          id: listing.id,
          school: listing.school,
          type: listing.type,
          status: listing.status,
          grade: listing.grade,
          city: listing.city,
          booksDetail: listing.booksDetail,
          priceType: listing.priceType,
          priceAmount: listing.priceAmount,
          condition: listing.condition,
          createdAt: listing.createdAt,
        },
        otherUser: {
          id: other.id,
          name: other.name,
          image: other.image,
          email: showEmail ? other.email : null,
          phone: showPhone && other.phone ? other.phone : null,
          memberSince: other.createdAt,
        },
        messageCount: messages.length,
      },
      messages,
    });
  } catch (error) {
    console.error("Get thread error:", error);
    return NextResponse.json(
      { error: "Something went wrong" },
      { status: 500 }
    );
  }
}
