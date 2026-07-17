import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { findSimilarSchool } from "@/lib/school-match";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const createSchema = z.object({
  areaId: z.string().min(1, "Select an area"),
  name: z.string().trim().min(3, "School name must be at least 3 characters").max(120),
  board: z.string().trim().max(80).optional().nullable(),
});

/** Approved schools for an area. */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const areaId = searchParams.get("areaId")?.trim() || "";
    if (!areaId) {
      return NextResponse.json(
        { error: "areaId is required" },
        { status: 400 },
      );
    }

    const schools = await prisma.school.findMany({
      where: { areaId, status: "APPROVED" },
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        board: true,
        areaId: true,
      },
    });

    return NextResponse.json({ schools });
  } catch (error) {
    console.error("List schools error:", error);
    return NextResponse.json(
      { error: "Something went wrong" },
      { status: 500 },
    );
  }
}

/** User submits a school for admin verification. */
export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const parsed = createSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid input" },
        { status: 400 },
      );
    }

    const { areaId, name, board } = parsed.data;
    const userId = session.user.id;

    const area = await prisma.area.findFirst({
      where: { id: areaId },
      select: { id: true },
    });
    if (!area) {
      return NextResponse.json({ error: "Area not found" }, { status: 400 });
    }

    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const pendingToday = await prisma.school.count({
      where: {
        submittedById: userId,
        status: "PENDING",
        createdAt: { gte: startOfDay },
      },
    });
    if (pendingToday >= 5) {
      return NextResponse.json(
        {
          error:
            "You can submit up to 5 schools per day for review. Try again tomorrow.",
        },
        { status: 429 },
      );
    }

    const existingInArea = await prisma.school.findMany({
      where: { areaId },
      select: { id: true, name: true, status: true },
    });

    const similar = findSimilarSchool(name, existingInArea, 0.8);
    if (similar) {
      return NextResponse.json(
        {
          error: "A similar school already exists in this area",
          match: {
            id: similar.id,
            name: similar.name,
            status: similar.status,
          },
        },
        { status: 409 },
      );
    }

    const school = await prisma.school.create({
      data: {
        name: name.trim(),
        board: board?.trim() || null,
        areaId,
        status: "PENDING",
        submittedById: userId,
      },
      select: {
        id: true,
        name: true,
        board: true,
        areaId: true,
        status: true,
        createdAt: true,
      },
    });

    return NextResponse.json(
      {
        school,
        message:
          "School submitted for verification. It'll be available once approved.",
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("Create school error:", error);
    return NextResponse.json(
      { error: "Something went wrong" },
      { status: 500 },
    );
  }
}
