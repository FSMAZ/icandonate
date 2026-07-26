import { NextResponse } from "next/server";
import { requireAdmin } from "@/modules/shared/infrastructure/require-admin";
import { listAdminSchools } from "@/modules/admin/directory-admin";

export const dynamic = "force-dynamic";

/** Schools directory - `?pending=1` for approvals queue only. */
export async function GET(request: Request) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  try {
    const pendingOnly =
      new URL(request.url).searchParams.get("pending") === "1";
    const schools = await listAdminSchools(pendingOnly);
    return NextResponse.json({
      schools,
      total: schools.length,
    });
  } catch (error) {
    console.error("Admin list schools error:", error);
    return NextResponse.json(
      { error: "Something went wrong" },
      { status: 500 },
    );
  }
}
