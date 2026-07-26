import { NextResponse } from "next/server";
import { requireAdmin } from "@/modules/shared/infrastructure/require-admin";
import { listPendingVerifications } from "@/modules/verification/verification-service";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  try {
    const type = new URL(request.url).searchParams.get("type") || undefined;
    const campaigns = await listPendingVerifications(type || undefined);
    return NextResponse.json({ campaigns, cases: campaigns });
  } catch (e) {
    console.error("Admin verifications:", e);
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}
