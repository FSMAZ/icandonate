import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

/** Active areas - optional town / q filters for cascading dropdowns. */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const town = searchParams.get("town")?.trim() || "";
    const district = searchParams.get("district")?.trim() || "";
    const q = searchParams.get("q")?.trim() || "";
    const withCounts = searchParams.get("withCounts") === "1";
    const withSchools = searchParams.get("withSchools") === "1";
    const institutionType = searchParams.get("type")?.trim().toUpperCase() || "";
    const ownership = searchParams.get("ownership")?.trim().toUpperCase() || "";

    const schoolFilter = withSchools
      ? {
          schools: {
            some: {
              status: "APPROVED" as const,
              ...(institutionType
                ? {
                    type: institutionType as
                      | "SCHOOL"
                      | "COLLEGE"
                      | "UNIVERSITY"
                      | "INSTITUTE",
                  }
                : {}),
              ...(ownership === "GOVERNMENT" || ownership === "PRIVATE"
                ? { ownership }
                : {}),
            },
          },
        }
      : {};

    const areas = await prisma.area.findMany({
      where: {
        isActive: true,
        ...(town ? { town: { equals: town, mode: "insensitive" } } : {}),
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
        ...schoolFilter,
      },
      orderBy: [{ town: "asc" }, { name: "asc" }],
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

    const townRows = await prisma.area.findMany({
      where: {
        isActive: true,
        ...schoolFilter,
      },
      distinct: ["town"],
      orderBy: { town: "asc" },
      select: { town: true },
    });

    const districtRows = await prisma.area.findMany({
      where: { isActive: true, ...schoolFilter },
      distinct: ["district"],
      orderBy: { district: "asc" },
      select: { district: true },
    });

    // Karachi is the city, not a town/zone - never offer it in the town list.
    const CITY_NOT_TOWN = new Set(["karachi"]);

    return NextResponse.json({
      areas,
      /** Familiar places: Korangi, Landhi, Gulshan, Orangi… */
      towns: townRows
        .map((t) => t.town)
        .filter(
          (t): t is string =>
            Boolean(t) && !CITY_NOT_TOWN.has(t.trim().toLowerCase()),
        ),
      /** Legacy admin districts (East/West/…) - prefer `towns` in UI */
      districts: districtRows.map((d) => d.district),
    });
  } catch (error) {
    console.error("List areas error:", error);
    return NextResponse.json(
      { error: "Something went wrong" },
      { status: 500 },
    );
  }
}
