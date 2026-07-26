import { NextResponse } from "next/server";
import { requireUser } from "@/modules/shared/infrastructure/require-admin";
import { getCampaignForCreator } from "@/modules/shared/application/campaign-create-service";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: { id: string } },
) {
  try {
    const auth = await requireUser();
    if (auth.error) return auth.error;
    const row = await getCampaignForCreator(params.id, auth.userId);
    if (!row) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    return NextResponse.json({ case: row, campaign: row });
  } catch (e) {
    console.error("Get assist campaign:", e);
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}
