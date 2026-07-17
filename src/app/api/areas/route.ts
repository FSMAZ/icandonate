import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

/** Active areas only - for cascading dropdowns. */
export async function GET() {
  try {
    const areas = await prisma.area.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        district: true,
        town: true,
        type: true,
      },
    });
    return NextResponse.json({ areas });
  } catch (error) {
    console.error("List areas error:", error);
    return NextResponse.json(
      { error: "Something went wrong" },
      { status: 500 },
    );
  }
}
