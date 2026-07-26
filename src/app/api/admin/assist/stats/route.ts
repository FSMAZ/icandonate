import { NextResponse } from "next/server";
import { requireAdmin } from "@/modules/shared/infrastructure/require-admin";
import { getAssistAdminStats } from "@/modules/admin/admin-stats";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  try {
    const stats = await getAssistAdminStats();
    return NextResponse.json({ stats });
  } catch (e) {
    console.error("Admin assist stats:", e);
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}
