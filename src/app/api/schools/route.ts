import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { InstitutionType, Prisma } from "@prisma/client";
import { authOptions } from "@/lib/auth";
import { FEEDBACK_TO_EMAIL, MAIL_FROM_HELLO } from "@/lib/config";
import { brandedEmailHtml, sendAppEmail } from "@/lib/email";
import { findSimilarSchool } from "@/lib/school-match";
import { dedupeCampusSchools, dedupeInstitutionsByName } from "@/lib/school-dedupe";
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
  ownership: z.enum(["GOVERNMENT", "PRIVATE"]).optional().nullable(),
});

/** Approved institutions - filter by type, area, district, board, search. */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const typeParam = searchParams.get("type")?.trim().toUpperCase() || "";
    const areaId = searchParams.get("areaId")?.trim() || "";
    const town = searchParams.get("town")?.trim() || "";
    const district = searchParams.get("district")?.trim() || "";
    const board = searchParams.get("board")?.trim() || "";
    const ownership = searchParams.get("ownership")?.trim().toUpperCase() || "";
    const q = searchParams.get("q")?.trim() || "";
    const rawLimit = Number(searchParams.get("limit") || "500");
    const limit = Math.min(
      Math.max(Number.isFinite(rawLimit) ? rawLimit : 500, 1),
      2000,
    );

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

    const where: Prisma.SchoolWhereInput = {
      status: "APPROVED",
      area: {
        isActive: true,
        ...(town ? { town: { equals: town, mode: "insensitive" } } : {}),
        ...(district
          ? { district: { equals: district, mode: "insensitive" } }
          : {}),
      },
      ...(typeParam ? { type: typeParam as InstitutionType } : {}),
      ...(areaId ? { areaId } : {}),
      ...(ownership === "GOVERNMENT" || ownership === "PRIVATE"
        ? { ownership }
        : {}),
      ...(board
        ? { board: { equals: board, mode: "insensitive" } }
        : {}),
      ...(q
        ? {
            OR: [
              { name: { contains: q, mode: "insensitive" } },
              { externalCode: { contains: q, mode: "insensitive" } },
              { address: { contains: q, mode: "insensitive" } },
              { area: { name: { contains: q, mode: "insensitive" } } },
            ],
          }
        : {}),
    };

    // Fetch above limit so Boys/Girls campus pairs can be collapsed cleanly.
    const fetchTake = Math.min(Math.max(limit * 3, limit), 6000);
    const raw = await prisma.school.findMany({
      where,
      orderBy: [{ name: "asc" }, { area: { name: "asc" } }],
      take: fetchTake,
      select: {
        id: true,
        name: true,
        type: true,
        board: true,
        ownership: true,
        externalCode: true,
        areaId: true,
        area: {
          select: { id: true, name: true, district: true, town: true },
        },
      },
    });

    // School-name fuzzy dedupe is for BSEK campuses.
    // Universities: collapse HEC + brand seed duplicates city-wide.
    const deduped =
      typeParam === "UNIVERSITY"
        ? dedupeInstitutionsByName(raw)
        : typeParam === "SCHOOL" || !typeParam
          ? dedupeCampusSchools(raw)
          : raw;
    const schools = deduped.slice(0, limit);
    const total = deduped.length;

    return NextResponse.json({
      schools,
      total,
      limit,
      deduped:
        typeParam === "SCHOOL" ||
        typeParam === "UNIVERSITY" ||
        !typeParam,
    });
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

    const { areaId, name, board, type, ownership } = parsed.data;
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
        ownership:
          type === "COLLEGE" &&
          (ownership === "GOVERNMENT" || ownership === "PRIVATE")
            ? ownership
            : null,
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

    const mail = await sendAppEmail({
      to: FEEDBACK_TO_EMAIL,
      from: MAIL_FROM_HELLO,
      subject: `Add institution: ${school.name}`,
      html: brandedEmailHtml(`
        <h2 style="margin:0 0 12px;font-size:20px;color:#654321;">New institution to review</h2>
        <p style="margin:0 0 8px;"><strong>Name:</strong> ${escapeHtml(school.name)}</p>
        <p style="margin:0 0 8px;"><strong>Type:</strong> ${escapeHtml(school.type)}</p>
        <p style="margin:0 0 8px;"><strong>Board:</strong> ${escapeHtml(school.board || "Not given")}</p>
        <p style="margin:0;">Submitted from the Add it form. It stays pending until an admin approves it.</p>
      `),
    });
    if (!mail.sent) {
      console.error("[institution request email not sent]", {
        id: school.id,
        name: school.name,
      });
    }

    return NextResponse.json(
      {
        school,
        message: `"${school.name}" was submitted. It will show in the list after we approve it.`,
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

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
