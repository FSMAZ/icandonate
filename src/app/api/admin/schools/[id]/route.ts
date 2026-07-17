import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const patchSchema = z.object({
  status: z.enum(["APPROVED", "REJECTED"]),
  reviewNote: z.string().trim().max(500).optional().nullable(),
});

async function requireAdmin() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return { ok: false as const, error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  }
  const user = await prisma.user.findFirst({
    where: { id: session.user.id, deletedAt: null, isAdmin: true },
    select: { id: true },
  });
  if (!user) {
    return { ok: false as const, error: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
  }
  return { ok: true as const, userId: user.id };
}

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } },
) {
  try {
    const auth = await requireAdmin();
    if (!auth.ok) return auth.error;

    const body = await request.json();
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid input" },
        { status: 400 },
      );
    }

    const school = await prisma.school.findUnique({
      where: { id: params.id },
      select: { id: true, status: true, areaId: true },
    });
    if (!school) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    if (school.status !== "PENDING") {
      return NextResponse.json(
        { error: "Only pending schools can be reviewed" },
        { status: 400 },
      );
    }

    if (parsed.data.status === "REJECTED" && !parsed.data.reviewNote?.trim()) {
      return NextResponse.json(
        { error: "Add a short note when rejecting" },
        { status: 400 },
      );
    }

    const updated = await prisma.school.update({
      where: { id: school.id },
      data: {
        status: parsed.data.status,
        reviewNote:
          parsed.data.status === "REJECTED"
            ? parsed.data.reviewNote!.trim()
            : null,
        reviewedById: auth.userId,
      },
      select: {
        id: true,
        name: true,
        status: true,
        reviewNote: true,
        areaId: true,
      },
    });

    // When a school is approved, make sure its area is selectable
    if (updated.status === "APPROVED") {
      await prisma.area.update({
        where: { id: updated.areaId },
        data: { isActive: true },
      });
    }

    return NextResponse.json({ school: updated });
  } catch (error) {
    console.error("Admin patch school error:", error);
    return NextResponse.json(
      { error: "Something went wrong" },
      { status: 500 },
    );
  }
}
