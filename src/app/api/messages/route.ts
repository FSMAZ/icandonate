import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { encodeThreadId } from "@/lib/messages";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

/** Cap message scan for thread list - enough for active inboxes without unbounded reads. */
const THREAD_SCAN_LIMIT = 800;

const sendSchema = z.object({
  listingId: z.string().min(1),
  receiverId: z.string().min(1),
  content: z.string().trim().min(1, "Message cannot be empty").max(2000),
});

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = session.user.id;

    const messageSelect = {
      id: true,
      listingId: true,
      senderId: true,
      receiverId: true,
      content: true,
      read: true,
      createdAt: true,
      listing: {
        select: {
          id: true,
          school: true,
          type: true,
          userId: true,
        },
      },
      sender: { select: { id: true, name: true } },
      receiver: { select: { id: true, name: true } },
    } as const;

    // Two indexed lookups beat a single OR scan on senderId/receiverId.
    const half = Math.ceil(THREAD_SCAN_LIMIT / 2);
    const [sent, received] = await Promise.all([
      prisma.message.findMany({
        where: { senderId: userId },
        orderBy: { createdAt: "desc" },
        take: half,
        select: messageSelect,
      }),
      prisma.message.findMany({
        where: { receiverId: userId },
        orderBy: { createdAt: "desc" },
        take: half,
        select: messageSelect,
      }),
    ]);

    const seen = new Set<string>();
    const messages = [...sent, ...received]
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .filter((m) => {
        if (seen.has(m.id)) return false;
        seen.add(m.id);
        return true;
      })
      .slice(0, THREAD_SCAN_LIMIT);

    // Only people who tapped Contact on MY listings (ListingView).
    const myListingIds = Array.from(
      new Set(
        messages
          .filter((m) => m.listing.userId === userId)
          .map((m) => m.listingId),
      ),
    );
    const contactViews =
      myListingIds.length === 0
        ? []
        : await prisma.listingView.findMany({
            where: { listingId: { in: myListingIds } },
            select: { listingId: true, viewerUserId: true },
          });
    const contactedKeys = new Set(
      contactViews.map((v) => `${v.listingId}:${v.viewerUserId}`),
    );

    type Thread = {
      threadId: string;
      listingId: string;
      otherUserId: string;
      otherUserName: string;
      school: string;
      listingType: string;
      lastMessage: string;
      lastMessageAt: string;
      unreadCount: number;
    };

    const threadMap = new Map<string, Thread>();

    for (const msg of messages) {
      // Inbox = chats about MY listings from people who contacted me.
      if (msg.listing.userId !== userId) continue;

      const otherUserId =
        msg.senderId === userId ? msg.receiverId : msg.senderId;
      const otherUserName =
        msg.senderId === userId ? msg.receiver.name : msg.sender.name;
      const contactKey = `${msg.listingId}:${otherUserId}`;
      if (!contactedKeys.has(contactKey)) continue;

      const key = encodeThreadId(msg.listingId, otherUserId);

      if (!threadMap.has(key)) {
        threadMap.set(key, {
          threadId: key,
          listingId: msg.listingId,
          otherUserId,
          otherUserName,
          school: msg.listing.school,
          listingType: msg.listing.type,
          lastMessage: msg.content,
          lastMessageAt: msg.createdAt.toISOString(),
          unreadCount: 0,
        });
      }

      if (msg.receiverId === userId && !msg.read) {
        const t = threadMap.get(key)!;
        t.unreadCount += 1;
      }
    }

    const threads = Array.from(threadMap.values()).sort(
      (a, b) =>
        new Date(b.lastMessageAt).getTime() -
        new Date(a.lastMessageAt).getTime(),
    );

    return NextResponse.json({ threads });
  } catch (error) {
    console.error("List threads error:", error);
    return NextResponse.json(
      { error: "Something went wrong" },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const parsed = sendSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid input" },
        { status: 400 },
      );
    }

    const { listingId, receiverId, content } = parsed.data;
    const senderId = session.user.id;

    if (receiverId === senderId) {
      return NextResponse.json(
        { error: "Cannot message yourself" },
        { status: 400 },
      );
    }

    const [listing, receiver] = await Promise.all([
      prisma.listing.findUnique({
        where: { id: listingId },
        select: { id: true, userId: true, status: true },
      }),
      prisma.user.findFirst({
        where: { id: receiverId, deletedAt: null },
        select: { id: true },
      }),
    ]);

    if (!listing || listing.status === "removed") {
      return NextResponse.json({ error: "Listing not found" }, { status: 404 });
    }

    const isOwner = listing.userId === senderId;
    const isReceiverOwner = listing.userId === receiverId;
    if (!isOwner && !isReceiverOwner) {
      return NextResponse.json(
        { error: "Invalid listing participants" },
        { status: 403 },
      );
    }

    if (!receiver) {
      return NextResponse.json(
        { error: "Receiver not found" },
        { status: 404 },
      );
    }

    const message = await prisma.message.create({
      data: {
        listingId,
        senderId,
        receiverId,
        content,
      },
      select: {
        id: true,
        listingId: true,
        senderId: true,
        receiverId: true,
        content: true,
        read: true,
        createdAt: true,
        sender: { select: { id: true, name: true } },
        receiver: { select: { id: true, name: true } },
      },
    });

    return NextResponse.json({ message }, { status: 201 });
  } catch (error) {
    console.error("Send message error:", error);
    return NextResponse.json(
      { error: "Something went wrong" },
      { status: 500 },
    );
  }
}
