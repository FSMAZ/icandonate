import { NextResponse } from "next/server";
import { listPublishedCampaigns } from "@/modules/campaign/campaign-service";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const type = new URL(request.url).searchParams.get("type") || undefined;
    const campaigns = await listPublishedCampaigns(type || undefined);
    return NextResponse.json({ campaigns });
  } catch (e) {
    console.error("List campaigns:", e);
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}
