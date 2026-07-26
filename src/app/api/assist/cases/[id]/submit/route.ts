import { NextResponse } from "next/server";
import { requireUser } from "@/modules/shared/infrastructure/require-admin";
import { submitCampaignForReview } from "@/modules/verification/verification-service";

export const dynamic = "force-dynamic";

export async function POST(
  _request: Request,
  { params }: { params: { id: string } },
) {
  try {
    const auth = await requireUser();
    if (auth.error) return auth.error;
    const row = await submitCampaignForReview(params.id, auth.userId);
    return NextResponse.json({ case: row, campaign: row });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Something went wrong";
    const status = msg.toLowerCase().includes("not found") ? 404 : 400;
    return NextResponse.json({ error: msg }, { status });
  }
}
