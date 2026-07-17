import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { InstitutionType } from "@prisma/client";
import { authOptions } from "@/lib/auth";
import { findSimilarSchool } from "@/lib/school-match";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const institutionTypes = [
  "SCHOOL",
  "COLLEGE",
  "UNIVERSITY",
  "INSTITUTE",
] as const;

const createSchema = z.object({
  areaId: z.string().min(1, "Select an area"),
  name: z
    .string()
    .trim()
    .min(3, "Name must be at least 3 characters")
    .max(120),
  board: z.string().trim().max(80).optional().nullable(),
  type: z.enum(institutionTypes).default("SCHOOL"),
});

/** Approved institutions by type (optional areaId still supported). */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const typeParam = searchParams.get("type")?.trim().toUpperCase() || "";
    const areaId = searchParams.get("areaId")?.trim() || "";

    if (
      typeParam &&
      !institutionTypes.includes(
        typeParam as (typeof institutionTypes)[number],
      )
    ) {
      return NextResponse.json(
        { error: "Invalid institution type" },
        { status: 400 },
      );
    }

    const schools = await prisma.school.findMany({
      where: {
        status: "APPROVED",
        ...(typeParam
          ? { type: typeParam as InstitutionType }
          : {}),
        ...(areaId ? { areaId } : {}),
        area: { isActive: true },
      },
      orderBy: [{ name: "asc" }, { area: { name: "asc" } }],
      select: {
        id: true,
        name: true,
        type: true,
        board: true,
        areaId: true,
        area: { select: { id: true, name: true } },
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

/** User submits an institution for admin verification. */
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

    const { areaId, name, board, type } = parsed.data;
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
            "You can submit up to 5 institutions per day for review. Try again tomorrow.",
        },
        { status: 429 },
      );
    }

    const existingInArea = await prisma.school.findMany({
      where: { areaId, type },
      select: { id: true, name: true, status: true },
    });

    const similar = findSimilarSchool(name, existingInArea, 0.8);
    if (similar) {
      return NextResponse.json(
        {
          error: "A similar institution already exists in this area",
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
        type,
        board: board?.trim() || null,
        areaId,
        status: "PENDING",
        submittedById: userId,
      },
      select: {
        id: true,
        name: true,
        type: true,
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
          "Submitted for verification. It'll be available once approved.",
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
