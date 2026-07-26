import { NextResponse } from "next/server";
import { requireUser } from "@/modules/shared/infrastructure/require-admin";
import { getPlugin } from "@/modules/shared/registry";
import {
  createCampaign,
  listCampaignsForCreator,
} from "@/modules/shared/application/campaign-create-service";
import { normalizeCampaignType } from "@/modules/shared/domain/campaign-type";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const auth = await requireUser();
    if (auth.error) return auth.error;
    const typeRaw = new URL(request.url).searchParams.get("type") || undefined;
    const type = typeRaw ? normalizeCampaignType(typeRaw) || undefined : undefined;
    const campaigns = await listCampaignsForCreator(auth.userId, type);
    return NextResponse.json({ cases: campaigns, campaigns });
  } catch (e) {
    console.error("List assist campaigns:", e);
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}

/**
 * Type-agnostic create: plugin validates + maps to CreateCampaignInput.
 * No CampaignType branches - new modules only need a plugin.
 */
export async function POST(request: Request) {
  try {
    const auth = await requireUser();
    if (auth.error) return auth.error;

    const body = await request.json();
    const type = normalizeCampaignType(String(body.type || ""));
    if (!type) {
      return NextResponse.json({ error: "Invalid campaign type" }, { status: 400 });
    }

    const plugin = getPlugin(type);
    if (!plugin?.usesCampaignEngine || !plugin.toCreateInput) {
      return NextResponse.json({ error: "Invalid campaign type" }, { status: 400 });
    }

    const parsed = plugin.createSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid input" },
        { status: 400 },
      );
    }

    const input = plugin.toCreateInput(parsed.data, auth.userId);
    const row = await createCampaign(input);
    return NextResponse.json({ case: row, campaign: row }, { status: 201 });
  } catch (e) {
    console.error("Create assist campaign:", e);
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}
