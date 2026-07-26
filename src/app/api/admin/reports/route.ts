import { NextResponse } from "next/server";
import { requireAdmin } from "@/modules/shared/infrastructure/require-admin";
import { getAdminReports } from "@/modules/admin/directory-admin";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  try {
    const reports = await getAdminReports();
    return NextResponse.json({ reports });
  } catch (e) {
    console.error("Admin reports:", e);
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}
