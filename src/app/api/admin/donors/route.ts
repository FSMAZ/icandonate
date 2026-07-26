import { NextResponse } from "next/server";
import { requireAdmin } from "@/modules/shared/infrastructure/require-admin";
import { listAdminDonors } from "@/modules/admin/directory-admin";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  try {
    const donors = await listAdminDonors();
    return NextResponse.json({ donors });
  } catch (e) {
    console.error("Admin donors:", e);
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}
