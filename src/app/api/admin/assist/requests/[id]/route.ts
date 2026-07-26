import { NextResponse } from "next/server";
import { requireAdmin } from "@/modules/shared/infrastructure/require-admin";
import { getAdminRequestDetail } from "@/modules/admin/request-detail";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: { id: string } },
) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  try {
    const detail = await getAdminRequestDetail(params.id);
    if (!detail) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    return NextResponse.json(detail);
  } catch (e) {
    console.error("Admin request detail:", e);
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}
