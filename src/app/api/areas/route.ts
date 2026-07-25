import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

/** Active areas - optional district / q filters for cascading dropdowns. */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const district = searchParams.get("district")?.trim() || "";
    const q = searchParams.get("q")?.trim() || "";
    const withCounts = searchParams.get("withCounts") === "1";
    const withSchools = searchParams.get("withSchools") === "1";

    const areas = await prisma.area.findMany({
      where: {
        isActive: true,
        ...(district
          ? { district: { equals: district, mode: "insensitive" } }
          : {}),
        ...(q
          ? {
              OR: [
                { name: { contains: q, mode: "insensitive" } },
                { town: { contains: q, mode: "insensitive" } },
              ],
            }
          : {}),
        ...(withSchools
          ? { schools: { some: { status: "APPROVED" } } }
          : {}),
      },
      orderBy: [{ district: "asc" }, { name: "asc" }],
      select: {
        id: true,
        name: true,
        district: true,
        town: true,
        type: true,
        ...(withCounts
          ? {
              _count: {
                select: {
                  schools: { where: { status: "APPROVED" } },
                },
              },
            }
          : {}),
      },
    });

    const districts = await prisma.area.findMany({
      where: { isActive: true },
      distinct: ["district"],
      orderBy: { district: "asc" },
      select: { district: true },
    });

    return NextResponse.json({
      areas,
      districts: districts.map((d) => d.district),
    });
  } catch (error) {
    console.error("List areas error:", error);
    return NextResponse.json(
      { error: "Something went wrong" },
      { status: 500 },
    );
  }
}
