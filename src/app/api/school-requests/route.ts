import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { SCHOOL_BOARDS } from "@/lib/config";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const boardValues = SCHOOL_BOARDS as unknown as [string, ...string[]];

const schema = z.object({
  schoolName: z.string().min(3, "School name is required"),
  address: z.string().min(5, "Address is required"),
  mapLocation: z.string().max(500).optional().nullable(),
  board: z.enum(boardValues),
  classesOffered: z.string().min(2, "List the classes offered"),
  contactEmail: z.string().email().optional().nullable(),
  contactName: z.string().max(120).optional().nullable(),
});

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Please log in to request a school" },
        { status: 401 },
      );
    }

    const body = await request.json();
    const parsed = schema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid input" },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const requestRow = await prisma.schoolRequest.create({
      data: {
        userId: session.user.id,
        schoolName: data.schoolName.trim(),
        address: data.address.trim(),
        mapLocation: (data.mapLocation ?? "").trim(),
        board: data.board,
        classesOffered: data.classesOffered.trim(),
      },
      select: { id: true, schoolName: true, status: true, createdAt: true },
    });

    return NextResponse.json({ request: requestRow }, { status: 201 });
  } catch (error) {
    console.error("School request error:", error);
    return NextResponse.json(
      { error: "Something went wrong" },
      { status: 500 }
    );
  }
}
