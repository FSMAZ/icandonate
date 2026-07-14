import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import {
  MALIR_CANTT_SCHOOLS,
  SCHOOL_GRADES,
} from "@/lib/config";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const createListingSchema = z
  .object({
    type: z.enum(["buy", "sell"]),
    priceType: z.enum(["free", "half_price", "either"]).optional().nullable(),
    school: z.string().refine((s) => MALIR_CANTT_SCHOOLS.includes(s), {
      message: "Please select a valid school",
    }),
    grade: z.string().refine((g) => SCHOOL_GRADES.includes(g), {
      message: "Please select a class / grade",
    }),
    booksDetail: z
      .string()
      .min(8, "Please list the books or subjects in more detail"),
    condition: z
      .enum(["like_new", "good", "fair"])
      .optional()
      .nullable(),
    notes: z.string().max(800).optional().nullable(),
    address: z.string().min(5, "Address is required for meetup coordination"),
    phone: z
      .string()
      .regex(/^03\d{9}$/, "Phone must be 03XXXXXXXXX")
      .optional(),
  })
  .superRefine((data, ctx) => {
    if (data.type === "sell") {
      if (data.priceType !== "free" && data.priceType !== "half_price") {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Select Free or Half Price",
          path: ["priceType"],
        });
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
      data.priceType !== "half_price" &&
      data.priceType !== "either"
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Select a preferred price option",
        path: ["priceType"],
      });
    }
  });

export async function GET() {
  try {
    const listings = await prisma.listing.findMany({
      where: {
        status: "active",
        city: "Malir Cantt",
      },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        type: true,
        priceType: true,
        school: true,
        grade: true,
        booksDetail: true,
        condition: true,
        notes: true,
        city: true,
        createdAt: true,
        user: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    const safe = listings.map((listing) => ({
      id: listing.id,
      type: listing.type,
      priceType: listing.priceType,
      school: listing.school,
      grade: listing.grade,
      booksDetail: listing.booksDetail,
      condition: listing.condition,
      notes: listing.notes,
      city: listing.city,
      createdAt: listing.createdAt,
      ownerFirstName: listing.user.name.split(" ")[0],
      ownerId: listing.user.id,
    }));

    return NextResponse.json({ listings: safe });
  } catch (error) {
    console.error("List listings error:", error);
    return NextResponse.json(
      { error: "Something went wrong" },
      { status: 500 }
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
        { status: 400 }
      );
    }

    const {
      type,
      priceType,
      school,
      grade,
      booksDetail,
      condition,
      notes,
      address,
      phone,
    } = parsed.data;

    if (phone) {
      await prisma.user.update({
        where: { id: session.user.id },
        data: { phone },
      });
    }

    const listing = await prisma.listing.create({
      data: {
        userId: session.user.id,
        type,
        priceType: priceType ?? null,
        school,
        grade,
        booksDetail: booksDetail.trim(),
        condition: type === "sell" ? condition ?? null : null,
        notes: (notes ?? "").trim(),
        address: address.trim(),
        city: "Malir Cantt",
        status: "active",
      },
      select: {
        id: true,
        type: true,
        priceType: true,
        school: true,
        grade: true,
        booksDetail: true,
        condition: true,
        city: true,
        status: true,
        createdAt: true,
      },
    });

    return NextResponse.json({ listing }, { status: 201 });
  } catch (error) {
    console.error("Create listing error:", error);
    return NextResponse.json(
      { error: "Something went wrong" },
      { status: 500 }
    );
  }
}
