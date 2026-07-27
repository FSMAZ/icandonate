import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import {
  CONTACT_PRIORITIES,
  EMAIL_FREQUENCIES,
  parseContactChannels,
  serializeContactChannels,
  type ContactChannel,
} from "@/lib/config";
import { normalizePakistanPhone } from "@/lib/email";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const emailFreqValues = EMAIL_FREQUENCIES.map((e) => e.value) as [
  "daily",
  "weekly",
];
const contactValues = CONTACT_PRIORITIES.map((c) => c.value) as [
  ContactChannel,
  ...ContactChannel[],
];

const updateSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  phone: z.string().min(10, "Phone required"),
  emailFrequency: z.enum(emailFreqValues),
  contactPriority: z
    .array(z.enum(contactValues))
    .min(1, "Select at least one contact option"),
  primaryAreaId: z.string().min(1).nullable().optional(),
});

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const user = await prisma.user.findFirst({
    where: { id: session.user.id, deletedAt: null },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      emailFrequency: true,
      contactPriority: true,
      primaryAreaId: true,
      primaryArea: {
        select: { id: true, name: true, town: true, district: true },
      },
    },
  });

  if (!user) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json({
    user: {
      ...user,
      contactPriority: parseContactChannels(user.contactPriority),
    },
  });
}

export async function PATCH(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const parsed = updateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid input" },
        { status: 400 },
      );
    }

    const phone = normalizePakistanPhone(parsed.data.phone);
    if (!phone) {
      return NextResponse.json(
        { error: "Phone must be a valid Pakistani mobile" },
        { status: 400 },
      );
    }

    if (parsed.data.primaryAreaId) {
      const area = await prisma.area.findFirst({
        where: { id: parsed.data.primaryAreaId, isActive: true },
        select: { id: true },
      });
      if (!area) {
        return NextResponse.json({ error: "Invalid area" }, { status: 400 });
      }
    }

    const contactPriority = serializeContactChannels(
      parsed.data.contactPriority,
    );

    const user = await prisma.user.update({
      where: { id: session.user.id },
      data: {
        name: parsed.data.name.trim(),
        phone,
        emailFrequency: parsed.data.emailFrequency,
        contactPriority,
        ...(parsed.data.primaryAreaId !== undefined
          ? { primaryAreaId: parsed.data.primaryAreaId }
          : {}),
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        emailFrequency: true,
        contactPriority: true,
        primaryAreaId: true,
        primaryArea: {
          select: { id: true, name: true, town: true, district: true },
        },
      },
    });

    return NextResponse.json({
      user: {
        ...user,
        contactPriority: parseContactChannels(user.contactPriority),
      },
    });
  } catch (error) {
    console.error("Update profile error:", error);
    return NextResponse.json(
      { error: "Something went wrong" },
      { status: 500 },
    );
  }
}

/**
 * Soft-delete decision (pre-launch):
 * - Mark all user listings as status = "removed"
 * - Set user.deletedAt so login is blocked
 * - Keep User + Message rows for chat history integrity
 */
export async function DELETE() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = session.user.id;

    await prisma.$transaction([
      prisma.listing.updateMany({
        where: { userId },
        data: { status: "removed" },
      }),
      prisma.user.update({
        where: { id: userId },
        data: { deletedAt: new Date() },
      }),
    ]);

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Delete account error:", error);
    return NextResponse.json(
      { error: "Something went wrong" },
      { status: 500 },
    );
  }
}
