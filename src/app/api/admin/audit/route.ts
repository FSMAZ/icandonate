import { NextResponse } from "next/server";
import { requireAdmin } from "@/modules/shared/infrastructure/require-admin";
import { listAdminAuditLogs } from "@/modules/admin/directory-admin";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  try {
    const sp = new URL(request.url).searchParams;
    const take = Number(sp.get("take") || "80") || 80;
    const skip = Number(sp.get("skip") || "0") || 0;
    const data = await listAdminAuditLogs(take, skip);
    return NextResponse.json(data);
  } catch (e) {
    console.error("Admin audit:", e);
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}
