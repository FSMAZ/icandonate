import { NextResponse } from "next/server";
import { requireAdmin } from "@/modules/shared/infrastructure/require-admin";
import { listAdminListings } from "@/modules/admin/directory-admin";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  try {
    const status = new URL(request.url).searchParams.get("status") || undefined;
    const listings = await listAdminListings(status);
    return NextResponse.json({ listings });
  } catch (e) {
    console.error("Admin listings:", e);
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}
