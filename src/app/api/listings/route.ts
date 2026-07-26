import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import {
  LISTING_ACTIVE_DAYS,
  LISTING_CITY,
  OTHER_HOME_LABEL,
  SCHOOL_GRADES,
  MEETUP_METHODS,
} from "@/lib/config";
import { normalizePakistanPhone } from "@/lib/email";
import { expireStaleListingsThrottled } from "@/lib/listing-expiry";
import { prisma } from "@/lib/prisma";
import type { InstitutionType, Prisma } from "@prisma/client";

export const dynamic = "force-dynamic";

const meetupValues = MEETUP_METHODS.map((m) => m.value) as [
  "school",
  "pickup",
  "deliver",
];

const institutionTypes = [
  "SCHOOL",
  "COLLEGE",
  "UNIVERSITY",
  "INSTITUTE",
] as const;

const createListingSchema = z
  .object({
    type: z.enum(["buy", "sell"]),
    priceType: z
      .enum(["free", "priced", "either", "half_price"])
      .optional()
      .nullable(),
    priceAmount: z.number().int().positive().max(500_000).optional().nullable(),
    institutionType: z
      .enum(["SCHOOL", "COLLEGE", "UNIVERSITY", "INSTITUTE", "OTHER"])
      .optional(),
    schoolId: z.string().optional().nullable(),
    school: z.string().optional(),
    grade: z.string().optional().nullable(),
    booksDetail: z
      .string()
      .min(8, "Please list the books or subjects in more detail"),
    condition: z
      .enum(["like_new", "good", "fair"])
      .optional()
      .nullable(),
    notes: z.string().max(800).optional().nullable(),
    meetupMethod: z.enum(meetupValues),
    phone: z.string().min(10).optional(),
  })
  .superRefine((data, ctx) => {
    const instType = data.institutionType ?? "SCHOOL";

    if (instType === "OTHER") {
      // no schoolId / grade required
    } else if (!data.schoolId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Please select an institution",
        path: ["schoolId"],
      });
    }

    if (instType === "SCHOOL") {
      if (!data.grade || !SCHOOL_GRADES.includes(data.grade)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Please select a class / grade",
          path: ["grade"],
        });
      }
    }

    if (data.type === "sell") {
      if (data.priceType !== "free" && data.priceType !== "priced") {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Select Free or Set a price",
          path: ["priceType"],
        });
      }
      if (data.priceType === "priced") {
        if (!data.priceAmount || data.priceAmount < 1) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "Enter the price in PKR",
            path: ["priceAmount"],
          });
        }
      }
      if (!data.condition) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Select book condition",
          path: ["condition"],
        });
      }
    } else if (
      data.priceType !== "free" &&
      data.priceType !== "priced" &&
      data.priceType !== "either"
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Select a preferred price option",
        path: ["priceType"],
      });
    }
  });

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const schoolId = searchParams.get("schoolId")?.trim() || "";
    const areaId = searchParams.get("areaId")?.trim() || "";
    const town = searchParams.get("town")?.trim() || "";
    const district = searchParams.get("district")?.trim() || "";
    const institutionType =
      searchParams.get("institutionType")?.trim().toUpperCase() || "";
    const ownership =
      searchParams.get("ownership")?.trim().toUpperCase() || "";
    const grade = searchParams.get("grade")?.trim() || "";
    const type = searchParams.get("type")?.trim() || "";
    const price = searchParams.get("price")?.trim() || "";
    const q = searchParams.get("q")?.trim() || "";
    const mine = searchParams.get("mine") === "1";
    const cursor = searchParams.get("cursor")?.trim() || "";
    const rawLimit = Number(searchParams.get("limit") || "50");
    const limit = Math.min(
      Math.max(Number.isFinite(rawLimit) ? rawLimit : 50, 1),
      100,
    );

    const [session] = await Promise.all([
      getServerSession(authOptions),
      expireStaleListingsThrottled(),
    ]);

    const where: Prisma.ListingWhereInput = {
      status: "active",
      OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
    };

    const and: Prisma.ListingWhereInput[] = [];

    // Prefer Karachi listings; still show legacy Malir Cantt posts.
    and.push({
      OR: [{ city: LISTING_CITY }, { city: "Malir Cantt" }],
    });

    if (institutionType === "OTHER") {
      and.push({
        OR: [
          { schoolId: null, school: OTHER_HOME_LABEL },
          { school: OTHER_HOME_LABEL },
        ],
      });
    } else if (
      institutionType &&
      institutionTypes.includes(
        institutionType as (typeof institutionTypes)[number],
      )
    ) {
      and.push({
        schoolRef: { type: institutionType as InstitutionType },
      });
    }

    if (ownership === "GOVERNMENT" || ownership === "PRIVATE") {
      and.push({
        schoolRef: { ownership },
      });
    }

    if (schoolId) {
      where.schoolId = schoolId;
    } else if (areaId || town || district) {
      and.push({
        schoolRef: {
          ...(areaId ? { areaId } : {}),
          ...((town || district)
            ? {
                area: {
                  ...(town
                    ? { town: { equals: town, mode: "insensitive" as const } }
                    : {}),
                  ...(district
                    ? {
                        district: {
                          equals: district,
                          mode: "insensitive" as const,
                        },
                      }
                    : {}),
                },
              }
            : {}),
        },
      });
    }

    if (grade && SCHOOL_GRADES.includes(grade)) {
      where.grade = grade;
    }
    if (type === "buy" || type === "sell") {
      where.type = type;
    }
    if (price === "free") {
      where.priceType = "free";
    } else if (price === "priced") {
      and.push({
        OR: [{ priceType: "priced" }, { priceType: "half_price" }],
      });
    }
    if (q) {
      and.push({
        OR: [
          { booksDetail: { contains: q, mode: "insensitive" } },
          { notes: { contains: q, mode: "insensitive" } },
          { school: { contains: q, mode: "insensitive" } },
          { grade: { contains: q, mode: "insensitive" } },
        ],
      });
    }
    if (mine) {
      if (!session?.user?.id) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
      where.userId = session.user.id;
    } else if (session?.user?.id) {
      // Browse feed: never mix in the signed-in user's own posts.
      where.userId = { not: session.user.id };
    }
    if (and.length) {
      where.AND = and;
    }

    const rows = await prisma.listing.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: limit + 1,
      ...(cursor
        ? {
            cursor: { id: cursor },
            skip: 1,
          }
        : {}),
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
        user: {
          select: {
            id: true,
            name: true,
          },
        },
        ...(session?.user?.id
          ? {
              views: {
                where: { viewerUserId: session.user.id },
                take: 1,
                select: { id: true },
              },
            }
          : {}),
      },
    });

    const hasMore = rows.length > limit;
    const page = hasMore ? rows.slice(0, limit) : rows;
    const nextCursor = hasMore ? page[page.length - 1]?.id ?? null : null;

    const safe = page.map((listing) => ({
      id: listing.id,
      type: listing.type,
      priceType: listing.priceType,
      priceAmount: listing.priceAmount,
      school: listing.school,
      schoolId: listing.schoolId,
      institutionType: listing.schoolRef?.type ?? (
        listing.school === OTHER_HOME_LABEL ? "OTHER" : null
      ),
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
      isMine: session?.user?.id === listing.userId,
      contacted:
        session?.user?.id && "views" in listing
          ? Array.isArray(listing.views) && listing.views.length > 0
          : false,
    }));

    return NextResponse.json({ listings: safe, nextCursor });
  } catch (error) {
    console.error("List listings error:", error);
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
    const parsed = createListingSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid input" },
        { status: 400 },
      );
    }

    const {
      type,
      priceType,
      priceAmount,
      institutionType = "SCHOOL",
      schoolId,
      grade,
      booksDetail,
      condition,
      notes,
      meetupMethod,
      phone,
    } = parsed.data;

    let schoolName = OTHER_HOME_LABEL;
    let resolvedSchoolId: string | null = null;
    let resolvedGrade = "";

    if (institutionType === "OTHER") {
      schoolName = OTHER_HOME_LABEL;
      resolvedSchoolId = null;
      resolvedGrade = "";
    } else {
      if (!schoolId) {
        return NextResponse.json(
          { error: "Please select an institution" },
          { status: 400 },
        );
      }
      const approved = await prisma.school.findFirst({
        where: {
          id: schoolId,
          status: "APPROVED",
          type: institutionType as InstitutionType,
        },
        select: {
          id: true,
          name: true,
          type: true,
          area: { select: { name: true, isActive: true } },
        },
      });
      if (!approved || !approved.area.isActive) {
        return NextResponse.json(
          { error: "Please select an approved institution" },
          { status: 400 },
        );
      }
      schoolName = `${approved.name} - ${approved.area.name}`;
      resolvedSchoolId = approved.id;
      resolvedGrade =
        institutionType === "SCHOOL" && grade && SCHOOL_GRADES.includes(grade)
          ? grade
          : "";
    }

    if (phone) {
      const normalized = normalizePakistanPhone(phone);
      if (!normalized) {
        return NextResponse.json(
          { error: "Phone must be a valid Pakistani mobile" },
          { status: 400 },
        );
      }
      await prisma.user.update({
        where: { id: session.user.id },
        data: { phone: normalized },
      });
    }

    const normalizedPriceType =
      priceType === "half_price" ? "priced" : priceType ?? null;

    const expiresAt = new Date(
      Date.now() + LISTING_ACTIVE_DAYS * 24 * 60 * 60 * 1000,
    );

    const listing = await prisma.listing.create({
      data: {
        userId: session.user.id,
        type,
        priceType: normalizedPriceType,
        priceAmount:
          normalizedPriceType === "priced" && priceAmount
            ? priceAmount
            : null,
        school: schoolName,
        schoolId: resolvedSchoolId,
        grade: resolvedGrade,
        booksDetail: booksDetail.trim(),
        condition: type === "sell" ? condition ?? null : null,
        notes: (notes ?? "").trim(),
        meetupMethod,
        address: "",
        city: LISTING_CITY,
        status: "active",
        expiresAt,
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
        meetupMethod: true,
        city: true,
        status: true,
        expiresAt: true,
        createdAt: true,
      },
    });

    return NextResponse.json({ listing }, { status: 201 });
  } catch (error) {
    console.error("Create listing error:", error);
    return NextResponse.json(
      { error: "Something went wrong" },
      { status: 500 },
    );
  }
}
