import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

async function requireAdmin() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return {
      ok: false as const,
      error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }
  const user = await prisma.user.findFirst({
    where: { id: session.user.id, deletedAt: null, isAdmin: true },
    select: { id: true },
  });
  if (!user) {
    return {
      ok: false as const,
      error: NextResponse.json({ error: "Forbidden" }, { status: 403 }),
    };
  }
  return { ok: true as const, userId: user.id };
}

export async function GET(request: Request) {
  try {
    const auth = await requireAdmin();
    if (!auth.ok) return auth.error;

    const { searchParams } = new URL(request.url);
    const page = Math.max(1, Number(searchParams.get("page") || "1") || 1);
    const status = searchParams.get("status") || "new";
    const take = 20;
    const skip = (page - 1) * take;

    const where =
      status === "all"
        ? {}
        : { status: status === "contacted" || status === "archived" ? status : "new" };

    const [total, applications] = await Promise.all([
      prisma.teacherApplication.count({ where }),
      prisma.teacherApplication.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip,
        take,
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          schoolName: true,
          schoolCampus: true,
          schoolLocation: true,
          schoolCity: true,
          schoolDistrict: true,
          schoolArea: true,
          schoolAddress: true,
          schoolLandmark: true,
          schoolPhone: true,
          schoolType: true,
          schoolBoard: true,
          schoolLevel: true,
          schoolGender: true,
          schoolShift: true,
          applicantRole: true,
          subjects: true,
          cvUrl: true,
          cvFileName: true,
          status: true,
          createdAt: true,
          updatedAt: true,
        },
      }),
    ]);

    return NextResponse.json({
      applications,
      page,
      pageSize: take,
      total,
      totalPages: Math.max(1, Math.ceil(total / take)),
      status: status === "all" ? "all" : where.status ?? "new",
    });
  } catch (error) {
    console.error("Admin list careers error:", error);
    return NextResponse.json(
      { error: "Something went wrong" },
      { status: 500 },
    );
  }
}
