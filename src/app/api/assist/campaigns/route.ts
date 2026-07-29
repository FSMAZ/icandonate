import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { listPublishedCampaigns } from "@/modules/campaign/campaign-service";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const type = new URL(request.url).searchParams.get("type") || undefined;
    const session = await getServerSession(authOptions);
    const viewerId = session?.user?.id ?? null;
    const rows = await listPublishedCampaigns(type || undefined);
    const campaigns = rows.map((c) => ({
      ...c,
      isMine: Boolean(viewerId && c.creatorId === viewerId),
    }));
    return NextResponse.json({ campaigns });
  } catch (e) {
    console.error("List campaigns:", e);
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}
