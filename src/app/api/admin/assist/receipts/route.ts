import { NextResponse } from "next/server";
import { requireAdmin } from "@/modules/shared/infrastructure/require-admin";
import { listAdminReceipts } from "@/modules/admin/directory-admin";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  try {
    const data = await listAdminReceipts();
    return NextResponse.json(data);
  } catch (e) {
    console.error("Admin receipts:", e);
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}
