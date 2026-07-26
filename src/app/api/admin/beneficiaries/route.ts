import { NextResponse } from "next/server";
import { requireAdmin } from "@/modules/shared/infrastructure/require-admin";
import { listAdminBeneficiaries } from "@/modules/admin/directory-admin";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  try {
    const beneficiaries = await listAdminBeneficiaries();
    return NextResponse.json({ beneficiaries });
  } catch (e) {
    console.error("Admin beneficiaries:", e);
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}
