import { NextResponse } from "next/server";
import { getCampaignBySlug } from "@/modules/campaign/campaign-service";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: { slug: string } },
) {
  try {
    const campaign = await getCampaignBySlug(params.slug);
    if (!campaign) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    return NextResponse.json({ campaign });
  } catch (e) {
    console.error("Get campaign:", e);
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}
