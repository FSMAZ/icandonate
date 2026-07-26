import { NextResponse } from "next/server";
import { requireAdmin } from "@/modules/shared/infrastructure/require-admin";
import { listAdminCampaigns } from "@/modules/admin/campaign-admin";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  try {
    const sp = new URL(request.url).searchParams;
    const result = await listAdminCampaigns({
      status: sp.get("status") || undefined,
      type: sp.get("type") || undefined,
      pending: sp.get("pending") === "1",
      approved: sp.get("approved") === "1",
      take: Number(sp.get("take") || "50") || 50,
      skip: Number(sp.get("skip") || "0") || 0,
    });
    return NextResponse.json(result);
  } catch (e) {
    console.error("Admin campaigns list:", e);
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}
