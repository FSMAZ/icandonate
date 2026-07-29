import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const INSTITUTION_TYPES = [
  "school",
  "college",
  "university",
  "institute",
] as const;

const schema = z.object({
  institutionType: z.enum(INSTITUTION_TYPES),
  schoolName: z.string().min(3, "Name is required"),
  address: z.string().min(5, "Address is required"),
  mapLocation: z.string().max(500).optional().nullable(),
  classesOffered: z.string().min(2, "Please add the details for this type"),
});

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Please log in to submit a request" },
        { status: 401 },
      );
    }

    const body = await request.json();
    const parsed = schema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid input" },
        { status: 400 },
      );
    }

    const data = parsed.data;
    const requestRow = await prisma.schoolRequest.create({
      data: {
        userId: session.user.id,
        institutionType: data.institutionType,
        schoolName: data.schoolName.trim(),
        address: data.address.trim(),
        mapLocation: (data.mapLocation ?? "").trim(),
        board: "",
        classesOffered: data.classesOffered.trim(),
      },
      select: {
        id: true,
        schoolName: true,
        institutionType: true,
        status: true,
        createdAt: true,
      },
    });

    return NextResponse.json({ request: requestRow }, { status: 201 });
  } catch (error) {
    console.error("School request error:", error);
    return NextResponse.json(
      { error: "Something went wrong" },
      { status: 500 },
    );
  }
}
